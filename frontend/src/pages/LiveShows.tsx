import { faCalendarPlus, faMicrophone, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState } from 'react'
import ScheduleShowModal from '../components/broadcaster/ScheduleShowModal'
import MembershipPromo from '../components/membership/MembershipPromo'
import FeaturedLiveShow from '../components/player/FeaturedLiveShow'
import LiveShowCard from '../components/player/LiveShowCard'
import RemindersCard from '../components/player/RemindersCard'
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
import { useToast } from '../components/ui/useToast'
import { SHOW_CATEGORIES } from '../data/shows'
import { useAsyncData } from '../hooks/useAsyncData'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { REMIND_BEFORE_MIN, enableNotifications } from '../hooks/useReminderAlerts'
import { getLiveShows, getReminders, getSchedule, getUpcomingShows, setReminder } from '../services/api'
import { useReminders, useSchedule } from '../services/store'
import type { Show, ShowCategory } from '../types'

type CategoryFilter = 'All' | ShowCategory

const CATEGORY_OPTIONS: readonly PillOption<CategoryFilter>[] = [
  { value: 'All', label: 'All' },
  ...SHOW_CATEGORIES.map((c) => ({ value: c, label: c })),
]
const CARD_TONES: readonly Tone[] = ['navy', 'green', 'purple', 'red', 'gold', 'blue']

export default function LiveShows() {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const startWhenReady = useRef(false)

  const [mySchedule] = useSchedule()
  const [reminderIds] = useReminders()

  // Shows you schedule yourself (or reminders you change) refresh the lists in the background.
  const live = useAsyncData(getLiveShows)
  const upcoming = useAsyncData(getUpcomingShows, mySchedule.length)
  const today = useAsyncData(getSchedule, mySchedule.length)
  const reminders = useAsyncData(getReminders, `${reminderIds.join(',')}|${mySchedule.length}`)

  const needle = query.trim().toLowerCase()
  const filtered = needle !== '' || category !== 'All'
  const matches = (s: Show) =>
    (category === 'All' || s.category === category) && (!needle || s.title.toLowerCase().includes(needle) || s.host.toLowerCase().includes(needle))

  const liveShows = live.data?.filter(matches) ?? null
  const upcomingShows = upcoming.data?.filter(matches) ?? null

  const featured = liveShows?.find((s) => s.id === selectedId) ?? liveShows?.[0] ?? null
  const others = liveShows && featured ? liveShows.filter((s) => s.id !== featured.id) : []

  const player = useAudioPlayer(featured?.streamUrl ?? '')

  // Choosing a card swaps it into the banner, then starts it once the new source is in place.
  const { play } = player
  const featuredId = featured?.id
  useEffect(() => {
    if (!startWhenReady.current) return
    startWhenReady.current = false
    void play()
  }, [featuredId, play])

  useEffect(() => {
    if (player.error) toast.error({ title: 'Could not play the stream', message: player.error })
  }, [player.error, toast])

  const listen = (show: Show) => {
    if (featured?.id === show.id) {
      void player.toggle()
      return
    }
    startWhenReady.current = true
    setSelectedId(show.id)
  }

  const toggleReminder = async (show: Show, on: boolean) => {
    try {
      await setReminder(show.id, on)
      if (on) {
        const allowed = await enableNotifications()
        toast.success({
          title: 'Reminder set',
          message: allowed
            ? `We’ll notify you ${REMIND_BEFORE_MIN} minutes before “${show.title}” starts.`
            : `We’ll alert you ${REMIND_BEFORE_MIN} minutes before “${show.title}” starts while Biko Radio is open. Allow browser notifications to get alerts too.`,
        })
      }
      else toast.success({ title: 'Reminder removed', message: `You won’t be reminded about “${show.title}”.` })
    } catch {
      toast.error({ title: 'Could not update the reminder', message: 'Something went wrong. Please try again.' })
    }
  }

  const clearFilters = () => {
    setQuery('')
    setCategory('All')
  }

  const failed = live.status === 'error' && live.data === null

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

      <FilterPills label="Filter shows by category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />

      {failed ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState
            tone="error"
            icon={faTriangleExclamation}
            title="We couldn’t load the shows"
            message="Check your connection and try again."
            action={<Button onClick={() => { live.reload(); upcoming.reload(); today.reload(); reminders.reload() }}>Try again</Button>}
          />
        </div>
      ) : (
        <div className="grid items-start gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_23.5rem]">
          <div className="@container min-w-0 space-y-5">
            <section aria-label="Live now" className="space-y-4">
              <SectionHeader
                title="Live now"
                badge={liveShows && liveShows.length > 0 ? <Badge variant="live">{liveShows.length} ON AIR</Badge> : undefined}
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
                  <FeaturedLiveShow show={featured} playing={player.playing} loading={player.loading} onToggle={() => void player.toggle()} volume={player.volume} onVolume={player.setVolume} />
                  {others.length > 0 && (
                    <div className="grid gap-5 @min-[520px]:grid-cols-2 @min-[760px]:grid-cols-3">
                      {others.map((s, i) => (
                        <LiveShowCard key={s.id} show={s} tone={CARD_TONES[i % CARD_TONES.length]} playing={false} onListen={() => listen(s)} />
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>

            <UpcomingShows
              shows={upcomingShows}
              reminderIds={reminderIds}
              onToggleReminder={(s, on) => void toggleReminder(s, on)}
              empty={<NoUpcoming filtered={filtered} onClear={clearFilters} />}
            />
          </div>

          <aside aria-label="Schedule and reminders" className="space-y-5">
            <TodaySchedule slots={today.data} />
            <RemindersCard reminders={reminders.data} onRemove={(s) => void toggleReminder(s, false)} />
            <MembershipPromo title="Never miss a show" text="Members get show reminders, member chat and saved replays." />
          </aside>
        </div>
      )}

      <ScheduleShowModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
    </div>
  )
}
