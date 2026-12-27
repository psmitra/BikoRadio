import { faBookmark, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AudioCard from '../components/player/AudioCard'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import FilterPills, { type PillOption } from '../components/ui/FilterPills'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import type { Tone } from '../components/ui/tone'
import { usePagedList } from '../hooks/usePagedList'
import { getSaved, type SavedKind } from '../services/api'
import { useSavedReplays } from '../services/library'
import { formatCompact, formatDayMonth, formatDuration, formatNumber } from '../utils/format'
import { membersOf, replayTone } from '../utils/replays'
import { useZone } from '../utils/zone'

const KINDS: readonly PillOption<SavedKind>[] = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live now' },
  { value: 'recorded', label: 'Recorded' },
]
const LIVE_TONES: readonly Tone[] = ['navy', 'green', 'purple', 'red', 'gold', 'blue']
const GRID = 'grid gap-5 grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 min-[1280px]:grid-cols-4'

/**
 * Watch later: everything you saved with the bookmark, shows that are on air now and recordings. A show you saved
 * while it was live is found under Recorded once it has ended. Kept on your account, so it is the same on every device.
 */
export default function WatchLater() {
  useZone() // times follow the flag: draw again when it is switched
  const [kind, setKind] = useState<SavedKind>('all')
  const [savedIds] = useSavedReplays()
  // saving or removing anywhere shows here at once
  const list = usePagedList((page) => getSaved(kind, page), `${kind}|${savedIds.join(',')}`)
  const items = list.items

  return (
    <div className="space-y-5">
      <SectionHeader level={1} title="Watch later" subtitle="What you saved with the bookmark: live shows and recordings." />
      <FilterPills label="Show saved live shows or recordings" options={KINDS} value={kind} onChange={setKind} />

      {list.failed ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load what you saved" message="Check your connection and try again." action={<Button onClick={list.reload}>Try again</Button>} />
        </div>
      ) : items === null ? (
        <div className={GRID} aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[230px] rounded-lg" />)}</div>
      ) : items.length === 0 && !list.loading ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState
            icon={faBookmark}
            title={kind === 'live' ? 'Nothing you saved is live right now' : kind === 'recorded' ? 'No saved recordings yet' : 'Nothing saved yet'}
            message="Press the bookmark on a live show or a recording to keep it here."
            action={<Link to="/"><Button variant="gold">Find something to listen to</Button></Link>}
          />
        </div>
      ) : (
        <div className={`${GRID} ${list.loading ? 'opacity-60' : ''}`} aria-busy={list.loading}>
          {items.map((x, i) =>
            x.kind === 'live' ? (
              <AudioCard key={x.id} saveId={x.id} to={`/listen/live/${x.id}`} live members={membersOf(x)} tone={LIVE_TONES[i % LIVE_TONES.length]} title={x.title} host={x.channelName || x.host} channelId={x.channelId} image={x.thumbnail} count={`${formatNumber(x.listeners)} listening`} meta={<span className="font-bold text-live">On air</span>} />
            ) : (
              <AudioCard key={x.id} saveId={x.id} to={`/listen/replay/${x.id}`} members={membersOf(x)} tone={replayTone(x)} title={x.title} host={x.channelName || x.host} channelId={x.channelId} image={x.thumbnail} duration={formatDuration(x.duration)} count={formatCompact(x.listens)} meta={<time dateTime={x.date}>{formatDayMonth(x.date)}</time>} />
            ),
          )}
        </div>
      )}

      {(list.hasMore || list.failedMore) && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={list.failedMore ? list.reload : list.loadMore} disabled={list.loadingMore}>
            {list.loadingMore ? 'Loading…' : list.failedMore ? 'Could not load more. Try again' : `Show more (${items?.length ?? 0} of ${list.total})`}
          </Button>
        </div>
      )}
    </div>
  )
}
