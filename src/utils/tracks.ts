import type { Track } from '../components/player/playerContext'
import type { Replay, Show } from '../types'

export const replayTrack = (r: Replay): Track => ({
  id: `replay:${r.id}`,
  kind: 'replay',
  title: r.title,
  subtitle: r.host,
  src: r.parts[0]?.url ?? '',
  parts: r.parts.map((p) => ({ src: p.url, seconds: p.seconds })),
  to: `/listen/replay/${r.id}`,
  duration: r.duration,
  image: r.thumbnail,
})

export const liveTrack = (s: Show): Track => ({
  id: `live:${s.id}`,
  kind: 'live',
  title: s.title,
  subtitle: s.tagline ?? s.host,
  src: `agora:${s.id}`, // played through Agora, not an <audio> address
  to: `/listen/live/${s.id}`,
  image: s.thumbnail,
})
