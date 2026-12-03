// Tiny localStorage-backed store so data survives a refresh and stays in sync across
// components and browser tabs. When the NestJS backend exists, the API functions in
// api.ts will fetch from the server and this store can become a cache (or be removed).
import { useCallback, useSyncExternalStore } from 'react'
import { SAMPLE_CHANNELS } from '../data/channels'
import { DEFAULT_PROGRESS, DEFAULT_SAVED_IDS, type ReplayProgress } from '../data/replays'
import { DEFAULT_REMINDER_IDS } from '../data/shows'
import type { Channel, ChatMessage, Membership, QueueStatus, ScheduledShow } from '../types'

const listeners = new Set<() => void>()
const cache = new Map<string, { raw: string | null; value: unknown }>()

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Returns a stable reference until the stored value actually changes. */
export function getItem<T>(key: string, initial: T): T {
  const raw = readRaw(key)
  const hit = cache.get(key)
  if (hit && hit.raw === raw) return hit.value as T
  let value = initial
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T
    } catch {
      /* corrupt value: keep the default */
    }
  }
  cache.set(key, { raw, value })
  return value
}

export function setItem<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked or full: keep the value in memory for this session.
    cache.set(key, { raw: readRaw(key), value })
  }
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

export function useStored<T>(key: string, initial: T) {
  const value = useSyncExternalStore(subscribe, () => getItem(key, initial))
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = getItem(key, initial)
      setItem(key, typeof next === 'function' ? (next as (p: T) => T)(prev) : next)
    },
    [key, initial],
  )
  return [value, set] as const
}

// ---- keys and defaults -------------------------------------------------------

export const KEYS = {
  channels: 'biko-radio:channels',
  schedule: 'biko-radio:schedule',
  queue: 'biko-radio:queue',
  following: 'biko-radio:following',
  chat: 'biko-radio:chat',
  reminders: 'biko-radio:reminders',
  savedReplays: 'biko-radio:saved-replays',
  replayProgress: 'biko-radio:replay-progress',
  membership: 'biko-radio:membership',
} as const

/** Each channel has its own chat room; the general room (no channel) keeps the original key. */
export const chatKey = (room?: string) => (room ? `${KEYS.chat}:${room}` : KEYS.chat)

/** First-time visitors start with the three sample channels (data/channels.ts). */
export const DEFAULT_CHANNELS: Channel[] = SAMPLE_CHANNELS
export const NO_SHOWS: ScheduledShow[] = []
export const NO_MESSAGES: ChatMessage[] = []
export const FREE_MEMBERSHIP: Membership = { planId: 'listener' }

export function hasItem(key: string): boolean {
  return readRaw(key) !== null
}

export const SEED_MESSAGES: ChatMessage[] = [
  { id: 's1', user: 'Amina', text: 'Great topic today!', time: '10:02' },
  { id: 's2', user: 'Joseph', text: 'Hello from Nairobi 👋', time: '10:03' },
  { id: 's3', user: 'Grace', text: 'Can we talk about local youth radio next?', time: '10:05' },
]

export const useChannels = () => useStored(KEYS.channels, DEFAULT_CHANNELS)
export const useSchedule = () => useStored(KEYS.schedule, NO_SHOWS)
export const useQueueStatus = () => useStored<QueueStatus>(KEYS.queue, 'idle')
export const useFollowing = () => useStored(KEYS.following, false)
/** Chat messages of one room: pass a channel id, or nothing for the general room. */
export const useChat = (room?: string) => useStored(chatKey(room), room ? NO_MESSAGES : SEED_MESSAGES)
export const useReminders = () => useStored<string[]>(KEYS.reminders, DEFAULT_REMINDER_IDS)
export const useSavedReplays = () => useStored<string[]>(KEYS.savedReplays, DEFAULT_SAVED_IDS)
export const useReplayProgress = () => useStored<Record<string, ReplayProgress>>(KEYS.replayProgress, DEFAULT_PROGRESS)
export const useMembership = () => useStored<Membership>(KEYS.membership, FREE_MEMBERSHIP)

// Start-up housekeeping for channels saved by earlier versions of the app:
// - a broadcast only lasts as long as the tab that holds the microphone, so every channel starts offline
// - channels created before followers/shows/listeners/hoursOnAir existed get zeros
if (hasItem(KEYS.channels)) {
  const stored = getItem(KEYS.channels, DEFAULT_CHANNELS)
  const outdated = stored.some((c) => c.live || c.liveSince !== undefined || typeof c.followers !== 'number')
  if (outdated) {
    setItem(
      KEYS.channels,
      stored.map(({ liveSince: _ended, ...c }): Channel => {
        const old: Partial<Channel> = c // may come from an older version without the newer fields
        return { ...c, followers: old.followers ?? 0, shows: old.shows ?? 0, listeners: old.listeners ?? 0, hoursOnAir: old.hoursOnAir ?? 0, live: false }
      }),
    )
  }
}
