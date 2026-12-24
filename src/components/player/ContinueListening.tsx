import { faClockRotateLeft, faPlay } from '@fortawesome/free-solid-svg-icons'
import type { Replay } from '../../types'
import { formatTimeLeft } from '../../utils/format'
import { episodeLabel, replayTone, seriesName } from '../../utils/replays'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import ProgressBar from '../ui/ProgressBar'
import Skeleton from '../ui/Skeleton'
import CoverPhoto from '../ui/CoverPhoto'
import { thumbGradient } from '../ui/tone'

interface Props {
  /** null while loading */
  items: Replay[] | null
  onResume: (replay: Replay) => void
}

/** Partly played replays with a progress bar; pressing one resumes where you left off. */
export default function ContinueListening({ items, onResume }: Props) {
  return (
    <Card aria-labelledby="continue-title" className="h-full">
      <h2 id="continue-title" className="flex items-center gap-2.5 text-xl font-bold">
        <Icon icon={faClockRotateLeft} className="text-brand" size={18} />
        Continue listening
      </h2>
      {items === null ? (
        <div className="mt-4 space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[52px] w-full" />)}
        </div>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-md bg-surface px-3 py-6 text-center text-sm text-muted">Nothing in progress. Start a replay and it will appear here.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line-soft border-t border-line-soft">
          {items.map((r) => {
            const left = r.duration * (1 - r.progress / 100)
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onResume(r)}
                  className="flex w-full items-center gap-3 rounded py-3 text-left transition hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
                  aria-label={`Resume ${r.title}, ${formatTimeLeft(left)}`}
                >
                  <span aria-hidden="true" className={`relative isolate grid size-[52px] shrink-0 place-items-center overflow-hidden rounded-lg text-white ${thumbGradient[replayTone(r)]}`}>
                    <CoverPhoto tone={replayTone(r)} seed={r.title} image={r.thumbnail} zoom={false} />
                    <Icon icon={faPlay} size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">{seriesName(r)}</span>
                    <span className="block text-xs text-muted">{episodeLabel(r) ?? r.host} · {formatTimeLeft(left)}</span>
                    <ProgressBar value={r.progress} size="sm" label={`${r.progress}% played`} className="mt-2" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
