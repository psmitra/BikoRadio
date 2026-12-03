import { faBookmark as faBookmarkOutline } from '@fortawesome/free-regular-svg-icons'
import { faBookmark, faPause, faPlay, faShareNodes, faSpinner, faVolumeHigh, faVolumeXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import type { Replay } from '../../types'
import { formatDayMonth, formatDuration } from '../../utils/format'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Icon from '../ui/Icon'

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
  muted: boolean
  onToggle: () => void
  onSeek: (seconds: number) => void
  onToggleMute: () => void
  onShare: () => void
  onToggleSave: () => void
}

/** Featured replay: artwork banner with a big play button, and a seek bar underneath. */
export default function ReplayPlayer({ replay, isLatest, saved, playing, loading, currentTime, duration, muted, onToggle, onSeek, onToggleMute, onShare, onToggleSave }: Props) {
  const [imgOk, setImgOk] = useState(true)
  // The demo audio is shorter than the listed episode length, so show the real length once it is known.
  const total = duration > 0 ? duration : replay.duration
  const pct = total > 0 ? Math.min(100, (currentTime / total) * 100) : 0

  return (
    <section aria-label={`Replay player: ${replay.title}`} className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
      <div className="relative isolate flex min-h-64 items-center justify-center bg-linear-to-br from-navy to-brand text-white sm:min-h-[320px]">
        {imgOk && <img src="/images/hero.jpg" alt="" onError={() => setImgOk(false)} className="absolute inset-0 -z-10 size-full object-cover" />}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/30 to-black/40" />

        <div className="absolute left-4 top-4">
          <Badge variant="popular">{isLatest ? 'REPLAY · LATEST' : 'REPLAY'}</Badge>
        </div>

        <button
          type="button"
          onClick={onToggle}
          disabled={loading}
          aria-label={playing ? `Pause ${replay.title}` : `Play ${replay.title}`}
          className="grid size-[76px] place-items-center rounded-full bg-white/95 text-brand shadow-xl transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-80"
        >
          <Icon icon={loading ? faSpinner : playing ? faPause : faPlay} size={26} className={loading ? 'animate-spin' : playing ? '' : 'translate-x-0.5'} />
        </button>

        <div className="absolute inset-x-5 bottom-5">
          <h2 className="text-2xl font-extrabold leading-tight sm:text-4xl">{replay.title}</h2>
          <p className="mt-1 text-sm text-white/90">
            {replay.host} · {formatDayMonth(replay.date)} · {formatDuration(replay.duration)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
        <div className="flex min-w-0 flex-1 basis-72 items-center gap-3">
          <span className="w-12 shrink-0 text-xs font-bold tabular-nums">{formatDuration(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.floor(total))}
            step={1}
            value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(total)))}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Seek"
            aria-valuetext={`${formatDuration(currentTime)} of ${formatDuration(total)}`}
            className="h-1.5 min-w-0 flex-1 cursor-pointer accent-brand"
            style={{ background: `linear-gradient(90deg, var(--color-sky) ${pct}%, var(--color-line-soft) ${pct}%)`, borderRadius: 9999 }}
          />
          <span className="w-14 shrink-0 text-right text-xs tabular-nums text-muted">{formatDuration(total)}</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="icon" size="sm" aria-label={muted ? 'Unmute' : 'Mute'} aria-pressed={muted} onClick={onToggleMute} icon={<Icon icon={muted ? faVolumeXmark : faVolumeHigh} size={15} className={muted ? 'text-live' : 'text-muted'} />} />
          <Button variant="outline" size="sm" onClick={onShare} icon={<Icon icon={faShareNodes} size={13} className="text-brand" />}>Share</Button>
          <Button variant="outline" size="sm" aria-pressed={saved} onClick={onToggleSave} icon={<Icon icon={saved ? faBookmark : faBookmarkOutline} size={13} className={saved ? 'text-brand' : ''} />}>
            {saved ? 'Saved' : 'Save'}
          </Button>
        </div>
      </div>
    </section>
  )
}
