import { faMagnifyingGlass, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AudioCard from '../components/player/AudioCard'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import FilterPills, { type PillOption } from '../components/ui/FilterPills'
import SearchInput from '../components/ui/SearchInput'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import Badge from '../components/ui/Badge'
import type { Tone } from '../components/ui/tone'
import { useAsyncData } from '../hooks/useAsyncData'
import { getLiveShows, getReplays } from '../services/api'
import { formatCompact, formatDayMonth, formatDuration, formatNumber } from '../utils/format'
import { replayTone } from '../utils/replays'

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
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<Kind>('all')
  const live = useAsyncData(getLiveShows)
  const recorded = useAsyncData(async () => (await getReplays({ page: 1 })).items)

  const needle = query.trim().toLowerCase()
  const match = (t: string, h: string) => !needle || t.toLowerCase().includes(needle) || h.toLowerCase().includes(needle)
  const liveShows = live.data?.filter((s) => match(s.title, s.host)) ?? null
  const replays = recorded.data?.filter((r) => match(r.title, r.host)) ?? null

  const showLive = kind !== 'recorded'
  const showRecorded = kind !== 'live'
  const failed = live.status === 'error' && recorded.status === 'error'
  const nothing = liveShows?.length === 0 && replays?.length === 0

  return (
    <div className="space-y-6">
      <SectionHeader
        level={1}
        title="Discover"
        subtitle="Listen live, or catch up on recorded shows. Pick any audio to open it."
        action={<SearchInput value={query} onChange={setQuery} placeholder="Search audio or hosts…" label="Search audio" className="w-full min-w-0 sm:w-72" />}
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
              <SectionHeader title="Live now" badge={liveShows && liveShows.length > 0 ? <Badge variant="live">{liveShows.length} ON AIR</Badge> : undefined} />
              {liveShows === null ? (
                <div className={GRID} aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[230px] rounded-lg" />)}</div>
              ) : liveShows.length === 0 ? (
                <p className="rounded-lg border border-line bg-white p-5 text-sm text-muted">Nothing is live right now.</p>
              ) : (
                <div className={GRID}>
                  {liveShows.map((s, i) => (
                    <AudioCard key={s.id} to={`/listen/live/${s.id}`} live tone={LIVE_TONES[i % LIVE_TONES.length]} title={s.title} host={s.tagline ?? s.host} count={`${formatNumber(s.listeners)} listening`} meta={<span className="font-bold text-live">Join the call-in</span>} />
                  ))}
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
                    <AudioCard key={r.id} to={`/listen/replay/${r.id}`} tone={replayTone(r)} title={r.title} host={r.host} duration={formatDuration(r.duration)} count={formatCompact(r.listens)} meta={<time dateTime={r.date}>{formatDayMonth(r.date)}</time>} />
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}
