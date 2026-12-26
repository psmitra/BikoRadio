import { Link } from 'react-router-dom'
import { ChannelLink } from '../ui/ChannelLink'
import { faBookmark as faBookmarkOutline } from '@fortawesome/free-regular-svg-icons'
import { faBookmark, faCrown, faHeadphones, faLock, faPause, faPlay } from '@fortawesome/free-solid-svg-icons'
import type { Replay } from '../../types'
import { formatCompact, formatDayMonth, formatDuration } from '../../utils/format'
import { replayTone } from '../../utils/replays'
import AudioWaves from '../ui/AudioWaves'
import Badge from '../ui/Badge'
import GradientThumb from '../ui/GradientThumb'
import Icon from '../ui/Icon'

interface Props {
  replay: Replay
  saved: boolean
  /** this replay is the one in the player (playing or paused) */
  current?: boolean
  /** this replay is in the player and playing */
  playing: boolean
  onPlay: () => void
  onToggleSave: () => void
}

export default function ReplayCard({ replay, saved, current = false, playing, onPlay, onToggleSave }: Props) {
  return (
    <article className={`relative overflow-hidden rounded-lg border bg-white shadow-sm transition hover:shadow-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${current ? "border-brand ring-2 ring-brand/40" : "border-line"}`}>
      <GradientThumb tone={replayTone(replay)} seed={replay.title} image={replay.thumbnail} topLeft={current ? <Badge variant="popular">{playing ? "NOW PLAYING" : "PAUSED"}</Badge> : replay.membersOnly ? <Badge variant="category" className="bg-white/95! text-ink!"><Icon icon={faCrown} size={9} />MEMBERS</Badge> : undefined} className="h-[130px]" duration={formatDuration(replay.duration)}>
        <button
          type="button"
          onClick={onPlay}
          aria-label={replay.locked ? `Members only: ${replay.title}` : `${playing ? 'Pause' : 'Play'} ${replay.title}`}
          className="grid size-12 place-items-center rounded-full bg-white/95 text-brand shadow-md transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Icon icon={replay.locked ? faLock : playing ? faPause : faPlay} size={16} className={playing || replay.locked ? '' : 'translate-x-px'} />
        </button>
        {playing && <AudioWaves playing className="absolute bottom-2 left-3 h-6 w-16" />}
      </GradientThumb>
      <div className="p-4">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 truncate text-[15px] font-bold" title={replay.title}>
            {/* the link covers the whole card */}
            <Link to={`/listen/replay/${replay.id}`} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand">{replay.title}</Link>
          </h3>
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={`${saved ? 'Remove from saved' : 'Save'}: ${replay.title}`}
            className={`relative z-10 -mr-1 -mt-0.5 grid size-7 shrink-0 place-items-center rounded transition hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${saved ? 'text-brand' : 'text-faint hover:text-ink'}`}
          >
            <Icon icon={saved ? faBookmark : faBookmarkOutline} size={15} />
          </button>
        </div>
        <p className="truncate text-[13px] text-muted"><ChannelLink id={replay.channelId}>{replay.channelName || replay.host}</ChannelLink></p>
        <p className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
          <time dateTime={replay.date}>{formatDayMonth(replay.date)}</time>
          <span className="inline-flex items-center gap-1.5">
            <Icon icon={faHeadphones} size={11} />
            <span className="sr-only">Listens: </span>
            {formatCompact(replay.listens)}
          </span>
        </p>
      </div>
    </article>
  )
}
