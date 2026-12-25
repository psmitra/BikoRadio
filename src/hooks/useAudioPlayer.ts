import { useCallback, useEffect, useRef, useState } from 'react'
import { backendUrl } from '../services/backend'

const VOLUME_KEY = 'biko-radio:volume'

function loadVolume(): number {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY) ?? '')
    if (Number.isFinite(v)) return Math.min(1, Math.max(0, v))
  } catch {
    /* storage unavailable */
  }
  return 0.6
}

/** Audio served by our backend (recordings): the browser may read it, when asked for with the member's session. */
function fromBackend(src: string): boolean {
  try {
    return new URL(src, location.href).origin === new URL(backendUrl('/')).origin
  } catch {
    return false
  }
}

/** The browser can only analyse sound from the same origin (or one that sends CORS headers). */
function isReadable(src: string): boolean {
  try {
    return new URL(src, location.href).origin === location.origin || fromBackend(src)
  } catch {
    return false
  }
}

interface Options {
  /**
   * true (default): a live stream. Pausing drops the buffer so "Listen live" always rejoins the present.
   * false: a recording. Pausing keeps your place and you can seek().
   */
  live?: boolean
}

export function useAudioPlayer(src: string, { live = true }: Options = {}) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const loadedSrc = useRef('')
  const pendingSeek = useRef<number | null>(null)
  const pendingFraction = useRef<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [volume, setVolumeState] = useState(loadVolume)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  /** goes up each time the audio plays to its end */
  const [finished, setFinished] = useState(0)
  const ctxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audio.volume = loadVolume()
    audioRef.current = audio

    const onTime = () => setCurrentTime(audio.currentTime)
    const onMeta = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration)
      if (pendingSeek.current !== null) {
        audio.currentTime = pendingSeek.current
        pendingSeek.current = null
      }
      if (pendingFraction.current !== null && Number.isFinite(audio.duration)) {
        audio.currentTime = pendingFraction.current * audio.duration
        pendingFraction.current = null
      }
    }
    const onEnded = () => {
      setPlaying(false)
      setFinished((n) => n + 1)
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('durationchange', onMeta)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    return () => {
      audio.pause()
      audio.src = ''
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('durationchange', onMeta)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
    }
  }, [])

  // A different source (e.g. another replay) starts from the beginning and stops playback.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || loadedSrc.current === src) return
    if (loadedSrc.current !== '') {
      audio.pause()
      audio.src = ''
      loadedSrc.current = ''
      pendingSeek.current = null
      pendingFraction.current = null
      setCurrentTime(0)
      setDuration(0)
      setPlaying(false)
    }
  }, [src])

  const play = useCallback(async () => {
    const audio = audioRef.current
    if (!audio || !src) return
    setError(null)
    setLoading(true)
    // Real wave analysis only works when the browser may read the sound: audio served from this site
    // (or, later, from the backend with CORS enabled). Other hosts keep playing normally without it.
    if (!ctxRef.current && isReadable(src)) {
      try {
        const ctx = new AudioContext()
        const node = ctx.createAnalyser()
        node.fftSize = 128
        node.smoothingTimeConstant = 0.8
        ctx.createMediaElementSource(audio).connect(node)
        node.connect(ctx.destination)
        ctxRef.current = ctx
        setAnalyser(node)
      } catch {
        /* not supported: the waves fall back to a simple animation */
      }
    }
    void ctxRef.current?.resume()
    try {
      if (live || loadedSrc.current !== src) {
        audio.crossOrigin = fromBackend(src) ? 'use-credentials' : null
        audio.src = src
        loadedSrc.current = src
      }
      await audio.play()
      setPlaying(true)
    } catch {
      setError(live ? 'Unable to play the stream right now.' : 'Unable to play this replay right now.')
      setPlaying(false)
    } finally {
      setLoading(false)
    }
  }, [src, live])

  const pause = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    if (live) {
      audio.src = '' // drop the live stream buffer
      loadedSrc.current = ''
    }
    setPlaying(false)
  }, [live])

  const toggle = useCallback(async () => {
    if (audioRef.current && !audioRef.current.paused) pause()
    else await play()
  }, [play, pause])

  /** Jump to a position in seconds (recordings only). Works before the audio has loaded too. */
  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current
    if (!audio) return
    const t = Math.max(0, seconds)
    setCurrentTime(t)
    if (audio.readyState >= 1) audio.currentTime = t
    else pendingSeek.current = t
  }, [])

  /** Jump to a fraction (0 to 1) of the recording, e.g. to resume where you left off. Call it before play(). */
  const seekFraction = useCallback((fraction: number) => {
    const audio = audioRef.current
    if (!audio) return
    const f = Math.min(1, Math.max(0, fraction))
    if (audio.readyState >= 1 && Number.isFinite(audio.duration)) audio.currentTime = f * audio.duration
    else pendingFraction.current = f
  }, [])

  const setVolume = useCallback((v: number) => {
    setVolumeState(v)
    if (audioRef.current) audioRef.current.volume = v
    try {
      localStorage.setItem(VOLUME_KEY, String(v))
    } catch {
      /* storage unavailable */
    }
  }, [])

  return { playing, loading, error, volume, analyser, currentTime, duration, finished, play, pause, toggle, seek, seekFraction, setVolume }
}
