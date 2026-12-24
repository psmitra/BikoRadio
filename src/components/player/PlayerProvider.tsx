import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAudioPlayer } from '../../hooks/useAudioPlayer'
import { useLivePlayer } from '../../hooks/useLivePlayer'
import { countListen, saveReplayProgress } from '../../services/api'
import { useToast } from '../ui/useToast'
import { PlayerContext, type PlayerApi, type Track } from './playerContext'

const NO_PARTS: { src: string; seconds: number }[] = []

/**
 * The one audio player of the whole app. It sits above every page, so what you started keeps playing while you
 * browse (like YouTube's mini player). Pages ask it to start a track; the bar at the bottom shows what is playing.
 *
 * Recordings play in an <audio> element; a live broadcast's sound comes through Agora. Both look the same to the app.
 * A recording can be several audio files in a row (the host reloaded the page during the show): they are played one
 * after the other and shown as one, with one length and one position.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [track, setTrack] = useState<Track | null>(null)
  const [part, setPart] = useState(0)
  const parts = track?.kind === 'replay' ? (track.parts?.length ? track.parts : [{ src: track.src, seconds: track.duration ?? 0 }]) : NO_PARTS
  const file = useAudioPlayer(parts[part]?.src ?? '', { live: false })
  const live = useLivePlayer(track?.kind === 'live' ? track.id.slice('live:'.length) : null, file)
  // what to do once the chosen file is in place: jump (seconds into that file, or a fraction of the whole), then play
  const pending = useRef<{ seconds?: number; fraction?: number; play: boolean } | null>(null)

  const before = useMemo(() => parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.seconds, 0)), [parts])
  const known = parts.reduce((sum, p) => sum + p.seconds, 0)
  const total = parts.length > 1 || file.duration === 0 ? known : file.duration
  const { play: playFile, seek: seekFile, seekFraction: fractionFile, pause: pauseFile, playing: filePlaying, finished } = file

  /** Jump to `seconds` of the whole recording. True when that meant switching to another file. */
  const seek = useCallback(
    (seconds: number, thenPlay = filePlaying) => {
      if (parts.length <= 1) return void seekFile(seconds)
      let i = parts.length - 1
      while (i > 0 && seconds < before[i]) i--
      if (i === part) return void seekFile(seconds - before[i])
      pending.current = { seconds: seconds - before[i], play: thenPlay }
      setPart(i)
      return true
    },
    [parts, before, part, seekFile, filePlaying],
  )

  const trackId = track?.id
  // A newly chosen track or file has its source in place after this render: jump to where to resume, then play.
  useEffect(() => {
    const p = pending.current
    if (!p) return
    pending.current = null
    if (track?.kind === 'live') return void live.play()
    if (p.seconds !== undefined) seekFile(p.seconds)
    else if (p.fraction) {
      // A recording made in the browser does not carry its own length, so the place is worked out from the length
      // the backend measured; only a file without one falls back to the browser's idea of its length.
      if (known <= 0) fractionFile(p.fraction)
      else if (seek(p.fraction * known, p.play)) return // another file: this runs again when it is in place
    }
    if (p.play) void playFile()
  }, [trackId, part]) // eslint-disable-line react-hooks/exhaustive-deps

  // One file played to its end: go on with the next one.
  useEffect(() => {
    if (finished === 0 || part >= parts.length - 1) return
    pending.current = { seconds: 0, play: true }
    setPart(part + 1)
  }, [finished]) // eslint-disable-line react-hooks/exhaustive-deps

  const recorded = useMemo(
    () => ({
      ...file,
      currentTime: (before[part] ?? 0) + file.currentTime,
      duration: total,
      seek: (seconds: number) => void seek(seconds),
      seekFraction: (fraction: number) => void seek(fraction * total),
    }),
    [file, before, part, total, seek],
  )
  const player = track?.kind === 'live' ? live : recorded

  useEffect(() => {
    if (player.error) toast.error({ title: 'Could not play this audio', message: player.error })
  }, [player.error, toast])

  // Remember how far you got in a recording so it shows under "Continue listening".
  const percent = player.duration > 0 ? Math.round((player.currentTime / player.duration) * 100) : 0
  useEffect(() => {
    if (trackId?.startsWith('replay:') && percent > 0) saveReplayProgress(trackId.slice('replay:'.length), percent)
  }, [trackId, percent])

  const { play } = player
  const start = useCallback(
    (next: Track, options?: { fraction?: number }) => {
      if (track?.id === next.id) {
        void play()
        return
      }
      if (next.kind === 'replay') countListen(next.id.slice('replay:'.length))
      pending.current = { fraction: options?.fraction ?? 0, play: true }
      setPart(0)
      setTrack(next)
    },
    [track?.id, play],
  )

  const { pause: pauseLive } = live
  const stop = useCallback(() => {
    pauseFile()
    pauseLive()
    pending.current = null
    setTrack(null)
  }, [pauseFile, pauseLive])

  // The live broadcast you were playing has ended: close the player.
  useEffect(() => {
    if (live.ended) setTrack(null)
  }, [live.ended])

  const api = useMemo<PlayerApi>(() => ({ track, player, start, stop }), [track, player, start, stop])
  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>
}
