import { faBookmark as faBookmarkOutline } from '@fortawesome/free-regular-svg-icons'
import { faBookmark, faPause, faPlay, faShareNodes, faSpinner } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState } from 'react'
import type { Replay } from '../../types'
import { formatDayMonth, formatDuration } from '../../utils/format'
import AudioWaves from '../ui/AudioWaves'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Icon from '../ui/Icon'
import VolumeControl from '../ui/VolumeControl'

interface Props {
  replay: Replay
  isLatest: boolean
  saved: boolean
  playing: boolean
  loading: boolean
  /** seconds */
  currentTime: number
  /** seconds; 0 until the audio has loaded, then the real length is used */
  duration: number
  /** 0 to 1 */
  volume: number
  analyser?: AnalyserNode | null
  onVolume: (v: number) => void
  onToggle: () => void
  onSeek: (seconds: number) => void
  /** moments worth jumping to (a guest on air, a shout-out), as dots over the seek bar */
  markers?: { t: number; label: string }[]
  onShare: () => void
  onToggleSave: () => void
}

/** Featured replay: artwork banner with a big play button, and a seek bar underneath. */
export default function ReplayPlayer({ replay, isLatest, saved, playing, loading, currentTime, duration, volume, analyser, onVolume, onToggle, onSeek, markers = [], onShare, onToggleSave }: Props) {
  const [imgOk, setImgOk] = useState(true)
  // While playing, the big button fades away after a moment (like YouTube) and comes back on move, tap or pause.
  const [awake, setAwake] = useState(true)
  const timer = useRef<number | undefined>(undefined)
  const wake = () => {
    setAwake(true)
    window.clearTimeout(timer.current)
    if (playing) timer.current = window.setTimeout(() => setAwake(false), 2500)
  }
  useEffect(() => {
    setAwake(true)
    window.clearTimeout(timer.current)
    if (playing) timer.current = window.setTimeout(() => setAwake(false), 2500)
    return () => window.clearTimeout(timer.current)
  }, [playing])
  const showButton = !playing || awake
  // The demo clip is shorter than the listed episode, so time is shown on the episode's own length.
  const total = replay.duration > 0 ? replay.duration : duration
  const scale = duration > 0 && total > 0 ? total / duration : 1
  const shown = currentTime * scale
  const pct = total > 0 ? Math.min(100, (shown / total) * 100) : 0

  return (
    <section aria-label={`Replay player: ${replay.title}`} className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
      <div
        onMouseMove={wake}
        onTouchStart={wake}
        onClick={(e) => { if (!(e.target as HTMLElement).closest('button, input, a, label')) onToggle() }}
        className="relative isolate flex min-h-72 cursor-pointer flex-col bg-linear-to-br from-navy to-brand p-5 text-white sm:min-h-[340px]"
      >
        {imgOk && <img src={replay.thumbnail ?? '/images/hero.jpg'} alt="" onError={() => setImgOk(false)} className="absolute inset-0 -z-10 size-full object-cover" />}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/30 to-black/40" />

        <div>
          <Badge variant="popular">{isLatest ? 'REPLAY · LATEST' : 'REPLAY'}</Badge>
        </div>

        <div className="flex flex-1 items-center justify-center py-4">
          <AudioWaves playing={playing} analyser={analyser} volume={volume} className={`h-16 min-w-0 flex-1 transition-all duration-300 sm:max-w-44 ${showButton ? "mr-3 sm:mr-5" : "mr-0 sm:max-w-none"}`} />
          <button
            type="button"
            onClick={onToggle}
            disabled={loading}
            aria-label={playing ? `Pause ${replay.title}` : `Play ${replay.title}`}
            onFocus={wake}
            tabIndex={showButton ? 0 : -1}
            className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-white/95 text-brand shadow-xl transition-all duration-300 hover:scale-105 ${showButton ? "size-[76px] opacity-100" : "pointer-events-none size-0 opacity-0"} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-80`}
          >
            <Icon icon={loading ? faSpinner : playing ? faPause : faPlay} size={26} className={loading ? 'animate-spin' : playing ? '' : 'translate-x-0.5'} />
          </button>
          <AudioWaves playing={playing} analyser={analyser} volume={volume} className={`h-16 min-w-0 flex-1 transition-all duration-300 sm:max-w-44 ${showButton ? "ml-3 sm:ml-5" : "ml-0 sm:max-w-none"}`} />
        </div>

        <div>
          <h2 className="text-2xl font-extrabold leading-tight sm:text-4xl">{replay.title}</h2>
          <p className="mt-1 text-sm text-white/90">
            {replay.host} · {formatDayMonth(replay.date)} · {formatDuration(replay.duration)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-5">
        <button
          type="button"
          onClick={onToggle}
          disabled={loading}
          aria-label={playing ? 'Pause' : 'Play'}
          className="btn-blue grid size-10 shrink-0 place-items-center rounded-full disabled:opacity-80"
        >
          <Icon icon={loading ? faSpinner : playing ? faPause : faPlay} size={14} className={loading ? 'animate-spin' : playing ? '' : 'translate-x-px'} />
        </button>
        <span className="w-10 shrink-0 text-xs font-bold tabular-nums sm:w-12">{formatDuration(shown)}</span>
        <div className="relative flex min-w-0 flex-1 items-center">
        {markers.map((m, i) => (
          <button
            key={i}
            type="button"
            data-marker
            title={`${formatDuration(m.t)}  ${m.label}`}
            aria-label={`${m.label}, ${formatDuration(m.t)}`}
            onClick={() => onSeek(m.t / scale)}
            style={{ left: `${Math.min(100, (m.t / Math.max(1, total)) * 100)}%` }}
            className="absolute -top-2 z-10 size-2 -translate-x-1/2 rounded-full bg-gold ring-1 ring-white transition-transform hover:scale-150"
          />
        ))}
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(total))}
          step={1}
          value={Math.min(Math.floor(shown), Math.max(1, Math.floor(total)))}
          onChange={(e) => onSeek(Number(e.target.value) / scale)}
          aria-label="Seek"
          aria-valuetext={`${formatDuration(shown)} of ${formatDuration(total)}`}
          className="biko-range min-w-0 flex-1"
          style={{ ['--pct' as string]: `${pct}%` }}
        />
        </div>
        <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted sm:w-14">{formatDuration(total)}</span>
        <VolumeControl className="max-md:hidden" buttonClass="size-9" sliderClass="w-16" volume={volume} onVolume={onVolume} />
        <Button variant="outline" size="sm" onClick={onShare} aria-label="Share" className="shrink-0 !px-2.5" icon={<Icon icon={faShareNodes} size={13} className="text-brand" />}>
          <span className="max-lg:hidden">Share</span>
        </Button>
        <Button variant="outline" size="sm" aria-pressed={saved} aria-label={saved ? 'Saved' : 'Save'} onClick={onToggleSave} className="shrink-0 !px-2.5" icon={<Icon icon={saved ? faBookmark : faBookmarkOutline} size={13} className={saved ? 'text-brand' : ''} />}>
          <span className="max-lg:hidden">{saved ? 'Saved' : 'Save'}</span>
        </Button>
      </div>
    </section>
  )
}
