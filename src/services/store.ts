// Tiny localStorage-backed store so data survives a refresh and stays in sync across
// components and browser tabs. When the NestJS backend exists, the API functions in
// api.ts will fetch from the server and this store can become a cache (or be removed).
import { useCallback, useSyncExternalStore } from 'react'
import { DEFAULT_REMINDER_IDS } from '../data/shows'
import type { Membership, ReplayProgress, ScheduledShow } from '../types'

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
  schedule: 'biko-radio:schedule',
  following: 'biko-radio:following',
  followedHosts: 'biko-radio:followed-hosts',
  reminders: 'biko-radio:reminders',
  savedReplays: 'biko-radio:saved-replays',
  replayProgress: 'biko-radio:replay-progress',
  membership: 'biko-radio:membership',
} as const

export const NO_SHOWS: ScheduledShow[] = []
export const NO_IDS: string[] = []
export const NO_PROGRESS: Record<string, ReplayProgress> = {}
export const FREE_MEMBERSHIP: Membership = { planId: 'listener' }

/** Your channels come from the backend, not from this browser store; the hook lives with them. */
export { useChannels } from './channels'
export const useSchedule = () => useStored(KEYS.schedule, NO_SHOWS)
export const useFollowing = () => useStored(KEYS.following, false)
const NO_HOSTS: string[] = []
/** Names of the hosts you follow. */
export const useFollowedHosts = () => useStored<string[]>(KEYS.followedHosts, NO_HOSTS)
export const useReminders = () => useStored<string[]>(KEYS.reminders, DEFAULT_REMINDER_IDS)
export const useSavedReplays = () => useStored<string[]>(KEYS.savedReplays, NO_IDS)
export const useReplayProgress = () => useStored<Record<string, ReplayProgress>>(KEYS.replayProgress, NO_PROGRESS)
export const useMembership = () => useStored<Membership>(KEYS.membership, FREE_MEMBERSHIP)

// Channels, live broadcasts, chat and recordings moved to the backend: forget what older versions kept in this browser.
try {
  for (const key of Object.keys(localStorage)) {
    if (key === 'biko-radio:channels' || key === 'biko-radio:queue' || key === 'biko-radio:recordings' || key.startsWith('biko-radio:chat')) localStorage.removeItem(key)
  }
  indexedDB.deleteDatabase('biko-radio') // the audio of recordings that were kept in the browser
} catch {
  /* storage blocked: nothing to forget */
}
