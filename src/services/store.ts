// Tiny localStorage-backed store so data survives a refresh and stays in sync across
// components and browser tabs. When the NestJS backend exists, the API functions in
// api.ts will fetch from the server and this store can become a cache (or be removed).
import { useCallback, useSyncExternalStore } from 'react'
import type { Membership } from '../types'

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
  membership: 'biko-radio:membership',
} as const

export const FREE_MEMBERSHIP: Membership = { planId: 'listener' }

/** Your channels come from the backend, not from this browser store; the hook lives with them. */
export { useChannels } from './channels'
export const useMembership = () => useStored<Membership>(KEYS.membership, FREE_MEMBERSHIP)

// Channels, live broadcasts, chat, recordings, follows, scheduled shows, reminders, saved replays and listening
// progress moved to the backend: forget
// what older versions kept in this browser.
const GONE = ['channels', 'queue', 'recordings', 'schedule', 'following', 'followed-hosts', 'reminders', 'notified', 'saved-replays', 'replay-progress'].map((k) => `biko-radio:${k}`)
try {
  for (const key of Object.keys(localStorage)) {
    if (GONE.includes(key) || key.startsWith('biko-radio:chat')) localStorage.removeItem(key)
  }
  indexedDB.deleteDatabase('biko-radio') // the audio of recordings that were kept in the browser
} catch {
  /* storage blocked: nothing to forget */
}
