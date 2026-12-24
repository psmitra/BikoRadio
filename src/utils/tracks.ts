import { SAMPLE_REPLAY_URL } from '../data/audio'
import type { Track } from '../components/player/playerContext'
import { recordingUrl } from '../services/recordings'
import type { Replay, Show } from '../types'

export const replayTrack = (r: Replay): Track => ({
  id: `replay:${r.id}`,
  kind: 'replay',
  title: r.title,
  subtitle: r.host,
  // your own recordings are loaded from this browser; the others use the demo clip
  src: r.id.startsWith('rec-') ? `local-recording:${r.id}` : `${SAMPLE_REPLAY_URL}#${r.id}`,
  to: `/listen/replay/${r.id}`,
  duration: r.duration,
})

export const liveTrack = (s: Show): Track => ({
  id: `live:${s.id}`,
  kind: 'live',
  title: s.title,
  subtitle: s.tagline ?? s.host,
  src: `agora:${s.id}`, // played through Agora, not an <audio> address
  to: `/listen/live/${s.id}`,
})

/** Turns "local-recording:<id>" into a playable address (or the demo clip when no audio was saved). */
export async function resolveSrc(src: string): Promise<string> {
  const prefix = 'local-recording:'
  if (!src.startsWith(prefix)) return src
  const id = src.slice(prefix.length)
  return (await recordingUrl(id)) ?? `${SAMPLE_REPLAY_URL}#${id}`
}
