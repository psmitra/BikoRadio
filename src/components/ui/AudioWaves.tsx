import { useEffect, useRef } from 'react'

interface Props {
  /** The wave is only drawn while something is playing. */
  playing: boolean
  /** Real audio analysis (from useAudioPlayer). Without it the wave moves on its own, scaled by the volume. */
  analyser?: AnalyserNode | null
  /** 0 to 1; muted (0) flattens the fallback wave */
  volume?: number
  /** size, e.g. "h-12 w-48" */
  className?: string
  /** light: white / sky on photos and dark banners. brand: blue on white. */
  tone?: 'light' | 'brand'
}

const COLORS = { light: '#ffffff', brand: '#1d5fe0' }

/**
 * Thin vertical bars mirrored around the centre line, like a classic audio waveform, drawn on a canvas. It shows only while audio plays and
 * follows the sound when the browser can analyse it; otherwise it moves on its own, scaled by the volume.
 */
export default function AudioWaves({ playing, analyser, volume = 1, className = 'h-12 w-48', tone = 'light' }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const volumeRef = useRef(volume)
  volumeRef.current = volume

  useEffect(() => {
    const el = canvas.current
    if (!playing || !el) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const color = COLORS[tone]
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    const BAR = 3 // bar width in px
    const GAP = 3
    let level = new Float32Array(0) // smoothed height of each bar, 0 to 1
    let raf = 0

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      el.width = Math.max(1, Math.round(el.clientWidth * dpr))
      el.height = Math.max(1, Math.round(el.clientHeight * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      level = new Float32Array(Math.max(1, Math.floor((el.clientWidth + GAP) / (BAR + GAP))))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    const frame = (now: number) => {
      const w = el.clientWidth
      const h = el.clientHeight
      const mid = h / 2
      const t = now / 1000
      const n = level.length

      if (analyser && data) analyser.getByteFrequencyData(data)
      const amp = analyser ? 1 : volumeRef.current <= 0 ? 0 : 0.6 + 0.4 * volumeRef.current
      const used = n * (BAR + GAP) - GAP
      const x0 = (w - used) / 2

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      for (let i = 0; i < n; i++) {
        const pos = i / Math.max(1, n - 1)
        let target: number
        if (data) {
          // Bass in the middle, treble towards the edges, so the picture is symmetric and moves with the sound.
          const bin = Math.floor(Math.abs(pos - 0.5) * 2 * data.length * 0.6)
          target = Math.min(1, Math.pow(data[bin] / 255, 1.35) * 1.5)
        } else {
          // Each bar has its own speed and phase, so heights jump around like a real recording.
          const a1 = Math.sin(t * (3.1 + (i * 7) % 11 * 0.45) + i * 2.3)
          const a2 = Math.sin(t * (6.3 + (i * 5) % 7 * 0.6) + i * 0.9)
          target = (0.2 + 0.8 * Math.abs(0.6 * a1 + 0.4 * a2)) * amp
        }
        level[i] += (Math.max(0.06, target) - level[i]) * (reduced ? 1 : 0.35)
        const bh = Math.max(BAR, level[i] * (h - 2))
        const x = x0 + i * (BAR + GAP)
        ctx.beginPath()
        ctx.roundRect(x, mid - bh / 2, BAR, bh, BAR / 2)
        ctx.fill()
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [playing, analyser, tone])

  if (!playing) return null
  return <canvas ref={canvas} aria-hidden="true" className={`block ${className}`} />
}
