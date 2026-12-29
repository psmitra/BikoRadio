// API layer. Sign-in, channels, live broadcasts (with their chat and recording), replays, follows, scheduled shows,
// reminders and notifications are real (the NestJS backend: see services/backend.ts, channels.ts, live.ts and
// notices.ts), and so are saved replays and listening progress (library.ts) and channel memberships (memberships.ts).
// Nothing is kept in the browser any more. README.md has the endpoint table.
import type {
  Channel,
  Replay,
  ReplayPage,
  ReplayQuery,
  Show,
} from '../types'
import { BackendProblem, backendJson, send } from './backend'
import { currentChannels, deleteChannel as removeChannel, fetchMyChannels } from './channels'
import { addHostMic, hostBroadcast, onLiveEvent, recordingStream, stopHosting, type AgoraPass, type ChatEntry, type Person } from './live'
import { currentLibrary, libraryLoaded } from './library'

export { saveReplayProgress, toggleSaved } from './library'

// Your channels are loaded from the backend and held in memory (services/channels.ts).
const channels = currentChannels

// ---- shows -------------------------------------------------------------------
// Real: GET /api/radio/shows/live and GET /api/radio/schedules.

/** Everything that is live now, from the backend: your own broadcast first, then the most listened. */
export const LIVE_PAGE_SIZE = 12

export interface LiveQuery {
  page?: number
  size?: number
  q?: string
  category?: string
  /** others: not your own · yours: your own and the channels you follow */
  scope?: 'others' | 'yours'
}
export interface LivePage {
  items: Show[]
  total: number
  hasMore: boolean
  /** the categories of everything on air (not only this page) */
  categories: string[]
}

/** One page of what is live now: your own broadcast first, then the channels you follow, then everyone else. */
export async function getLivePage({ page = 1, size = LIVE_PAGE_SIZE, q = '', category = '', scope }: LiveQuery = {}): Promise<LivePage> {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  if (q.trim()) params.set('q', q.trim())
  if (category && category !== 'All') params.set('category', category)
  if (scope) params.set('scope', scope)
  const res = await backendJson<{ data: Show[]; total: number; hasMore: boolean; categories: string[] }>(`/api/radio/shows/live?${params}`)
  return { items: res.data, total: res.total, hasMore: res.hasMore, categories: res.categories }
}

/** The first live shows (a short list for the side of a page). */
export async function getLiveShows(): Promise<Show[]> {
  return (await getLivePage()).items
}

/** One live show by id (null when it is not on air any more). */
export async function getLiveShowById(id: string): Promise<Show | null> {
  try {
    return await backendJson<Show>(`/api/radio/shows/live/${encodeURIComponent(id)}`)
  } catch (e) {
    if (e instanceof BackendProblem && e.status === 404) return null
    throw e
  }
}

/** The live show to feature on the home page: the most listened one that is not your own (null: nobody is live). */
export async function getLiveShow(): Promise<Show | null> {
  return (await getLivePage({ scope: 'others', size: 1 })).items[0] ?? null
}

/** Shows still to come (real: `GET /api/radio/schedules`, see services/notices.ts). */
export async function getUpcomingShows(): Promise<Show[]> {
  return (await backendJson<{ data: Show[] }>('/api/radio/schedules')).data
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

/**
 * Send the microphone to the listeners, and record the whole conversation (you and the people you let on air).
 * `mic` null: a recorded file is the show; this tab is there to steer it, and sends nothing.
 */
async function onAir(broadcastId: string, pass: AgoraPass, mic: MediaStream | null, since: string) {
  try {
    await hostBroadcast(broadcastId, pass, mic)
  } catch {
    stopMic()
    throw new Error('Could not connect the live audio. Check your connection and try again.')
  }
  // the server records the show when it can (everyone on air, whatever happens to this tab); otherwise this browser does
  const toRecord = recordingStream() ?? mic
  if (!pass.serverRecording && toRecord) startRecorder(toRecord, broadcastId, since)
  if (mic) watchMic(mic, broadcastId)
}

/** The microphone was unplugged or taken away: connect whatever microphone there is now. */
function watchMic(mic: MediaStream, broadcastId: string) {
  mic.getAudioTracks()[0]?.addEventListener('ended', () => {
    if (micStream === mic) void resumeBroadcast(broadcastId).catch(() => stopHosting())
  })
}

/** On air with only a recorded file: start speaking as well. */
export async function turnOnMic(broadcastId: string): Promise<void> {
  const mic = await openMic()
  try {
    await addHostMic(mic)
  } catch {
    stopMic()
    throw new Error('Could not connect the microphone. Check your connection and try again.')
  }
  watchMic(mic, broadcastId)
}

export interface LiveDetails { title?: string; description?: string; cover?: File; /** the scheduled show this broadcast is */ scheduleId?: string; /** on air for members only (left out: as the scheduled show was announced) */ membersOnly?: boolean; /** one of your recorded files to broadcast in place of your microphone */ mediaId?: string }

/**
 * Start broadcasting on one of your channels. You can be live on one channel at a time: when you already are, the
 * backend refuses and its message says which broadcast to end first. Returns false for `coverSaved` when the
 * broadcast started but its image could not be stored.
 */
export async function goLive(channelId: string, details: LiveDetails = {}): Promise<{ coverSaved: boolean; /** the show is on air, but the file could not be started: why */ playProblem?: string }> {
  // a recorded file plays on the server: the microphone is not opened, and the browser does not ask for it
  const mic = details.mediaId ? null : await openMic()
  let started: { broadcast: Show; agora: AgoraPass; playProblem?: string }
  try {
    started = await backendJson(`/api/radio/channels/${encodeURIComponent(channelId)}/go-live`, send('POST', { title: details.title?.trim() || undefined, description: details.description?.trim() || undefined, scheduleId: details.scheduleId, membersOnly: details.membersOnly, mediaId: details.mediaId }))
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
  return { coverSaved, playProblem: started.playProblem }
}

/**
 * You are still live (after a reload, or from another tab) but this tab is not hosting: connect it again.
 * `mic: false`: without a microphone, to steer the recorded file that is on air.
 */
export async function resumeBroadcast(broadcastId: string, { mic: withMic = true }: { mic?: boolean } = {}): Promise<void> {
  const mic = withMic ? await openMic() : null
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
  void fetchMyChannels().catch(() => undefined)
})

// ---- replays -----------------------------------------------------------------
// Real: GET /api/radio/replays, GET /api/radio/replays/:id, POST .../listen, DELETE /api/radio/replays/:id. The audio
// is in Biko Radio's storage and comes through the backend. Still in this browser: what you saved and how far you got.

export const REPLAY_PAGE_SIZE = 8

/** A replay before your own state (saved / progress) is merged in. */
type ReplayBase = Omit<Replay, 'saved' | 'progress'>

interface ServerPage { data: ReplayBase[]; total: number; hasMore: boolean }

/** One page of recordings from the backend, which does the searching, filtering and ordering. */
function replayPage(query: Record<string, string | number | undefined>): Promise<ServerPage> {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') params.set(k, String(v))
  return backendJson<ServerPage>(`/api/radio/replays?${params}`)
}

function withState(r: ReplayBase): Replay {
  const { saved, progress } = currentLibrary()
  return { ...r, saved: saved.includes(r.id), progress: progress[r.id]?.percent ?? 0 }
}

/** A chat line of a finished show, with `t`: its seconds into the replay. */
export type TimedChat = ChatEntry & { t: number }
/** What happened during a show, for its replay: the chat, and who came on air (`on`) or left it. */
export interface ReplayTimeline {
  /** kept for members and you are not one: nothing is given */
  locked: boolean
  chat: TimedChat[]
  air: { t: number; user: Person; on: boolean }[]
}
const NO_TIMELINE: ReplayTimeline = { locked: false, chat: [], air: [] }

/** The chat and on-air moments of a replay. Empty when there is nothing (or it could not be loaded: the replay still plays). */
export async function getReplayTimeline(id: string): Promise<ReplayTimeline> {
  try {
    const t = await backendJson<ReplayTimeline & { v: number }>(`/api/radio/replays/${encodeURIComponent(id)}/timeline`)
    // a format this app does not know (a newer backend): show no chat rather than a wrong one
    return t.v === 1 ? t : NO_TIMELINE
  } catch {
    return NO_TIMELINE
  }
}

/** One replay by id (undefined when it does not exist). */
export async function getReplay(id: string): Promise<Replay | undefined> {
  try {
    await libraryLoaded() // so it starts from where you left off, also on another device
    return withState(await backendJson<ReplayBase>(`/api/radio/replays/${encodeURIComponent(id)}`))
  } catch (e) {
    if (e instanceof BackendProblem && e.status === 404) return undefined
    throw e
  }
}

export async function getReplays(query: ReplayQuery = {}): Promise<ReplayPage> {
  const { q = '', category = 'All', sort = 'newest', page = 1, yours, followedFirst } = query
  await libraryLoaded()
  const res = await replayPage({
    page: Math.max(1, page),
    size: REPLAY_PAGE_SIZE,
    q: q.trim(),
    sort,
    category: category === 'All' || category === 'Saved' ? undefined : category,
    scope: category === 'Saved' ? 'saved' : yours ? 'yours' : undefined,
    first: followedFirst ? 'followed' : undefined,
  })
  return { items: res.data.map(withState), total: res.total, hasMore: res.hasMore }
}

export type SavedKind = 'all' | 'live' | 'recorded'
/** Something you saved: a show that is on air, or a recording. */
export type SavedItem = ({ kind: 'live' } & Show) | ({ kind: 'recorded' } & Replay)

/** What you saved for later, a page at a time (the Watch later page). */
export async function getSaved(kind: SavedKind, page = 1): Promise<{ items: SavedItem[]; total: number; hasMore: boolean }> {
  await libraryLoaded()
  const res = await backendJson<{ data: SavedItem[]; total: number; hasMore: boolean }>(`/api/radio/saved?kind=${kind}&page=${page}&size=12`)
  return { items: res.data.map((x) => (x.kind === 'recorded' ? { ...withState(x), kind: 'recorded' as const } : x)), total: res.total, hasMore: res.hasMore }
}

export const MY_RECORDINGS_PAGE_SIZE = 12

/** The recordings of your own broadcasts, newest first, a page at a time. */
export async function getMyRecordings(page = 1): Promise<ReplayPage> {
  await libraryLoaded()
  const res = await replayPage({ scope: 'mine', page, size: MY_RECORDINGS_PAGE_SIZE })
  return { items: res.data.map(withState), total: res.total, hasMore: res.hasMore }
}

/** Remove one of your recordings: its audio is deleted from the storage. */
export async function deleteReplay(id: string): Promise<void> {
  await backendJson(`/api/radio/replays/${encodeURIComponent(id)}`, send('DELETE'))
}

/** Keep one of your recordings for members (Silver and above), or open it to everyone again. */
export async function setReplayMembersOnly(id: string, membersOnly: boolean): Promise<void> {
  await backendJson(`/api/radio/replays/${encodeURIComponent(id)}`, send('PATCH', { membersOnly }))
}

/** Someone started playing a replay (the "listens" number). */
export function countListen(id: string): void {
  void backendJson(`/api/radio/replays/${encodeURIComponent(id)}/listen`, send('POST')).catch(() => undefined)
}

/** Returns the new saved state. */
export async function getContinueListening(): Promise<Replay[]> {
  await libraryLoaded()
  const { progress } = currentLibrary()
  const begun = Object.entries(progress)
    .filter(([, p]) => p.percent >= 1 && p.percent < 98)
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, 6) // a few spare: some may have been deleted since
    .map(([id]) => id)
  if (begun.length === 0) return []
  const found = (await replayPage({ ids: begun.join(','), size: begun.length })).data
  return begun
    .map((id) => found.find((r) => r.id === id))
    .filter((r): r is ReplayBase => r !== undefined)
    .slice(0, 3)
    .map(withState)
}

/** Remembers how far you got; a finished replay leaves "Continue listening". */

// ---- hosts -------------------------------------------------------------------
// NestJS: GET /hosts/:name (profile + their posts), PUT/DELETE /hosts/:name/follow

/** Everything a channel's page shows. */
export interface ChannelPage {
  channel: Channel
  /** its broadcast, while it is on air */
  live: Show | null
  /** what it has announced */
  upcoming: Show[]
  /** its recordings, newest first (the first 60) */
  recordings: Replay[]
  recordingsTotal: number
}

/** Everything a host's page shows. A host is found by their id, never by name. */
export interface HostPage {
  id: string
  name: string
  /** their photo on the main platform */
  image: string | null
  mine: boolean
  /** followers of all their channels together */
  followers: number
  recordingsTotal: number
  channels: Channel[]
  live: Show[]
  upcoming: Show[]
  /** their three most listened recordings, and their three newest */
  top: Replay[]
  latest: Replay[]
}

type Raw<T, K extends keyof T> = Omit<T, K> & Record<K, ReplayBase[]>

export async function getChannelPage(id: string): Promise<ChannelPage> {
  await libraryLoaded()
  const page = await backendJson<Raw<ChannelPage, 'recordings'>>(`/api/radio/channels/${encodeURIComponent(id)}`)
  return { ...page, recordings: page.recordings.map(withState) }
}

export async function getHostPage(id: string): Promise<HostPage> {
  await libraryLoaded()
  const page = await backendJson<Raw<HostPage, 'top' | 'latest'>>(`/api/radio/hosts/${encodeURIComponent(id)}`)
  return { ...page, top: page.top.map(withState), latest: page.latest.map(withState) }
}
