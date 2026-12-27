import LockedReplay from '../components/membership/LockedReplay'
import { faMagnifyingGlass, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ContinueListening from '../components/player/ContinueListening'
import ReplayCard from '../components/player/ReplayCard'
import { usePlayer, useTrackControls } from '../components/player/playerContext'
import ReplayPlayer from '../components/player/ReplayPlayer'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import FilterPills, { type PillOption } from '../components/ui/FilterPills'
import SearchInput from '../components/ui/SearchInput'
import SectionHeader from '../components/ui/SectionHeader'
import SelectBox from '../components/ui/SelectBox'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { useAsyncData } from '../hooks/useAsyncData'
import { useDebounced } from '../hooks/useDebounced'
import { getContinueListening, getReplays, toggleSaved } from '../services/api'
import { useFollowed } from '../services/notices'
import { useReplayProgress, useSavedReplays } from '../services/library'
import type { Replay, ReplayFilter, ReplaySort } from '../types'
import { replayTrack } from '../utils/tracks'
import { shareLink } from '../utils/share'
import { useZone } from '../utils/zone'

const FILTERS: readonly PillOption<ReplayFilter>[] = [
  { value: 'All', label: 'All' },
  { value: 'Talk', label: 'Talk' },
  { value: 'Music', label: 'Music' },
  { value: 'News', label: 'News' },
  { value: 'Community', label: 'Community' },
  { value: 'Saved', label: 'Saved' },
]
const SORTS: readonly PillOption<ReplaySort>[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'listened', label: 'Most listened' },
]

interface Results {
  /** which query these results belong to */
  key: string
  items: Replay[]
  total: number
  hasMore: boolean
  /** how many pages have been loaded */
  pages: number
}

export default function Replays() {
  useZone() // times follow the flag: draw again when it is switched
  const toast = useToast()
  const [savedIds] = useSavedReplays()
  const [progress] = useReplayProgress()

  // ---- search, filter, sort, pagination --------------------------------------
  const [query, setQuery] = useState('')
  const q = useDebounced(query, 250)
  const [category, setCategory] = useState<ReplayFilter>('All')
  const [sort, setSort] = useState<ReplaySort>('newest')
  const [attempt, setAttempt] = useState(0)

  // In the "Saved" view the list follows your saved ids, so un-saving removes the card.
  // Replays are yours: your own recordings and those of the channels you follow.
  const followed = useFollowed()
  const followedKey = followed ? [...followed].sort().join(',') : 'loading'
  const filterKey = `${q}|${category}|${sort}|${category === 'Saved' ? savedIds.join(',') : ''}|${followedKey}|${attempt}`
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const [results, setResults] = useState<Results | null>(null)
  const [failedKey, setFailedKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getReplays({ q, category, sort, page, yours: true })
      .then((res) => {
        if (cancelled) return
        setResults((prev) => ({
          key: filterKey,
          items: prev && prev.key === filterKey && page > 1 ? [...prev.items, ...res.items] : res.items,
          total: res.total,
          hasMore: res.hasMore,
          pages: page,
        }))
      })
      .catch(() => {
        if (!cancelled) setFailedKey(filterKey)
      })
    return () => {
      cancelled = true
    }
  }, [filterKey, q, category, sort, page]) // eslint-disable-line react-hooks/exhaustive-deps -- `followed` is in filterKey

  const current = results && results.key === filterKey ? results : null
  const loadingFirst = current === null && failedKey !== filterKey
  const failedFirst = current === null && failedKey === filterKey
  const loadingMore = current !== null && page > current.pages
  const filtered = q.trim() !== '' || category !== 'All' || sort !== 'newest'

  const clearFilters = () => {
    setQuery('')
    setCategory('All')
    setSort('newest')
  }

  // ---- featured player ---------------------------------------------------------
  const latest = useAsyncData(async () => (await getReplays({ page: 1, yours: true })).items[0] ?? null, followedKey)
  const featured = latest.data ?? null
  const navigate = useNavigate()
  const { track: loaded } = usePlayer()
  const player = useTrackControls(featured ? replayTrack(featured) : null)

  // Choosing a recording opens its play page, which starts it. The player keeps going when you leave that page.
  const startReplay = (r: Replay) => navigate(`/listen/replay/${r.id}`)

  const resumeKey = JSON.stringify(progress)
  const resume = useAsyncData(getContinueListening, resumeKey)

  // ---- actions -------------------------------------------------------------------
  const save = async (r: Replay) => {
    try {
      const now = await toggleSaved(r.id)
      toast.success(now ? { title: 'Saved', message: `“${r.title}” is in your saved replays.` } : { title: 'Removed from saved', message: `“${r.title}” was removed.` })
    } catch (e) {
      toast.error({ title: 'Could not update', message: e instanceof Error ? e.message : 'Please try again.' })
    }
  }

  const share = async () => {
    if (!featured) return
    try {
      const result = await shareLink({ title: featured.title, text: `Listen to ${featured.title} on Biko Radio` })
      if (result === 'copied') toast.success({ title: 'Link copied', message: 'The page link is on your clipboard. Paste it anywhere to share.' })
    } catch {
      toast.error({ title: 'Could not share', message: 'Copy the link from the address bar instead.' })
    }
  }


  const { player: globalPlayer } = usePlayer()
  const isPlaying = (r: Replay) => globalPlayer.playing && loaded?.id === replayTrack(r).id

  return (
    <div className="@container space-y-5">
      <SectionHeader
        level={1}
        title="Replays"
        subtitle="Your own recordings and past broadcasts of the channels you follow."
        action={
          <>
            <SearchInput value={query} onChange={setQuery} placeholder="Search replays…" label="Search replays" className="w-full min-w-0 sm:w-72" />
            <SelectBox label="Sort replays" value={sort} onChange={setSort} options={SORTS} className="w-40" />
          </>
        }
      />

      <FilterPills label="Filter replays by category" options={FILTERS} value={category} onChange={setCategory} />

      <div className="grid items-stretch gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_23.5rem]">
        {featured ? (
          <div className="min-w-0">
          {featured.locked ? <LockedReplay title={featured.title} channelId={featured.channelId} channelName={featured.channelName} image={featured.thumbnail} /> : <ReplayPlayer
            replay={featured}
            isLatest={featured.id === latest.data?.id}
            saved={savedIds.includes(featured.id)}
            playing={player.playing}
            loading={player.loading}
            currentTime={player.currentTime}
            duration={player.duration}
            volume={player.volume}
            analyser={player.analyser}
            onToggle={() => void player.toggle()}
            onSeek={player.seek}
            onVolume={player.setVolume}
            onShare={() => void share()}
            onToggleSave={() => void save(featured)}
          />}
          </div>
        ) : latest.status === 'error' ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load the player" action={<Button onClick={latest.reload}>Try again</Button>} />
          </div>
        ) : latest.status === 'ready' ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState icon={faMagnifyingGlass} title="Nothing to play yet" message="Follow a channel to hear its past broadcasts here. Your own recordings appear here too." />
          </div>
        ) : (
          <Skeleton className="min-h-[420px] rounded-lg" />
        )}
        <ContinueListening items={resume.data} onResume={startReplay} />
      </div>

      <section aria-label="All replays" className="space-y-4">
        <SectionHeader
          title="All replays"
          action={<p className="text-[13px] text-muted" aria-live="polite">{current ? `${current.total} ${current.total === 1 ? 'episode' : 'episodes'}` : '…'}</p>}
        />

        {failedFirst ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load the replays" message="Check your connection and try again." action={<Button onClick={() => setAttempt((a) => a + 1)}>Try again</Button>} />
          </div>
        ) : loadingFirst ? (
          <div className="grid gap-5 grid-cols-1 @min-[480px]:grid-cols-2 @min-[760px]:grid-cols-3 @min-[1000px]:grid-cols-4" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[230px] rounded-lg" />)}
          </div>
        ) : current && current.items.length === 0 ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState
              icon={faMagnifyingGlass}
              title={category === 'Saved' && !q.trim() ? 'No saved replays yet' : filtered ? 'No replays found' : 'No replays yet'}
              message={category === 'Saved' && !q.trim() ? 'Press the bookmark on a replay to keep it here.' : filtered ? 'Try a different search or category.' : 'Follow a channel to see its past broadcasts here. Your own recordings appear here too.'}
              action={filtered ? <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
            />
          </div>
        ) : (
          current && (
            <>
              <div className="grid gap-5 grid-cols-1 @min-[480px]:grid-cols-2 @min-[760px]:grid-cols-3 @min-[1000px]:grid-cols-4">
                {current.items.map((r) => (
                  <ReplayCard key={r.id} replay={r} current={loaded?.id === replayTrack(r).id} saved={savedIds.includes(r.id)} playing={isPlaying(r)} onPlay={() => startReplay(r)} onToggleSave={() => void save(r)} />
                ))}
                {loadingMore && Array.from({ length: 4 }, (_, i) => <Skeleton key={`more-${i}`} className="h-[230px] rounded-lg" />)}
              </div>
              {current.hasMore && (
                <div className="flex justify-center pt-1">
                  <Button variant="outline" disabled={loadingMore} onClick={() => setPageState({ key: filterKey, page: page + 1 })}>
                    {loadingMore ? 'Loading…' : 'Load more replays'}
                  </Button>
                </div>
              )}
            </>
          )
        )}
      </section>
    
    </div>
  )
}
