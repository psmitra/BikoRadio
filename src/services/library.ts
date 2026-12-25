// Your saved recordings and how far you listened to each ("continue listening"). Real: the backend keeps them
// (`/api/radio/library`), so they are the same on every device. They are held in memory so every screen agrees
// and a change shows at once.
import { useEffect, useSyncExternalStore } from 'react'
import type { ReplayProgress } from '../types'
import { backendJson, backendUrl, send } from './backend'

interface Library {
  /** ids of the recordings you saved */
  saved: string[]
  progress: Record<string, ReplayProgress>
}

/** Heard this far, a recording counts as finished (the backend's rule too). */
const FINISHED_PERCENT = 98
/** While playing, the position is sent at most this often. */
const SEND_EVERY_MS = 10_000

let state: Library = { saved: [], progress: {} }
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

function set(next: Library) {
  state = next
  listeners.forEach((l) => l())
}
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => void listeners.delete(cb)
}

/** Resolves once your library is known (a failed load is tried again by the next caller). */
export function libraryLoaded(): Promise<void> {
  loading ??= backendJson<Library>('/api/radio/library').then(set, () => {
    loading = null
  })
  return loading
}

export const currentLibrary = () => state

function useLibrary<T>(pick: (l: Library) => T): T {
  const value = useSyncExternalStore(subscribe, () => pick(state))
  useEffect(() => void libraryLoaded(), [])
  return value
}
/** `const [savedIds] = useSavedReplays()` */
export const useSavedReplays = () => [useLibrary((l) => l.saved)] as const
export const useReplayProgress = () => [useLibrary((l) => l.progress)] as const

/** Save a recording, or take it off your saved list. Returns whether it is saved now. */
export async function toggleSaved(id: string): Promise<boolean> {
  await libraryLoaded()
  const now = !state.saved.includes(id)
  await backendJson(`/api/radio/replays/${encodeURIComponent(id)}/saved`, send(now ? 'PUT' : 'DELETE'))
  set({ ...state, saved: now ? [...state.saved.filter((s) => s !== id), id] : state.saved.filter((s) => s !== id) })
  return now
}

// ---- how far you listened ---------------------------------------------------------
// Shown at once from memory; sent to the backend every few seconds while playing, at the end, and when the page is
// left (so another device continues where this one stopped).

const unsent = new Map<string, number>()
let timer: ReturnType<typeof setTimeout> | undefined
const address = (id: string) => `/api/radio/replays/${encodeURIComponent(id)}/progress`

function flush() {
  clearTimeout(timer)
  timer = undefined
  for (const [id, percent] of unsent) void backendJson(address(id), send('PUT', { percent })).catch(() => undefined)
  unsent.clear()
}

export function saveReplayProgress(id: string, percent: number): void {
  const progress = { ...state.progress }
  const done = percent >= FINISHED_PERCENT
  if (done) delete progress[id]
  else progress[id] = { percent: Math.max(0, Math.round(percent)), at: Date.now() }
  set({ ...state, progress })
  unsent.set(id, percent)
  if (done) flush()
  else timer ??= setTimeout(flush, SEND_EVERY_MS)
}

// leaving the page: what was not sent yet still goes out
window.addEventListener('pagehide', () => {
  for (const [id, percent] of unsent) void fetch(backendUrl(address(id)), { ...send('PUT', { percent }), credentials: 'include', keepalive: true }).catch(() => undefined)
  unsent.clear()
})
