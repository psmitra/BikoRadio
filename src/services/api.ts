// API layer. Sign-in, channels, live broadcasts (with their chat and recording) and replays are real (the NestJS
// backend, see services/backend.ts, services/channels.ts and services/live.ts). Everything else still reads/writes the browser store (services/store.ts) and returns mock data; as each part
// moves to the backend its body here is replaced and its mock data deleted. README.md has the endpoint table.
import { DEFAULT_REMINDER_IDS, TODAY_SCHEDULE, UPCOMING_SHOWS } from '../data/shows'
import { PLANS } from '../data/membership'
import type {
  Channel,
  Membership,
  Plan,
  PlanId,
  Replay,
  ReplayPage,
  ReplayQuery,
  ScheduleInput,
  ScheduleSlot,
  ScheduledShow,
  Show,
} from '../types'
import { BackendProblem, backendJson, send } from './backend'
import { currentChannels, deleteChannel as removeChannel, fetchMyChannels } from './channels'
import { hostBroadcast, onLiveEvent, recordingStream, stopHosting, type AgoraPass } from './live'
import { FREE_MEMBERSHIP, KEYS, NO_IDS, NO_PROGRESS, NO_SHOWS, getItem, setItem } from './store'

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms))

// Your channels are loaded from the backend and held in memory (services/channels.ts).
const channels = currentChannels

// ---- shows -------------------------------------------------------------------
// Real: GET /api/radio/shows/live. Still mock: upcoming shows and the schedule.

/** Everything that is live now, from the backend: your own broadcast first, then the most listened. */
export async function getLiveShows(): Promise<Show[]> {
  return (await backendJson<{ data: Show[] }>('/api/radio/shows/live')).data
}

/** The live show to feature on the home page: the most listened one that is not your own (null: nobody is live). */
export async function getLiveShow(): Promise<Show | null> {
  const shows = await getLiveShows()
  return shows.find((s) => !s.mine) ?? null
}

/** Shows you scheduled yourself (Schedule show) appear in the upcoming list too. */
function myScheduledShows(): Show[] {
  return getItem(KEYS.schedule, NO_SHOWS).map((s) => ({
    id: s.id,
    title: s.title,
    host: 'You',
    category: 'Talk',
    status: 'upcoming',
    listeners: 0,
    startsAt: new Date(`${s.date}T${s.time}`).toISOString(),
  }))
}

function allUpcoming(): Show[] {
  const now = Date.now()
  return [...UPCOMING_SHOWS, ...myScheduledShows()]
    .filter((s) => new Date(s.startsAt).getTime() > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

export async function getUpcomingShows(): Promise<Show[]> {
  await delay(350)
  return allUpcoming()
}

export async function getSchedule(): Promise<ScheduleSlot[]> {
  const today = new Date().toDateString()
  const live: ScheduleSlot[] = (await getLiveShows().catch(() => [])).map((s) => ({ id: `live-${s.id}`, title: s.title, startsAt: s.startsAt, status: 'live' }))
  const mine: ScheduleSlot[] = myScheduledShows()
    .filter((s) => new Date(s.startsAt).toDateString() === today)
    .map((s) => ({ id: s.id, title: s.title, startsAt: s.startsAt, status: 'upcoming' }))
  return [...live, ...TODAY_SCHEDULE, ...mine].sort((a, b) => (a.status === b.status ? a.startsAt.localeCompare(b.startsAt) : a.status === 'live' ? -1 : 1))
}

// ---- reminders ---------------------------------------------------------------
// NestJS: GET /me/reminders, PUT /shows/:id/reminder, DELETE /shows/:id/reminder

export async function getReminders(): Promise<Show[]> {
  await delay(200)
  const ids = new Set(getItem(KEYS.reminders, DEFAULT_REMINDER_IDS))
  return allUpcoming().filter((s) => ids.has(s.id))
}

export async function setReminder(showId: string, on: boolean): Promise<void> {
  const ids = getItem(KEYS.reminders, DEFAULT_REMINDER_IDS).filter((id) => id !== showId)
  setItem(KEYS.reminders, on ? [...ids, showId] : ids)
}

export async function scheduleShow(input: ScheduleInput): Promise<ScheduledShow> {
  await delay()
  const show: ScheduledShow = { ...input, title: input.title.trim(), id: crypto.randomUUID() }
  setItem(KEYS.schedule, [...getItem(KEYS.schedule, NO_SHOWS), show])
  return show
}

export async function cancelScheduledShow(id: string): Promise<void> {
  setItem(KEYS.schedule, getItem(KEYS.schedule, NO_SHOWS).filter((s) => s.id !== id))
}

// ---- channels ----------------------------------------------------------------
// Real: the backend keeps them (services/channels.ts). GET /api/radio/channels/mine, POST /api/radio/channels,
// PATCH and DELETE /api/radio/channels/:id.

export { createChannel, updateChannel } from './channels'

export const getMyChannels = (): Promise<Channel[]> => fetchMyChannels()

export async function deleteChannel(id: string): Promise<void> {
  const wasLive = channels().find((c) => c.id === id)?.live
  await removeChannel(id)
  if (wasLive) {
    // the backend ended the broadcast with the channel
    void stopRecorder()
    await stopHosting()
    stopMic()
  }
}

// ---- broadcasting ------------------------------------------------------------
// Real. POST /api/radio/channels/:id/go-live, POST /api/radio/broadcasts/:id/end, .../token, .../cover.
// The backend allows one live broadcast per member; the sound goes through Agora (services/live.ts).

let micStream: MediaStream | null = null

// The recording. While you are on air the whole conversation (you and the people you let on air) is recorded here
// and sent to the backend every few seconds, which keeps it in Biko Radio's own storage. Nothing stays in the
// browser, and a closed tab loses a few seconds at most. When the broadcast ends it appears in Replays.
const PIECE_MS = 5000
interface Recorder {
  media: MediaRecorder
  /** pieces still being sent, one after the other */
  sending: Promise<void>
  /** the backend no longer takes pieces (the broadcast ended, or the recording is full) */
  refused: boolean
}
let recorder: Recorder | null = null

async function sendPiece(rec: Recorder, broadcastId: string, session: number, seq: number, ms: number, piece: Blob) {
  for (let attempt = 0; attempt < 4 && !rec.refused; attempt++) {
    const form = new FormData()
    form.append('session', String(session))
    form.append('seq', String(seq))
    form.append('ms', String(ms))
    form.append('file', piece, 'piece')
    try {
      await backendJson(`/api/radio/broadcasts/${broadcastId}/recording`, { method: 'POST', body: form })
      return
    } catch (e) {
      const status = e instanceof BackendProblem ? e.status : 0
      if (status === 404 || status === 413 || status === 415 || status === 422) rec.refused = true
      else await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt)) // the network or the storage: try again
    }
  }
}

/** `since`: when the broadcast started. A reload starts a new run of the recorder, which becomes its own part. */
function startRecorder(stream: MediaStream, broadcastId: string, since: string) {
  void stopRecorder()
  try {
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
    const media = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 64_000 } : undefined)
    const rec: Recorder = { media, sending: Promise.resolve(), refused: false }
    // runs are numbered by when they started, so their parts play in order
    const session = Math.max(0, Math.floor((Date.now() - new Date(since).getTime()) / 1000))
    const startedAt = Date.now()
    let seq = 0
    media.ondataavailable = (e) => {
      if (e.data.size === 0 || rec.refused) return
      const n = seq++
      const ms = Date.now() - startedAt
      rec.sending = rec.sending.then(() => sendPiece(rec, broadcastId, session, n, ms, e.data))
    }
    media.start(PIECE_MS)
    recorder = rec
  } catch {
    recorder = null // this browser cannot record: the broadcast goes on without a replay
  }
}

/** Stop recording and wait (a few seconds at most) until what was recorded has been sent. */
async function stopRecorder(): Promise<void> {
  const rec = recorder
  recorder = null
  if (!rec) return
  if (rec.media.state !== 'inactive') {
    await new Promise<void>((resolve) => {
      rec.media.onstop = () => resolve()
      rec.media.stop()
    })
  }
  await Promise.race([rec.sending, new Promise((r) => setTimeout(r, 12_000))])
  rec.refused = true
}

function stopMic() {
  micStream?.getTracks().forEach((t) => t.stop())
  micStream = null
}

async function openMic(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot access the microphone (use HTTPS or localhost).')
  try {
    stopMic()
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    return micStream
  } catch {
    throw new Error('Microphone access was blocked. Allow it in your browser to go live.')
  }
}

/** Send the microphone to the listeners, and record the whole conversation (you and the people you let on air). */
async function onAir(broadcastId: string, pass: AgoraPass, mic: MediaStream, since: string) {
  try {
    await hostBroadcast(broadcastId, pass, mic)
  } catch {
    stopMic()
    throw new Error('Could not connect the live audio. Check your connection and try again.')
  }
  startRecorder(recordingStream() ?? mic, broadcastId, since)
  // the microphone was unplugged or taken away: connect whatever microphone there is now
  mic.getAudioTracks()[0]?.addEventListener('ended', () => {
    if (micStream === mic) void resumeBroadcast(broadcastId).catch(() => stopHosting())
  })
}

export interface LiveDetails { title?: string; description?: string; cover?: File }

/**
 * Start broadcasting on one of your channels. You can be live on one channel at a time: when you already are, the
 * backend refuses and its message says which broadcast to end first. Returns false for `coverSaved` when the
 * broadcast started but its image could not be stored.
 */
export async function goLive(channelId: string, details: LiveDetails = {}): Promise<{ coverSaved: boolean }> {
  const mic = await openMic()
  let started: { broadcast: Show; agora: AgoraPass }
  try {
    started = await backendJson(`/api/radio/channels/${encodeURIComponent(channelId)}/go-live`, send('POST', { title: details.title?.trim() || undefined, description: details.description?.trim() || undefined }))
  } catch (e) {
    stopMic()
    throw e
  }
  const id = started.broadcast.id
  try {
    await onAir(id, started.agora, mic, started.broadcast.startsAt)
  } catch (e) {
    await backendJson(`/api/radio/broadcasts/${id}/end`, send('POST')).catch(() => undefined) // nobody could hear it
    throw e
  }
  let coverSaved = true
  if (details.cover) {
    const form = new FormData()
    form.append('file', details.cover)
    coverSaved = await backendJson(`/api/radio/broadcasts/${id}/cover`, { method: 'POST', body: form }).then(() => true, () => false)
  }
  await fetchMyChannels().catch(() => undefined)
  return { coverSaved }
}

/** You are still live (after a reload, or from another tab) but this tab is not sending sound: connect it again. */
export async function resumeBroadcast(broadcastId: string): Promise<void> {
  const mic = await openMic()
  let pass: AgoraPass
  try {
    pass = await backendJson<AgoraPass>(`/api/radio/broadcasts/${broadcastId}/token`, send('POST'))
  } catch (e) {
    stopMic()
    throw e
  }
  const since = channels().find((c) => c.broadcastId === broadcastId)?.liveSince ?? new Date().toISOString()
  await onAir(broadcastId, pass, mic, since)
}

/** Ends the live broadcast of one channel (or whichever is live when no id is given). */
export async function endBroadcast(channelId?: string): Promise<void> {
  await stopRecorder() // the last seconds reach the backend before it closes the recording
  for (const c of channels().filter((x) => x.live && (!channelId || x.id === channelId))) {
    if (c.broadcastId) await backendJson(`/api/radio/broadcasts/${c.broadcastId}/end`, send('POST'))
  }
  await stopHosting()
  stopMic()
  await fetchMyChannels().catch(() => undefined)
}

/** Same as endBroadcast() with no id; kept for the Broadcaster tools. */
export const endLive = () => endBroadcast()

// Your broadcast ended without you pressing "End" here (another tab, or the backend after you stayed away): close
// the microphone and show your channels as they are now.
onLiveEvent((e) => {
  if (e.type !== 'ended' || !e.mine) return
  void stopRecorder()
  stopMic()
  known = null // its recording becomes a replay
  void fetchMyChannels().catch(() => undefined)
})

// ---- replays -----------------------------------------------------------------
// Real: GET /api/radio/replays, GET /api/radio/replays/:id, POST .../listen, DELETE /api/radio/replays/:id. The audio
// is in Biko Radio's storage and comes through the backend. Still in this browser: what you saved and how far you got.

export const REPLAY_PAGE_SIZE = 8

/** A replay before your own state (saved / progress) is merged in. */
type ReplayBase = Omit<Replay, 'saved' | 'progress'>

/** Every recorded broadcast, newest first (asked again after a few seconds, so lists on one screen share one request). */
let known: { at: number; list: Promise<ReplayBase[]> } | null = null
function catalog(fresh = false): Promise<ReplayBase[]> {
  if (!known || fresh || Date.now() - known.at > 5000) {
    const list = backendJson<{ data: ReplayBase[] }>('/api/radio/replays').then((r) => r.data)
    known = { at: Date.now(), list }
    list.catch(() => {
      if (known?.list === list) known = null
    })
  }
  return known.list
}

function withState(r: ReplayBase): Replay {
  const saved = getItem(KEYS.savedReplays, NO_IDS)
  const progress = getItem(KEYS.replayProgress, NO_PROGRESS)
  return { ...r, saved: saved.includes(r.id), progress: progress[r.id]?.percent ?? 0 }
}

/** One replay by id (undefined when it does not exist). */
export async function getReplay(id: string): Promise<Replay | undefined> {
  try {
    return withState(await backendJson<ReplayBase>(`/api/radio/replays/${encodeURIComponent(id)}`))
  } catch (e) {
    if (e instanceof BackendProblem && e.status === 404) return undefined
    throw e
  }
}

export async function getReplays(query: ReplayQuery = {}): Promise<ReplayPage> {
  const { q = '', category = 'All', sort = 'newest', page = 1 } = query
  const needle = q.trim().toLowerCase()
  const list = (await catalog()).map(withState)
    .filter((r) => (category === 'All' ? true : category === 'Saved' ? r.saved : r.category === category))
    .filter((r) => !needle || r.title.toLowerCase().includes(needle) || r.host.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === 'oldest') return a.date.localeCompare(b.date)
      if (sort === 'listened') return b.listens - a.listens
      return b.date.localeCompare(a.date)
    })
  const start = (Math.max(1, page) - 1) * REPLAY_PAGE_SIZE
  return { items: list.slice(start, start + REPLAY_PAGE_SIZE), total: list.length, hasMore: start + REPLAY_PAGE_SIZE < list.length }
}

/** The recordings of your own broadcasts, newest first. */
export async function getMyRecordings(): Promise<Replay[]> {
  return (await catalog(true)).filter((r) => r.mine).map(withState)
}

/** Remove one of your recordings: its audio is deleted from the storage. */
export async function deleteReplay(id: string): Promise<void> {
  await backendJson(`/api/radio/replays/${encodeURIComponent(id)}`, send('DELETE'))
  known = null
}

/** Someone started playing a replay (the "listens" number). */
export function countListen(id: string): void {
  void backendJson(`/api/radio/replays/${encodeURIComponent(id)}/listen`, send('POST')).catch(() => undefined)
}

/** Returns the new saved state. */
export async function toggleSaved(id: string): Promise<boolean> {
  const saved = getItem(KEYS.savedReplays, NO_IDS)
  const now = !saved.includes(id)
  setItem(KEYS.savedReplays, now ? [...saved, id] : saved.filter((s) => s !== id))
  return now
}

export async function getContinueListening(): Promise<Replay[]> {
  const progress = getItem(KEYS.replayProgress, NO_PROGRESS)
  const all = await catalog()
  return Object.entries(progress)
    .filter(([, p]) => p.percent >= 1 && p.percent < 98)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id]) => all.find((r) => r.id === id))
    .filter((r): r is ReplayBase => r !== undefined)
    .slice(0, 3)
    .map(withState)
}

/** Remembers how far you got; a finished replay leaves "Continue listening". */
export function saveReplayProgress(id: string, percent: number): void {
  const progress = { ...getItem(KEYS.replayProgress, NO_PROGRESS) }
  if (percent >= 98) delete progress[id]
  else progress[id] = { percent: Math.max(0, Math.round(percent)), at: Date.now() }
  setItem(KEYS.replayProgress, progress)
}

// ---- hosts -------------------------------------------------------------------
// NestJS: GET /hosts/:name (profile + their posts), PUT/DELETE /hosts/:name/follow

export interface HostProfile {
  name: string
  /** on air right now */
  live: Show[]
  upcoming: Show[]
  /** their recordings, newest first */
  recordings: Replay[]
  /** followers (a stable demo number for people who are not you) */
  followers: number
}

export async function getHost(name: string): Promise<HostProfile> {
  await delay(250)
  const same = (h: string) => h.toLowerCase() === name.toLowerCase()
  const live = (await getLiveShows()).filter((s) => same(s.host))
  const upcoming = (await getUpcomingShows()).filter((s) => same(s.host))
  const recordings = (await catalog())
    .filter((r) => same(r.host))
    .map(withState)
    .sort((a, b) => b.date.localeCompare(a.date))
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9000
  return { name, live, upcoming, recordings, followers: 120 + h }
}

// ---- membership --------------------------------------------------------------
// NestJS: GET /plans, GET /me/membership, POST /me/membership, DELETE /me/membership (no payments yet)

export async function getPlans(): Promise<Plan[]> {
  await delay(250)
  return PLANS.map((p) => ({ ...p, perks: [...p.perks] }))
}

export async function getMyMembership(): Promise<Membership> {
  await delay(150)
  return getItem(KEYS.membership, FREE_MEMBERSHIP)
}

export async function joinPlan(planId: PlanId): Promise<Membership> {
  await delay(500)
  const membership: Membership = planId === 'listener' ? FREE_MEMBERSHIP : { planId, since: new Date().toISOString() }
  setItem(KEYS.membership, membership)
  return membership
}

export async function cancelMembership(): Promise<Membership> {
  await delay(400)
  setItem(KEYS.membership, FREE_MEMBERSHIP)
  return FREE_MEMBERSHIP
}
