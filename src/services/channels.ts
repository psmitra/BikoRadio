// Your radio channels and the lists for the channel form. Both are real: they come from the backend
// (`/api/radio/...`), nothing is kept in the browser. The list is held in memory so every screen shows the same
// channels and a change appears everywhere at once.
//
// Going live is not on the backend yet: `live`, `liveSince`, the show details and the counters a broadcast moves are
// still set in this browser (services/api.ts), so loading the list again keeps them for the channels that have them.
import { useEffect, useSyncExternalStore } from 'react'
import type { Channel, ChannelInput } from '../types'
import { backendFetch } from './backend'

/** A refusal from the backend: `message` is for the member, `fields` says which inputs are wrong. */
export class BackendProblem extends Error {
  readonly fields: Partial<Record<string, string>>
  constructor(message: string, fields: Partial<Record<string, string>> = {}) {
    super(message)
    this.fields = fields
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await backendFetch(path, init)
  const body = (await res.json().catch(() => null)) as (T & { message?: string; errors?: Record<string, string[]> }) | null
  if (!res.ok || body === null) {
    const fields = Object.fromEntries(Object.entries(body?.errors ?? {}).map(([k, v]) => [k, v[0]]))
    throw new BackendProblem(body?.message || 'Something went wrong. Please try again.', fields)
  }
  return body
}

const send = (method: string, data?: unknown): RequestInit => ({
  method,
  ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
})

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

/** What only this browser knows about a channel until broadcasts move to the backend. */
function withLocalState(fromServer: Channel, known: Channel | undefined): Channel {
  if (!known) return fromServer
  return {
    ...fromServer,
    live: known.live,
    liveSince: known.liveSince,
    showTitle: known.showTitle,
    showDescription: known.showDescription,
    thumbnail: known.thumbnail,
    shows: Math.max(fromServer.shows, known.shows),
    hoursOnAir: Math.max(fromServer.hoursOnAir, known.hoursOnAir),
  }
}

/** Load your channels from the backend (newest first). */
export async function fetchMyChannels(): Promise<Channel[]> {
  const { data } = await call<{ data: Channel[] }>('/api/radio/channels/mine')
  setChannels(data.map((c) => withLocalState(c, list.find((k) => k.id === c.id))))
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
  const saved = await call<Channel>(`/api/radio/channels/${encodeURIComponent(id)}`, send('PATCH', input))
  const channel = withLocalState(saved, list.find((c) => c.id === id))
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
