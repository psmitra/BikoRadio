import { faCalendarPlus, faMicrophone, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ScheduleShowModal from '../components/broadcaster/ScheduleShowModal'
import FeaturedLiveShow from '../components/player/FeaturedLiveShow'
import LiveShowCard from '../components/player/LiveShowCard'
import TodaySchedule from '../components/player/TodaySchedule'
import UpcomingShows, { NoUpcoming } from '../components/player/UpcomingShows'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import FilterPills, { type PillOption } from '../components/ui/FilterPills'
import Icon from '../components/ui/Icon'
import SearchInput from '../components/ui/SearchInput'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import type { Tone } from '../components/ui/tone'
import { useAsyncData } from '../hooks/useAsyncData'
import { useCancelShow } from '../hooks/useCancelShow'
import { useReminderToggle } from '../hooks/useReminderAlerts'
import { useDebounced } from '../hooks/useDebounced'
import { usePagedList } from '../hooks/usePagedList'
import { getLivePage } from '../services/api'
import { useFollowed, useUpcoming } from '../services/notices'
import type { ScheduleSlot, Show } from '../types'
import { useZone } from '../utils/zone'
import { dayKey } from '../utils/zone'

const CARD_TONES: readonly Tone[] = ['navy', 'green', 'purple', 'red', 'gold', 'blue']

/** "in 2 h 5 min", "in 12 min", or "any moment now" once the time has come (the show waits for its host). */
function untilText(iso: string, now: number): string {
  const min = Math.ceil((new Date(iso).getTime() - now) / 60_000)
  if (min <= 0) return 'any moment now'
  if (min < 60) return `in ${min} min`
  return `in ${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`
}

export default function LiveShows() {
  useZone() // times follow the flag: draw again when it is switched
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [editing, setEditing] = useState<Show | null>(null)
  const [selectedId] = useState<string | null>(null)
  const navigate = useNavigate()

  // Everything on air except your own broadcast, whoever you follow (what you follow comes first), a page at a time;
  // the backend does the searching and the category.
  const q = useDebounced(query.trim(), 300)
  const live = usePagedList((page) => getLivePage({ page, q, category, scope: 'others' }), `${q}|${category}`)
  // for Today's schedule: your own broadcast and the channels you follow, if on air
  const mineLive = useAsyncData(async () => (await getLivePage({ scope: 'yours', size: 50 })).items)
  const onAir = useAsyncData(async () => (await getLivePage({ size: 1 })).categories)
  // every show still to come (it stays in step by itself: services/notices.ts)
  const upcoming = useUpcoming()
  const toggleReminder = useReminderToggle()
  const cancelShow = useCancelShow()

  // the categories of what is on the page (channels take theirs from the main platform's admin)
  const categories = [...new Set([...(onAir.data ?? []), ...(upcoming ?? []).map((s) => s.category)].filter(Boolean))].sort()
  const categoryOptions: PillOption<string>[] = [{ value: 'All', label: 'All' }, ...categories.map((c) => ({ value: c, label: c }))]

  // Today's schedule is yours: your own shows and those of the channels you follow, on air or announced for today.
  const followed = useFollowed()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000) // "in 12 min" counts down
    return () => clearInterval(t)
  }, [])
  const todayKey = dayKey(now)
  const forMe = (s: Show) => !!s.mine || (!!s.channelId && (followed ? followed.has(s.channelId) : !!s.following))
  const channelOf = (s: Show) => s.channelName || s.host
  const today: ScheduleSlot[] | null =
    mineLive.data && upcoming
      ? [
          ...mineLive.data.filter(forMe).map((s): ScheduleSlot => ({ id: `live-${s.id}`, title: s.mine ? `You are live on ${channelOf(s)}` : `${channelOf(s)} is live`, startsAt: s.startsAt, status: 'live', to: `/listen/live/${s.id}` })),
          ...upcoming
            .filter((s) => forMe(s) && dayKey(s.startsAt) === todayKey)
            .map((s): ScheduleSlot => ({ id: s.id, title: s.mine ? `Going live on ${channelOf(s)} ${untilText(s.startsAt, now)}` : `${channelOf(s)} going live ${untilText(s.startsAt, now)}`, startsAt: s.startsAt, status: 'upcoming', note: s.title, show: s, to: s.channelId ? `/channel/${s.channelId}` : undefined })),
        ]
      : null

  const needle = query.trim().toLowerCase()
  const filtered = needle !== '' || category !== 'All'
  const matches = (s: Show) =>
    (category === 'All' || s.category === category) && (!needle || s.title.toLowerCase().includes(needle) || s.host.toLowerCase().includes(needle))

  const liveShows = live.items
  const upcomingShows = upcoming?.filter(matches) ?? null

  const featured = liveShows?.find((s) => s.id === selectedId) ?? liveShows?.[0] ?? null
  const others = liveShows && featured ? liveShows.filter((s) => s.id !== featured.id) : []

  // Nothing plays on this page: choosing a live show opens its play page (with the call-in and chat).
  const listen = (show: Show) => navigate(`/listen/live/${show.id}`)

  const clearFilters = () => {
    setQuery('')
    setCategory('All')
  }

  const failed = live.failed

  return (
    <div className="space-y-5">
      <SectionHeader
        level={1}
        title="Live shows"
        subtitle="Tune in to what’s on air right now, or plan your listening."
        action={
          <>
            <SearchInput value={query} onChange={setQuery} placeholder="Search shows or hosts…" label="Search live and upcoming shows" className="min-w-0 flex-1 sm:w-72 sm:flex-none" />
            <Button variant="gold" className="shrink-0" onClick={() => setScheduleOpen(true)} icon={<Icon icon={faCalendarPlus} size={14} />}>Schedule<span className="hidden sm:inline"> show</span></Button>
          </>
        }
      />

      <FilterPills label="Filter shows by category" options={categoryOptions} value={category} onChange={setCategory} />

      {failed ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState
            tone="error"
            icon={faTriangleExclamation}
            title="We couldn’t load the shows"
            message="Check your connection and try again."
            action={<Button onClick={live.reload}>Try again</Button>}
          />
        </div>
      ) : (
        <div className="grid items-start gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_23.5rem]">
          <div className="@container min-w-0 space-y-5">
            <section aria-label="Live now" className="space-y-4">
              <SectionHeader
                title="Live now"
                badge={liveShows && liveShows.length > 0 ? <Badge variant="live">{live.total} ON AIR</Badge> : undefined}
              />

              {liveShows === null ? (
                <div className="space-y-5" aria-busy="true">
                  <Skeleton className="h-[300px] w-full rounded-lg" />
                  <div className="grid gap-5 @min-[520px]:grid-cols-3">
                    {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[190px] rounded-lg" />)}
                  </div>
                </div>
              ) : !featured ? (
                <div className="rounded-lg border border-line bg-white">
                  <EmptyState
                    icon={faMicrophone}
                    title={filtered ? 'No live shows match' : 'No one is live right now'}
                    message={filtered ? 'Try a different search or category.' : 'Check the schedule for what’s coming up next.'}
                    action={filtered ? <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <FeaturedLiveShow show={featured} playing={false} loading={false} onToggle={() => listen(featured)} />
                  </div>
                  {others.length > 0 && (
                    <div className="grid gap-5 @min-[520px]:grid-cols-2 @min-[760px]:grid-cols-3">
                      {others.map((s, i) => (
                        <LiveShowCard key={s.id} show={s} tone={CARD_TONES[i % CARD_TONES.length]} playing={false} onListen={() => listen(s)} />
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
                </>
              )}
            </section>

            <UpcomingShows
              shows={upcomingShows}
              onToggleReminder={(s, on) => void toggleReminder(s, on)}
              onCancel={(s) => void cancelShow(s)}
              onEdit={setEditing}
              empty={<NoUpcoming filtered={filtered} onClear={clearFilters} />}
            />
          </div>

          <aside aria-label="Today’s schedule" className="space-y-5">
            <TodaySchedule slots={today} onEdit={setEditing} />
          </aside>
        </div>
      )}

      <ScheduleShowModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      {editing && <ScheduleShowModal key={editing.id} open edit={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
