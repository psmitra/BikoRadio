// API layer. Sign-in, channels and live broadcasts are real (the NestJS backend, see services/backend.ts,
// services/channels.ts and services/live.ts). Everything else still reads/writes the browser store (services/store.ts) and returns mock data; as each part
// moves to the backend its body here is replaced and its mock data deleted. README.md has the endpoint table.
import { REPLAY_CATALOG, DEFAULT_PROGRESS, DEFAULT_SAVED_IDS, type ReplayBase } from '../data/replays'
import { DEFAULT_REMINDER_IDS, TODAY_SCHEDULE, UPCOMING_SHOWS } from '../data/shows'
import { PLANS } from '../data/membership'
import type {
  Channel,
  ChatMessage,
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
import { addRecording, getRecordings, saveAudio, type Recording } from './recordings'
import { backendJson, send } from './backend'
import { currentChannels, deleteChannel as removeChannel, fetchMyChannels } from './channels'
import { hostBroadcast, onLiveEvent, recordingStream, stopHosting, type AgoraPass } from './live'
import { FREE_MEMBERSHIP, KEYS, NO_SHOWS, SEED_MESSAGES, chatKey, getItem, setItem } from './store'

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
let recorder: MediaRecorder | null = null
let chunks: Blob[] = []

/** Records the broadcast while you are on air, so the show can be published as a replay when it ends. */
function startRecorder(stream: MediaStream) {
  try {
    chunks = []
    recorder = new MediaRecorder(stream)
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }
    recorder.start(1000)
  } catch {
    recorder = null // this browser cannot record: the show is still published, with a demo clip
  }
}

function stopRecorder(): Promise<Blob | undefined> {
  const r = recorder
  recorder = null
  if (!r || r.state === 'inactive') return Promise.resolve(undefined)
  return new Promise((resolve) => {
    r.onstop = () => resolve(chunks.length > 0 ? new Blob(chunks, { type: r.mimeType }) : undefined)
    r.stop()
  })
}

/** Publishes the broadcast that is ending as a recording (it appears in My channels and Replays). */
async function publishRecording(c: Channel): Promise<void> {
  const seconds = c.liveSince ? Math.round((Date.now() - new Date(c.liveSince).getTime()) / 1000) : 0
  const blob = await stopRecorder()
  if (seconds < 2 || !blob) return
  const id = `rec-${Date.now()}`
  let hasAudio = false
  try {
    await saveAudio(id, blob)
    hasAudio = true
  } catch {
    /* storage blocked: publish without audio */
  }
  addRecording({ id, title: c.showTitle || c.name, channelId: c.id, channelName: c.name, category: c.category, date: new Date().toISOString(), duration: seconds, hasAudio, thumbnail: c.thumbnail, description: c.showDescription || c.description })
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
async function onAir(broadcastId: string, pass: AgoraPass, mic: MediaStream) {
  try {
    await hostBroadcast(broadcastId, pass, mic)
  } catch {
    stopMic()
    throw new Error('Could not connect the live audio. Check your connection and try again.')
  }
  startRecorder(recordingStream() ?? mic)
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
    await onAir(id, started.agora, mic)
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
  await onAir(broadcastId, pass, mic)
}

/** Ends the live broadcast of one channel (or whichever is live when no id is given). */
export async function endBroadcast(channelId?: string): Promise<void> {
  for (const c of channels().filter((x) => x.live && (!channelId || x.id === channelId))) {
    await publishRecording(c)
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
  void fetchMyChannels().catch(() => undefined)
})

// ---- chat --------------------------------------------------------------------
// NestJS: WebSocket gateway /chat (one room per channel)

const MAX_MESSAGES = 200

export async function sendMessage(user: string, text: string, room?: string): Promise<ChatMessage> {
  const msg: ChatMessage = {
    id: crypto.randomUUID(),
    user,
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }
  const key = chatKey(room)
  setItem(key, [...getItem(key, room ? [] : SEED_MESSAGES), msg].slice(-MAX_MESSAGES))
  return msg
}

// ---- replays -----------------------------------------------------------------
// NestJS: GET /replays?q=&category=&sort=&page=, PUT/DELETE /replays/:id/saved, GET /me/continue-listening

export const REPLAY_PAGE_SIZE = 8

const REPLAY_CATEGORIES = ['Talk', 'Music', 'News', 'Community', 'Faith', 'Education']

/** Your own recorded broadcasts are replays too. */
function recordingToReplay(r: Recording): ReplayBase {
  return {
    id: r.id,
    title: r.title,
    host: r.channelName,
    category: (REPLAY_CATEGORIES.includes(r.category) ? r.category : 'Community') as ReplayBase['category'],
    date: r.date,
    duration: r.duration,
    listens: 0,
    description: r.description,
  }
}

const catalog = (): ReplayBase[] => [...getRecordings().map(recordingToReplay), ...REPLAY_CATALOG]

function withState(r: ReplayBase): Replay {
  const saved = getItem(KEYS.savedReplays, DEFAULT_SAVED_IDS)
  const progress = getItem(KEYS.replayProgress, DEFAULT_PROGRESS)
  return { ...r, saved: saved.includes(r.id), progress: progress[r.id]?.percent ?? 0 }
}

/** One replay by id (undefined when it does not exist). */
export async function getReplay(id: string): Promise<Replay | undefined> {
  await delay(200)
  const r = catalog().find((x) => x.id === id)
  return r ? withState(r) : undefined
}

export async function getReplays(query: ReplayQuery = {}): Promise<ReplayPage> {
  await delay(300)
  const { q = '', category = 'All', sort = 'newest', page = 1 } = query
  const needle = q.trim().toLowerCase()
  const list = catalog().map(withState)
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

/** Returns the new saved state. */
export async function toggleSaved(id: string): Promise<boolean> {
  const saved = getItem(KEYS.savedReplays, DEFAULT_SAVED_IDS)
  const now = !saved.includes(id)
  setItem(KEYS.savedReplays, now ? [...saved, id] : saved.filter((s) => s !== id))
  return now
}

export async function getContinueListening(): Promise<Replay[]> {
  await delay(250)
  const progress = getItem(KEYS.replayProgress, DEFAULT_PROGRESS)
  return Object.entries(progress)
    .filter(([, p]) => p.percent >= 1 && p.percent < 98)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id]) => catalog().find((r) => r.id === id))
    .filter((r): r is ReplayBase => r !== undefined)
    .slice(0, 3)
    .map(withState)
}

/** Remembers how far you got; a finished replay leaves "Continue listening". */
export function saveReplayProgress(id: string, percent: number): void {
  const progress = { ...getItem(KEYS.replayProgress, DEFAULT_PROGRESS) }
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
  const recordings = catalog()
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
