import { createContext, useContext } from 'react'
import type { useAudioPlayer } from '../../hooks/useAudioPlayer'

/** One thing that can be playing: a live stream or a recording. */
export interface Track {
  /** unique across kinds, e.g. "live:live-morning-rise" or "replay:rp-community-voices-42" */
  id: string
  kind: 'live' | 'replay'
  title: string
  subtitle: string
  /** audio address */
  src: string
  /** the play page of this audio */
  to: string
  /** length in seconds when known (recordings), used until the audio reports its own */
  duration?: number
}

export interface PlayerApi {
  /** what is loaded in the player now (null until something is started) */
  track: Track | null
  player: ReturnType<typeof useAudioPlayer>
  /** Load a track and play it. `fraction` (0 to 1) resumes a recording part-way. */
  start: (track: Track, options?: { fraction?: number }) => void
  /** Stop and close the player. */
  stop: () => void
}

export const PlayerContext = createContext<PlayerApi | null>(null)

export function usePlayer(): PlayerApi {
  const api = useContext(PlayerContext)
  if (!api) throw new Error('usePlayer needs <PlayerProvider>')
  return api
}

/**
 * Controls for one track. They are "live" only while that track is the one in the global player;
 * for any other track they read as stopped, and play() starts it.
 */
export function useTrackControls(track: Track | null) {
  const { track: loaded, player, start } = usePlayer()
  const current = !!track && loaded?.id === track.id
  return {
    current,
    playing: current && player.playing,
    loading: current && player.loading,
    error: current ? player.error : null,
    currentTime: current ? player.currentTime : 0,
    duration: current ? player.duration : 0,
    analyser: current ? player.analyser : null,
    volume: player.volume,
    setVolume: player.setVolume,
    seek: (seconds: number) => {
      if (current) player.seek(seconds)
    },
    toggle: async () => {
      if (!track) return
      if (current) await player.toggle()
      else start(track)
    },
  }
}
