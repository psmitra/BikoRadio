import type { Channel, ChannelStatus } from '../types'

export const channelStatus = (c: Pick<Channel, 'live'>): ChannelStatus => (c.live ? 'live' : 'offline')

/** Stable index from an id, so a channel keeps the same banner colour. */
export function hashIndex(id: string, modulo: number): number {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % modulo
}
