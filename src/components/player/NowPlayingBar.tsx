import { faPause, faPlay, faSpinner, faXmark } from '@fortawesome/free-solid-svg-icons'
import { Link, useLocation } from 'react-router-dom'
import { formatDuration } from '../../utils/format'
import AudioWaves from '../ui/AudioWaves'
import Badge from '../ui/Badge'
import CoverPhoto from '../ui/CoverPhoto'
import Icon from '../ui/Icon'
import VolumeControl from '../ui/VolumeControl'
import { usePlayer } from './playerContext'

/** The player bar at the bottom of every page. Stays while you browse; click the title to go back to its play page. */
export default function NowPlayingBar() {
  const { track, player, stop } = usePlayer()
  const { pathname } = useLocation()
  if (!track || pathname === track.to) return null

  const replay = track.kind === 'replay'
  // time is shown on the episode's own length (the demo clip is shorter)
  const total = track.duration ?? player.duration
  const scale = player.duration > 0 && total > 0 ? total / player.duration : 1
  const shown = player.currentTime * scale
  const pct = total > 0 ? Math.min(100, (shown / total) * 100) : 0

  return (
    <div role="region" aria-label="Now playing" className="fixed inset-x-0 bottom-16 z-40 px-2 lg:bottom-0 lg:left-56 lg:px-4 lg:pb-3">
      <div className="mx-auto flex max-w-6xl items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 shadow-xl">
        <Link to={track.to} aria-label={`Open ${track.title}`} className="relative isolate size-12 shrink-0 overflow-hidden rounded-lg bg-navy">
          <CoverPhoto tone={replay ? 'navy' : 'red'} seed={track.title} image={track.image} zoom={false} />
        </Link>

        <button
          type="button"
          onClick={() => void player.toggle()}
          disabled={player.loading}
          aria-label={player.playing ? 'Pause' : 'Play'}
          className="btn-blue grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-80"
        >
          <Icon icon={player.loading ? faSpinner : player.playing ? faPause : faPlay} size={15} className={player.loading ? 'animate-spin' : player.playing ? '' : 'translate-x-px'} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {!replay && <Badge variant="live">LIVE</Badge>}
            <Link to={track.to} className="truncate text-sm font-extrabold hover:text-brand hover:underline">{track.title}</Link>
          </div>
          {replay ? (
            <div className="flex items-center gap-2">
              <span className="w-10 shrink-0 text-[11px] font-bold tabular-nums">{formatDuration(shown)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.floor(total))}
                step={1}
                value={Math.min(Math.floor(shown), Math.max(1, Math.floor(total)))}
                onChange={(e) => player.seek(Number(e.target.value) / scale)}
                aria-label="Seek"
                className="biko-range min-w-0 flex-1"
                style={{ ['--pct' as string]: `${pct}%` }}
              />
              <span className="w-12 shrink-0 text-right text-[11px] tabular-nums text-muted">{total > 0 ? formatDuration(total) : '--:--'}</span>
            </div>
          ) : (
            <p className="truncate text-xs text-muted">{track.subtitle}</p>
          )}
        </div>

        <AudioWaves playing={player.playing} analyser={player.analyser} volume={player.volume} tone="brand" className="hidden h-8 w-24 shrink-0 md:block" />
        <VolumeControl className="hidden sm:flex" volume={player.volume} onVolume={player.setVolume} />
        <button type="button" onClick={stop} aria-label="Close player" title="Close player" className="grid size-9 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink">
          <Icon icon={faXmark} size={16} />
        </button>
      </div>
    </div>
  )
}
