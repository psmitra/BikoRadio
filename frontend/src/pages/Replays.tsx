import { faMagnifyingGlass, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState } from 'react'
import ContinueListening from '../components/player/ContinueListening'
import ReplayCard from '../components/player/ReplayCard'
import ReplayPlayer from '../components/player/ReplayPlayer'
import Icon from '../components/ui/Icon'
import VolumeControl from '../components/ui/VolumeControl'
import { faPause, faPlay, faSpinner } from '@fortawesome/free-solid-svg-icons'
import { formatDuration } from '../utils/format'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import FilterPills, { type PillOption } from '../components/ui/FilterPills'
import SearchInput from '../components/ui/SearchInput'
import SectionHeader from '../components/ui/SectionHeader'
import SelectBox from '../components/ui/SelectBox'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { SAMPLE_REPLAY_URL } from '../data/audio'
import { useAsyncData } from '../hooks/useAsyncData'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { useDebounced } from '../hooks/useDebounced'
import { getContinueListening, getReplays, saveReplayProgress, toggleSaved } from '../services/api'
import { useReplayProgress, useSavedReplays } from '../services/store'
import type { Replay, ReplayFilter, ReplaySort } from '../types'
import { shareLink } from '../utils/share'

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
  const filterKey = `${q}|${category}|${sort}|${category === 'Saved' ? savedIds.join(',') : ''}|${attempt}`
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const [results, setResults] = useState<Results | null>(null)
  const [failedKey, setFailedKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getReplays({ q, category, sort, page })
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
  }, [filterKey, q, category, sort, page])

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
  const latest = useAsyncData(async () => (await getReplays({ page: 1 })).items[0] ?? null)
  const [picked, setPicked] = useState<Replay | null>(null)
  const featured = picked ?? latest.data ?? null
  const player = useAudioPlayer(featured ? `${SAMPLE_REPLAY_URL}#${featured.id}` : '', { live: false })

  // Choosing another replay swaps it in, jumps to where you left off, and plays.
  const resumeFraction = useRef<number | null>(null) // set when a replay was just chosen
  const { play, seekFraction } = player
  const featuredId = featured?.id
  useEffect(() => {
    if (resumeFraction.current === null) return
    const fraction = resumeFraction.current
    resumeFraction.current = null
    if (fraction > 0) seekFraction(fraction)
    void play()
  }, [featuredId, play, seekFraction])

  const startReplay = (r: Replay) => {
    if (featured?.id === r.id) {
      void player.toggle()
      return
    }
    resumeFraction.current = r.progress / 100
    setPicked(r)
  }

  useEffect(() => {
    if (player.error) toast.error({ title: 'Could not play the replay', message: player.error })
  }, [player.error, toast])

  // Remember how far you got so it shows under "Continue listening".
  const percent = player.duration > 0 ? Math.round((player.currentTime / player.duration) * 100) : 0
  useEffect(() => {
    if (featuredId && percent > 0) saveReplayProgress(featuredId, percent)
  }, [featuredId, percent])

  const resumeKey = JSON.stringify(progress)
  const resume = useAsyncData(getContinueListening, resumeKey)

  // ---- actions -------------------------------------------------------------------
  const save = async (r: Replay) => {
    const now = await toggleSaved(r.id)
    toast.success(now ? { title: 'Saved', message: `“${r.title}” is in your saved replays.` } : { title: 'Removed from saved', message: `“${r.title}” was removed.` })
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


  // Show a sticky mini bar once the big player has scrolled out of view.
  const playerBox = useRef<HTMLDivElement>(null)
  const [playerVisible, setPlayerVisible] = useState(true)
  useEffect(() => {
    const el = playerBox.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setPlayerVisible(e.intersectionRatio >= 0.6), { threshold: [0, 0.6, 1] })
    io.observe(el)
    return () => io.disconnect()
  }, [featured !== null])
  const total = player.duration > 0 ? player.duration : featured?.duration ?? 0

  const isPlaying = (r: Replay) => player.playing && featured?.id === r.id

  return (
    <div className="@container space-y-5">
      <SectionHeader
        level={1}
        title="Replays"
        subtitle="Missed a show? Catch up on past broadcasts any time."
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
          <div ref={playerBox} className="min-w-0">
          <ReplayPlayer
            replay={featured}
            isLatest={featured.id === latest.data?.id}
            saved={savedIds.includes(featured.id)}
            playing={player.playing}
            loading={player.loading}
            currentTime={player.currentTime}
            duration={player.duration}
            volume={player.volume}
            onToggle={() => void player.toggle()}
            onSeek={player.seek}
            onVolume={player.setVolume}
            onShare={() => void share()}
            onToggleSave={() => void save(featured)}
          />
          </div>
        ) : latest.status === 'error' ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load the player" action={<Button onClick={latest.reload}>Try again</Button>} />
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
              title={category === 'Saved' && !q.trim() ? 'No saved replays yet' : 'No replays found'}
              message={category === 'Saved' && !q.trim() ? 'Press the bookmark on a replay to keep it here.' : 'Try a different search or category.'}
              action={filtered ? <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
            />
          </div>
        ) : (
          current && (
            <>
              <div className="grid gap-5 grid-cols-1 @min-[480px]:grid-cols-2 @min-[760px]:grid-cols-3 @min-[1000px]:grid-cols-4">
                {current.items.map((r) => (
                  <ReplayCard key={r.id} replay={r} saved={savedIds.includes(r.id)} playing={isPlaying(r)} onPlay={() => startReplay(r)} onToggleSave={() => void save(r)} />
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
    
      {featured && !playerVisible && (
        <div className="sticky bottom-16 z-40 mt-auto lg:bottom-3">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2 shadow-lg">
            <button
              type="button"
              onClick={() => void player.toggle()}
              aria-label={player.playing ? 'Pause' : 'Play'}
              className="btn-blue grid size-10 shrink-0 place-items-center rounded-full"
            >
              <Icon icon={player.loading ? faSpinner : player.playing ? faPause : faPlay} size={14} className={player.loading ? 'animate-spin' : ''} />
            </button>
            <div className="min-w-0 flex-1 basis-0">
              <p className="truncate text-sm font-extrabold">{featured.title}</p>
              <div className="flex items-center gap-2">
                <span className="w-10 shrink-0 text-[11px] font-bold tabular-nums">{formatDuration(player.currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, Math.floor(total))}
                  step={1}
                  value={Math.min(Math.floor(player.currentTime), Math.max(1, Math.floor(total)))}
                  onChange={(e) => player.seek(Number(e.target.value))}
                  aria-label="Seek"
                  className="biko-range min-w-0 flex-1"
                  style={{ ['--pct' as string]: `${total > 0 ? Math.min(100, (player.currentTime / total) * 100) : 0}%` }}
                />
                <span className="w-12 shrink-0 text-right text-[11px] tabular-nums text-muted">{formatDuration(total)}</span>
              </div>
            </div>
            <VolumeControl className="hidden sm:flex" volume={player.volume} onVolume={player.setVolume} />
          </div>
        </div>
      )}
    </div>
  )
}
