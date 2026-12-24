// Your radio channels and the lists for the channel form. Both are real: they come from the backend
// (`/api/radio/...`), nothing is kept in the browser. The list is held in memory so every screen shows the same
// channels and a change appears everywhere at once.
//
// Whether a channel is on air, and its counters, come from the backend too: after going live or ending a broadcast
// the list is loaded again.
import { useEffect, useSyncExternalStore } from 'react'
import type { Channel, ChannelInput } from '../types'
import { BackendProblem, backendJson, send } from './backend'

export { BackendProblem }

const call = backendJson

// ---- the list, in memory ------------------------------------------------------

let list: Channel[] = []
let firstLoad: Promise<unknown> | null = null
const listeners = new Set<() => void>()

/** The channels as they are known right now (empty until the first load has finished). */
export const currentChannels = () => list

/** Replace the list and tell every screen. */
export function setChannels(next: Channel[]) {
  list = next
  listeners.forEach((l) => l())
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => void listeners.delete(cb)
}

/** Load your channels from the backend (newest first). */
export async function fetchMyChannels(): Promise<Channel[]> {
  const { data } = await call<{ data: Channel[] }>('/api/radio/channels/mine')
  setChannels(data)
  return list
}

/**
 * Your channels: `const [channels] = useChannels()`. The first screen that needs them loads them; a failed load is
 * tried again by the next screen (My channels also shows the error and a retry).
 */
export function useChannels() {
  const channels = useSyncExternalStore(subscribe, currentChannels)
  useEffect(() => {
    firstLoad ??= fetchMyChannels().catch(() => (firstLoad = null))
  }, [])
  return [channels] as const
}

export async function createChannel(input: ChannelInput): Promise<Channel> {
  const channel = await call<Channel>('/api/radio/channels', send('POST', input))
  setChannels([channel, ...list])
  return channel
}

export async function updateChannel(id: string, input: ChannelInput): Promise<Channel> {
  const channel = await call<Channel>(`/api/radio/channels/${encodeURIComponent(id)}`, send('PATCH', input))
  setChannels(list.map((c) => (c.id === id ? channel : c)))
  return channel
}

export async function deleteChannel(id: string): Promise<void> {
  await call<{ ok: boolean }>(`/api/radio/channels/${encodeURIComponent(id)}`, send('DELETE'))
  setChannels(list.filter((c) => c.id !== id))
}

// ---- categories and languages (managed in the main platform's admin, Biko Radio section) ------------------------

export interface RadioOptions {
  categories: string[]
  languages: string[]
}

export const getRadioOptions = () => call<RadioOptions>('/api/radio/options')
