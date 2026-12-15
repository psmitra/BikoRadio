import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAudioPlayer } from '../../hooks/useAudioPlayer'
import { saveReplayProgress } from '../../services/api'
import { resolveSrc } from '../../utils/tracks'
import { useToast } from '../ui/useToast'
import { PlayerContext, type PlayerApi, type Track } from './playerContext'

/**
 * The one audio player of the whole app. It sits above every page, so what you started keeps playing while you
 * browse (like YouTube's mini player). Pages ask it to start a track; the bar at the bottom shows what is playing.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [track, setTrack] = useState<Track | null>(null)
  const player = useAudioPlayer(track?.src ?? '', { live: track?.kind !== 'replay' })
  const pending = useRef<{ fraction: number } | null>(null)

  const { play, seekFraction, pause } = player
  const trackId = track?.id

  // A newly chosen track has its source in place after this render: jump to where to resume, then play.
  useEffect(() => {
    if (!pending.current) return
    const { fraction } = pending.current
    pending.current = null
    if (fraction > 0) seekFraction(fraction)
    void play()
  }, [trackId, play, seekFraction])

  useEffect(() => {
    if (player.error) toast.error({ title: 'Could not play this audio', message: player.error })
  }, [player.error, toast])

  // Remember how far you got in a recording so it shows under "Continue listening".
  const percent = player.duration > 0 ? Math.round((player.currentTime / player.duration) * 100) : 0
  useEffect(() => {
    if (trackId?.startsWith('replay:') && percent > 0) saveReplayProgress(trackId.slice('replay:'.length), percent)
  }, [trackId, percent])

  const start = useCallback(
    (next: Track, options?: { fraction?: number }) => {
      if (track?.id === next.id) {
        void play()
        return
      }
      void resolveSrc(next.src).then((src) => {
        pending.current = { fraction: options?.fraction ?? 0 }
        setTrack({ ...next, src })
      })
    },
    [track?.id, play],
  )

  const stop = useCallback(() => {
    pause()
    pending.current = null
    setTrack(null)
  }, [pause])

  const api = useMemo<PlayerApi>(() => ({ track, player, start, stop }), [track, player, start, stop])
  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>
}
