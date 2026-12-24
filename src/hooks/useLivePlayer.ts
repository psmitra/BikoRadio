import { useCallback, useEffect, useState } from 'react'
import { liveAnalyser, listenLive, setLiveVolume, stopListening, useLive } from '../services/live'
import type { useAudioPlayer } from './useAudioPlayer'

/**
 * The player for a live broadcast (its sound comes through Agora), with the same controls as useAudioPlayer so the
 * app does not care which one is playing. The volume is the one volume of the app, kept by the recordings player.
 */
export function useLivePlayer(broadcastId: string | null, recorded: ReturnType<typeof useAudioPlayer>) {
  const live = useLive()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const here = !!broadcastId && live.broadcast === broadcastId
  const playing = here && live.listening
  const { volume, setVolume: setRecordedVolume } = recorded

  useEffect(() => setLiveVolume(volume), [volume])

  // Another track (or none) was chosen: stop this broadcast's sound.
  useEffect(() => {
    if (!broadcastId) return
    return () => void stopListening()
  }, [broadcastId])

  const play = useCallback(async () => {
    if (!broadcastId) return
    setError(null)
    setLoading(true)
    try {
      await listenLive(broadcastId)
    } catch (e) {
      const ended = e instanceof Error && 'status' in e && (e as { status: number }).status === 404
      setError(ended ? 'This broadcast has ended.' : e instanceof Error && !('status' in e) && e.message.startsWith('You are on air') ? e.message : 'Unable to play the live show right now.')
    } finally {
      setLoading(false)
    }
  }, [broadcastId])

  const pause = useCallback(() => void stopListening(), [])
  const toggle = useCallback(async () => {
    if (playing) pause()
    else await play()
  }, [playing, play, pause])
  const nothing = useCallback(() => {}, [])

  return {
    playing,
    loading,
    error,
    volume,
    analyser: playing ? liveAnalyser() : null,
    currentTime: 0,
    duration: 0,
    finished: 0,
    play,
    pause,
    toggle,
    seek: nothing as (seconds: number) => void,
    seekFraction: nothing as (fraction: number) => void,
    setVolume: setRecordedVolume,
    /** the broadcast ended while it was loaded here */
    ended: here && live.ended,
  }
}
