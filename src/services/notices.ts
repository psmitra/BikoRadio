// Scheduled shows, reminders, follows and notifications. All real: they come from the backend (`/api/radio/...`),
// nothing is kept in the browser. They are held in memory so every screen (the side menu, Live shows, the schedule,
// the notifications page) shows the same thing and a change appears everywhere at once.
//
// A scheduled show is an announcement: a thumbnail and a time. It never starts by itself; when its host has not
// gone live 15 minutes after the time, the backend stops listing it.
import { useEffect, useSyncExternalStore } from 'react'
import type { Show } from '../types'
import { formatDayMonth, formatTime } from '../utils/format'
import { backendJson, send } from './backend'
import { onSocket } from './socket'

export interface Notice {
  id: string
  /** a followed channel scheduled a show / is live; a show you set a reminder for starts soon / did not start */
  kind: 'scheduled' | 'live' | 'soon' | 'missed'
  title: string
  text: string
  image?: string
  channelId?: string
  scheduleId?: string
  broadcastId?: string
  /** when the show it is about is announced for */
  startsAt?: string
  at: string
  read: boolean
}

export interface ScheduleInput {
  channelId: string
  title: string
  description?: string
  /** local date and time, as the form gives them */
  date: string
  time: string
  /** the thumbnail */
  cover?: File
  /** a show for the channel's members only */
  membersOnly?: boolean
}

/** How long a scheduled show waits for its host after its time (the backend's rule; used here for wording only). */
export const SCHEDULE_WAIT_MIN = 15
/** People who set a reminder are told this long before the show. */
export const REMIND_BEFORE_MIN = 10
const REFRESH_MS = 60_000
const NOTICE_PAGE = 30
type NoticePage = { data: Notice[]; unread: number; hasMore: boolean }

interface State {
  /** every show still to come, soonest first (null: not loaded yet) */
  upcoming: Show[] | null
  notices: Notice[] | null
  /** there are older notifications than the ones loaded */
  olderNotices: boolean
  unread: number
  /** ids of the channels you follow (null: not loaded yet) */
  followed: ReadonlySet<string> | null
}

let state: State = { upcoming: null, notices: null, olderNotices: false, unread: 0, followed: null }
const listeners = new Set<() => void>()
const noticeListeners = new Set<(n: Notice) => void>()
let started = false

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => void listeners.delete(cb)
}

export async function loadUpcoming(): Promise<void> {
  set({ upcoming: (await backendJson<{ data: Show[] }>('/api/radio/schedules')).data })
}
async function loadNotices(): Promise<void> {
  const { data, unread, hasMore } = await backendJson<NoticePage>(`/api/radio/notifications?limit=${NOTICE_PAGE}`)
  // older ones already on screen stay there
  const older = (state.notices ?? []).filter((n) => data.length > 0 && n.at < data[data.length - 1].at)
  set({ notices: [...data, ...older], unread, olderNotices: older.length > 0 ? state.olderNotices : hasMore })
}
/** The next older notifications, added to the end of the list. */
export async function loadOlderNotices(): Promise<void> {
  const last = state.notices?.at(-1)
  if (!last) return
  const { data, hasMore } = await backendJson<NoticePage>(`/api/radio/notifications?limit=${NOTICE_PAGE}&before=${encodeURIComponent(last.at)}`)
  const have = new Set((state.notices ?? []).map((n) => n.id))
  set({ notices: [...(state.notices ?? []), ...data.filter((n) => !have.has(n.id))], olderNotices: hasMore })
}
async function loadFollowed(): Promise<void> {
  const { data } = await backendJson<{ data: { id: string }[] }>('/api/radio/follows')
  set({ followed: new Set(data.map((c) => c.id)) })
}
const quiet = (p: Promise<void>) => void p.catch(() => undefined) // tried again at the next refresh

/** Everything again (first use, and after the connection came back). */
export function reloadAll() {
  quiet(loadUpcoming())
  quiet(loadNotices())
  quiet(loadFollowed())
}

function start() {
  if (started) return
  started = true
  onSocket((m) => {
    if (m.t === 'ready') return reloadAll()
    if (m.t !== 'radio:notice') return
    const notice = m.notice as Notice
    set({ notices: [notice, ...(state.notices ?? []).filter((n) => n.id !== notice.id)], unread: m.unread as number })
    quiet(loadUpcoming()) // a show was scheduled, started or went away
    noticeListeners.forEach((l) => l(notice))
  })
  reloadAll()
  // shows appear, start and go away without this browser doing anything
  setInterval(() => quiet(loadUpcoming()), REFRESH_MS)
}

function useStore<T>(pick: (s: State) => T): T {
  const value = useSyncExternalStore(subscribe, () => pick(state))
  useEffect(start, [])
  return value
}

/** Shows still to come, soonest first; null while loading. Each says whether you set a reminder (`reminded`). */
export const useUpcoming = () => useStore((s) => s.upcoming)
export const useNotices = () => useStore((s) => s.notices)
/** True when there are older notifications to load (`loadOlderNotices`). */
export const useOlderNotices = () => useStore((s) => s.olderNotices)
export const useUnread = () => useStore((s) => s.unread)
/** The ids of the channels you follow; null while loading. */
export const useFollowed = () => useStore((s) => s.followed)

/** Called for every notification that arrives while the site is open. Returns the "stop listening". */
export function onNotice(cb: (n: Notice) => void): () => void {
  noticeListeners.add(cb)
  return () => void noticeListeners.delete(cb)
}

/** A notification's second line; the show's time is written in this browser's own time zone. */
export const noticeText = (n: Notice) => (n.startsAt ? `${n.text} · ${formatDayMonth(n.startsAt)}, ${formatTime(n.startsAt)}` : n.text)

/** Where a notification leads. */
export const noticeLink = (n: Notice) => (n.kind === 'live' && n.broadcastId ? `/listen/live/${n.broadcastId}` : n.channelId ? `/channel/${n.channelId}` : '/schedule')

// ---- changes --------------------------------------------------------------------

export async function setReminder(showId: string, on: boolean): Promise<void> {
  await backendJson(`/api/radio/schedules/${encodeURIComponent(showId)}/reminder`, send(on ? 'PUT' : 'DELETE'))
  if (state.upcoming) set({ upcoming: state.upcoming.map((s) => (s.id === showId ? { ...s, reminded: on } : s)) })
}

/** Announce a show on one of your channels. `coverSaved` is false when the show was saved but its image was not. */
export async function scheduleShow(input: ScheduleInput): Promise<{ show: Show; coverSaved: boolean }> {
  // one request carries the show and its thumbnail, so followers are told about both together
  const form = new FormData()
  form.append('channelId', input.channelId)
  form.append('title', input.title.trim())
  if (input.description?.trim()) form.append('description', input.description.trim())
  form.append('startsAt', new Date(`${input.date}T${input.time}`).toISOString())
  if (input.membersOnly) form.append('membersOnly', 'true')
  if (input.cover) form.append('file', input.cover)
  const show = await backendJson<Show & { coverSaved: boolean }>('/api/radio/schedules', { method: 'POST', body: form })
  await loadUpcoming().catch(() => undefined)
  return { show, coverSaved: show.coverSaved }
}

/** Change one of your scheduled shows: title, time, and a new thumbnail when one was picked. */
export async function updateScheduledShow(id: string, input: Pick<ScheduleInput, 'title' | 'date' | 'time' | 'cover' | 'membersOnly'>): Promise<{ coverSaved: boolean }> {
  await backendJson(`/api/radio/schedules/${encodeURIComponent(id)}`, send('PATCH', { title: input.title.trim(), startsAt: new Date(`${input.date}T${input.time}`).toISOString(), membersOnly: input.membersOnly }))
  let coverSaved = true
  if (input.cover) {
    const form = new FormData()
    form.append('file', input.cover)
    coverSaved = await backendJson(`/api/radio/schedules/${encodeURIComponent(id)}/cover`, { method: 'POST', body: form }).then(() => true, () => false)
  }
  await loadUpcoming().catch(() => undefined)
  return { coverSaved }
}

export async function cancelScheduledShow(id: string): Promise<void> {
  await backendJson(`/api/radio/schedules/${encodeURIComponent(id)}`, send('DELETE'))
  if (state.upcoming) set({ upcoming: state.upcoming.filter((s) => s.id !== id) })
}

/** Follow or stop following a channel. Returns the channel's number of followers. */
export async function followChannel(channelId: string, on: boolean): Promise<number> {
  const res = await backendJson<{ following: boolean; followers: number }>(`/api/radio/channels/${encodeURIComponent(channelId)}/follow`, send(on ? 'PUT' : 'DELETE'))
  const next = new Set(state.followed ?? [])
  if (on) next.add(channelId)
  else next.delete(channelId)
  set({ followed: next })
  return res.followers
}

/** You have seen your notifications: the unread mark goes away. */
export async function markNoticesRead(): Promise<void> {
  if (state.unread === 0) return
  set({ unread: 0 })
  await backendJson('/api/radio/notifications/read', send('POST')).catch(() => undefined)
}

/** A scheduled show whose time is here: from a quarter of an hour before it until it would go away. */
export const isDue = (s: Show, now = Date.now()) => new Date(s.startsAt).getTime() - now <= SCHEDULE_WAIT_MIN * 60_000
/** Its time has passed and the host has not started it yet. */
export const isWaiting = (s: Show, now = Date.now()) => new Date(s.startsAt).getTime() <= now
