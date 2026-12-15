// API layer. Today it reads/writes the browser store (services/store.ts) and returns mock data.
// When the NestJS backend is ready, replace each body with fetch() calls and keep the
// signatures so no component has to change. README.md has the endpoint table.
import { LIVE_STREAM_URL } from '../data/audio'
import { CATEGORIES, LANGUAGES } from '../data/channels'
import { REPLAY_CATALOG, DEFAULT_PROGRESS, DEFAULT_SAVED_IDS, type ReplayBase } from '../data/replays'
import { DEFAULT_REMINDER_IDS, LIVE_SHOWS, TODAY_SCHEDULE, UPCOMING_SHOWS } from '../data/shows'
import { PLANS } from '../data/membership'
import type {
  Channel,
  ChannelInput,
  ChatMessage,
  LiveShow,
  Membership,
  Plan,
  PlanId,
  QueueStatus,
  Replay,
  ReplayPage,
  ReplayQuery,
  ScheduleInput,
  ScheduleSlot,
  ScheduledShow,
  Show,
} from '../types'
import { addRecording, getRecordings, saveAudio, type Recording } from './recordings'
import { DEFAULT_CHANNELS, FREE_MEMBERSHIP, KEYS, NO_SHOWS, SEED_MESSAGES, chatKey, getItem, setItem } from './store'

export { CATEGORIES, LANGUAGES }

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms))

const channels = () => getItem(KEYS.channels, DEFAULT_CHANNELS)
const saveChannels = (list: Channel[]) => setItem(KEYS.channels, list)

// ---- shows -------------------------------------------------------------------
// NestJS: GET /shows/live, GET /shows/upcoming, GET /shows/schedule

export async function getLiveShow(): Promise<LiveShow> {
  await delay(100)
  return {
    id: 'show-1',
    title: 'Community voices',
    tagline: 'Real people. Real conversations. Stronger communities.',
    streamUrl: LIVE_STREAM_URL,
    isLive: true,
  }
}

/** The id of a live show that is one of your own broadcasts ("mine-<channel id>"). */
export const isMyShow = (id: string) => id.startsWith('mine-')

const SHOW_CATEGORIES_OK = ['Talk', 'Music', 'News', 'Community', 'Education', 'Faith']

/** Live now: your own broadcast first (if you are on air), then everyone else's. */
export async function getLiveShows(): Promise<Show[]> {
  await delay(350)
  const mine: Show[] = channels()
    .filter((c) => c.live)
    .map((c) => ({
      id: `mine-${c.id}`,
      title: c.showTitle || c.name,
      host: 'You',
      category: (SHOW_CATEGORIES_OK.includes(c.category) ? c.category : 'Talk') as Show['category'],
      status: 'live',
      listeners: 0,
      startsAt: c.liveSince ?? new Date().toISOString(),
      tagline: c.showDescription || c.description || `on ${c.name}`,
      streamUrl: LIVE_STREAM_URL,
      thumbnail: c.thumbnail,
    }))
  return [...mine, ...LIVE_SHOWS.map((s) => ({ ...s }))]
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
  await delay(250)
  const today = new Date().toDateString()
  const mine: ScheduleSlot[] = myScheduledShows()
    .filter((s) => new Date(s.startsAt).toDateString() === today)
    .map((s) => ({ id: s.id, title: s.title, startsAt: s.startsAt, status: 'upcoming' }))
  return [...TODAY_SCHEDULE, ...mine].sort((a, b) => (a.status === 'live' ? -1 : b.status === 'live' ? 1 : a.startsAt.localeCompare(b.startsAt)))
}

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
// NestJS: GET /channels/mine, POST /channels, PATCH /channels/:id, DELETE /channels/:id

export async function getMyChannels(): Promise<Channel[]> {
  await delay(300)
  return channels()
}

export async function createChannel(input: ChannelInput): Promise<Channel> {
  await delay()
  const channel: Channel = {
    ...input,
    name: input.name.trim(),
    description: input.description.trim(),
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    live: false,
    followers: 0,
    shows: 0,
    listeners: 0,
    hoursOnAir: 0,
  }
  saveChannels([channel, ...channels()])
  return channel
}

export async function updateChannel(id: string, input: ChannelInput): Promise<Channel> {
  await delay(300)
  const current = channels().find((c) => c.id === id)
  if (!current) throw new Error('This channel no longer exists.')
  const updated: Channel = { ...current, ...input, name: input.name.trim(), description: input.description.trim() }
  saveChannels(channels().map((c) => (c.id === id ? updated : c)))
  return updated
}

export async function deleteChannel(id: string): Promise<void> {
  if (channels().find((c) => c.id === id)?.live) {
    void stopRecorder()
    stopMic()
  }
  saveChannels(channels().filter((c) => c.id !== id))
}

// ---- broadcasting ------------------------------------------------------------
// NestJS: POST /channels/:id/go-live, POST /channels/:id/end
// Going live opens the microphone. Sending the audio to listeners needs the backend
// (Icecast/WebRTC); until then the mic is only held open so the flow can be tested.

let micStream: MediaStream | null = null
let recorder: MediaRecorder | null = null
let chunks: Blob[] = []

/** Records what you say while you are on air, so the show can be published as a replay when it ends. */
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
  if (seconds < 2) return
  const id = `rec-${Date.now()}`
  let hasAudio = false
  if (blob) {
    try {
      await saveAudio(id, blob)
      hasAudio = true
    } catch {
      /* storage blocked: publish without audio */
    }
  }
  addRecording({ id, title: c.showTitle || c.name, channelId: c.id, channelName: c.name, category: c.category, date: new Date().toISOString(), duration: seconds, hasAudio, thumbnail: c.thumbnail, description: c.showDescription })
}

function stopMic() {
  micStream?.getTracks().forEach((t) => t.stop())
  micStream = null
}

export interface LiveDetails { title?: string; description?: string; thumbnail?: string }

export async function goLive(channelId: string, details: LiveDetails = {}): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser cannot access the microphone (use HTTPS or localhost).')
  }
  // Whatever was live before ends first, and is published as a recording.
  for (const c of channels().filter((x) => x.live)) await publishRecording(c)
  try {
    stopMic()
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    startRecorder(micStream)
  } catch {
    throw new Error('Microphone access was blocked. Allow it in your browser to go live.')
  }
  const since = new Date().toISOString()
  // Only one of your channels can be live at a time. Whatever was live before ends first.
  saveChannels(finish(channels()).map((c) => (c.id === channelId ? { ...c, live: true, liveSince: since, showTitle: details.title?.trim() || undefined, showDescription: details.description?.trim() || undefined, thumbnail: details.thumbnail } : c)))
}

/** Ends every live broadcast and books the time on air and one more show. */
function finish(list: Channel[]): Channel[] {
  const now = Date.now()
  return list.map((c) => {
    if (!c.live) return c
    const hours = c.liveSince ? Math.max(0, (now - new Date(c.liveSince).getTime()) / 3_600_000) : 0
    const { liveSince: _ended, showTitle: _t, showDescription: _d, thumbnail: _th, ...rest } = c
    return { ...rest, live: false, shows: c.shows + 1, hoursOnAir: c.hoursOnAir + hours }
  })
}

/** Ends the live broadcast of one channel (or whichever is live when no id is given). */
export async function endBroadcast(channelId?: string): Promise<void> {
  for (const c of channels().filter((x) => x.live && (!channelId || x.id === channelId))) await publishRecording(c)
  stopMic()
  saveChannels(channels().map((c) => (!channelId || c.id === channelId ? finish([c])[0] : c)))
}

/** Same as endBroadcast() with no id; kept for the Broadcaster tools. */
export const endLive = () => endBroadcast()

// ---- call queue --------------------------------------------------------------

const setQueue = (s: QueueStatus) => setItem(KEYS.queue, s)

export async function joinQueue(): Promise<void> {
  await delay()
  setQueue('queued')
}

export async function approveCaller(): Promise<void> {
  // Backend: the host approves from the studio. Here a timer stands in for the host.
  if (getItem<QueueStatus>(KEYS.queue, 'idle') === 'queued') setQueue('approved')
}

export async function leaveQueue(): Promise<void> {
  setQueue('idle')
}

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
