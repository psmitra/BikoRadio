import { faMagnifyingGlass, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { faPlus, faTowerBroadcast } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import CreateChannelForm from '../components/channel/CreateChannelForm'
import AudioCard from '../components/player/AudioCard'
import Button from '../components/ui/Button'
import Icon from '../components/ui/Icon'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import FilterPills, { type PillOption } from '../components/ui/FilterPills'
import SearchInput from '../components/ui/SearchInput'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import Badge from '../components/ui/Badge'
import type { Tone } from '../components/ui/tone'
import { useDebounced } from '../hooks/useDebounced'
import { usePagedList } from '../hooks/usePagedList'
import { getLivePage, getReplays } from '../services/api'
import { useChannels } from '../services/store'
import { formatCompact, formatDayMonth, formatDuration, formatNumber } from '../utils/format'
import { membersOf, replayTone } from '../utils/replays'
import { useZone } from '../utils/zone'

type Kind = 'all' | 'live' | 'recorded'
const KINDS: readonly PillOption<Kind>[] = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live now' },
  { value: 'recorded', label: 'Recorded' },
]
const LIVE_TONES: readonly Tone[] = ['navy', 'green', 'purple', 'red', 'gold', 'blue']
const GRID = 'grid gap-5 grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 min-[1280px]:grid-cols-4'

/** Discover: every audio on Biko Radio. Live ones first, then recordings. Click one to open it. */
export default function Discover() {
  useZone() // times follow the flag: draw again when it is switched
  const [params] = useSearchParams()
  const [query, setQuery] = useState(() => params.get('q') ?? '') // the phone search bar opens this page with ?q=
  const [kind, setKind] = useState<Kind>('all')
  const navigate = useNavigate()
  const [channels] = useChannels()
  const [createOpen, setCreateOpen] = useState(false)
  const onAir = channels.find((c) => c.live)
  // the list refreshes when you go live or end a broadcast
  // Everything on Biko Radio, whoever you follow: what you follow comes first. Both lists come from the backend a
  // page at a time, and it does the searching, so the page stays light however much there is.
  const q = useDebounced(query.trim(), 300)
  const onAirKey = channels.filter((c) => c.live).map((c) => `${c.broadcastId ?? c.id}:${c.thumbnail ?? ''}`).join('|')
  const live = usePagedList((page) => getLivePage({ page, q }), `${q}|${onAirKey}`)
  const recorded = usePagedList((page) => getReplays({ page, q, followedFirst: true }), q)
  const liveShows = live.items
  const replays = recorded.items

  const showLive = kind !== 'recorded'
  const showRecorded = kind !== 'live'
  const failed = live.failed && recorded.failed
  const nothing = liveShows?.length === 0 && replays?.length === 0

  return (
    <div className="space-y-6">
      <SectionHeader
        level={1}
        title="Discover"
        subtitle="Listen live, or catch up on recorded shows. Pick any audio to open it."
        action={
          <>
            <SearchInput value={query} onChange={setQuery} placeholder="Search audio or hosts…" label="Search audio" className="w-full min-w-0 sm:w-64" />
            <Button variant="gold" className="flex-1 sm:flex-none" onClick={() => setCreateOpen(true)} icon={<Icon icon={faPlus} size={14} />}><span>Create<span className="hidden sm:inline"> channel</span></span></Button>
            {channels.length > 0 && (
              <Button className="flex-1 sm:flex-none" onClick={() => navigate('/studio')} icon={<Icon icon={faTowerBroadcast} size={14} />}>{onAir ? 'Open studio' : 'Go live'}</Button>
            )}
          </>
        }
      />
      <FilterPills label="Show live or recorded audio" options={KINDS} value={kind} onChange={setKind} />

      {failed ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load the audio" message="Check your connection and try again." action={<Button onClick={() => { live.reload(); recorded.reload() }}>Try again</Button>} />
        </div>
      ) : nothing ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faMagnifyingGlass} title="No audio found" message="Try a different search." action={<Button variant="outline" size="sm" onClick={() => { setQuery(''); setKind('all') }}>Clear search</Button>} />
        </div>
      ) : (
        <>
          {showLive && (
            <section aria-label="Live now" className="space-y-4">
              <SectionHeader title="Live now" badge={liveShows && liveShows.length > 0 ? <Badge variant="live">{live.total} ON AIR</Badge> : undefined} />
              {liveShows === null ? (
                <div className={GRID} aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[230px] rounded-lg" />)}</div>
              ) : liveShows.length === 0 ? (
                <p className="rounded-lg border border-line bg-white p-5 text-sm text-muted">Nothing is live right now.</p>
              ) : (
                <div className={GRID}>
                  {liveShows.map((s, i) => (
                    <AudioCard key={s.id} saveId={s.mine ? undefined : s.id} to={`/listen/live/${s.id}`} live members={membersOf(s)} tone={LIVE_TONES[i % LIVE_TONES.length]} title={s.title} host={s.channelName || s.host} channelId={s.channelId} image={s.thumbnail} count={s.mine ? 'Your live show' : `${formatNumber(s.listeners)} listening`} meta={s.mine ? <span className="font-bold text-brand">Open</span> : <span className="font-bold text-live">Join the call-in</span>} />
                  ))}
                </div>
              )}
              {(live.hasMore || live.failedMore) && (
                <div className="text-center">
                  <Button variant="outline" size="sm" onClick={live.failedMore ? live.reload : live.loadMore} disabled={live.loadingMore}>
                    {live.loadingMore ? 'Loading…' : live.failedMore ? 'Could not load more. Try again' : `Show more live shows (${live.items?.length ?? 0} of ${live.total})`}
                  </Button>
                </div>
              )}
            </section>
          )}

          {showRecorded && (
            <section aria-label="Recorded" className="space-y-4">
              <SectionHeader title="Recorded" action={<Link to="/replays" className="text-sm font-bold text-brand hover:underline">See all replays</Link>} />
              {replays === null ? (
                <div className={GRID} aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[230px] rounded-lg" />)}</div>
              ) : replays.length === 0 ? (
                <p className="rounded-lg border border-line bg-white p-5 text-sm text-muted">No recordings match.</p>
              ) : (
                <div className={GRID}>
                  {replays.map((r) => (
                    <AudioCard key={r.id} saveId={r.id} to={`/listen/replay/${r.id}`} members={membersOf(r)} tone={replayTone(r)} title={r.title} host={r.channelName || r.host} channelId={r.channelId} image={r.thumbnail} duration={formatDuration(r.duration)} count={formatCompact(r.listens)} meta={<time dateTime={r.date}>{formatDayMonth(r.date)}</time>} />
                  ))}
                </div>
              )}
              {(recorded.hasMore || recorded.failedMore) && (
                <div className="text-center">
                  <Button variant="outline" size="sm" onClick={recorded.failedMore ? recorded.reload : recorded.loadMore} disabled={recorded.loadingMore}>
                    {recorded.loadingMore ? 'Loading…' : recorded.failedMore ? 'Could not load more. Try again' : `Show more recordings (${recorded.items?.length ?? 0} of ${recorded.total})`}
                  </Button>
                </div>
              )}
            </section>
          )}
        </>
      )}

      <Modal title="Create a new channel" open={createOpen} onClose={() => setCreateOpen(false)}>
        <CreateChannelForm embedded onDone={() => { setCreateOpen(false); navigate('/channels') }} />
      </Modal>
    </div>
  )
}
