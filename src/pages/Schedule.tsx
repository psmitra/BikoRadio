import { faArrowLeft, faBell, faCalendarDays, faCheck, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { Link } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { useAsyncData } from '../hooks/useAsyncData'
import { REMIND_BEFORE_MIN, enableNotifications } from '../hooks/useReminderAlerts'
import { getUpcomingShows, setReminder } from '../services/api'
import { useReminders, useSchedule } from '../services/store'
import type { Show } from '../types'
import { dayNumber, formatDayMonth, formatTime, monthShort } from '../utils/format'

/** The full upcoming schedule, grouped by day. Opened from "View full schedule" on Live shows. */
export default function Schedule() {
  const toast = useToast()
  const [reminderIds] = useReminders()
  const [mine] = useSchedule()
  const upcoming = useAsyncData(getUpcomingShows, mine.length)

  const toggle = async (show: Show, on: boolean) => {
    try {
      await setReminder(show.id, on)
      if (on) {
        const allowed = await enableNotifications()
        toast.success({ title: 'Reminder set', message: allowed ? `We’ll notify you ${REMIND_BEFORE_MIN} minutes before “${show.title}” starts.` : `We’ll alert you ${REMIND_BEFORE_MIN} minutes before “${show.title}” starts while Biko Radio is open.` })
      } else toast.success({ title: 'Reminder removed', message: `You won’t be reminded about “${show.title}”.` })
    } catch {
      toast.error({ title: 'Could not update the reminder', message: 'Something went wrong. Please try again.' })
    }
  }

  // group by calendar day, in time order
  const days = new Map<string, Show[]>()
  for (const s of [...(upcoming.data ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
    const key = new Date(s.startsAt).toDateString()
    days.set(key, [...(days.get(key) ?? []), s])
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        level={1}
        title="Full schedule"
        subtitle="Every upcoming show. Set a reminder and we’ll tell you before it starts."
        action={<Link to="/live"><Button variant="outline" icon={<Icon icon={faArrowLeft} size={13} />}>Live shows</Button></Link>}
      />

      {upcoming.status === 'error' && !upcoming.data ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load the schedule" message="Check your connection and try again." action={<Button onClick={upcoming.reload}>Try again</Button>} />
        </div>
      ) : upcoming.data === null ? (
        <div className="space-y-4" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-lg" />)}</div>
      ) : days.size === 0 ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faCalendarDays} title="Nothing scheduled yet" message="Use “Schedule show” on Live shows to plan your own broadcast." />
        </div>
      ) : (
        [...days.entries()].map(([key, shows]) => (
          <Card key={key} aria-label={formatDayMonth(shows[0].startsAt)}>
            <h2 className="border-b border-line-soft pb-3 text-lg font-bold">{formatDayMonth(shows[0].startsAt)}</h2>
            <ul className="divide-y divide-line-soft">
              {shows.map((s) => {
                const on = reminderIds.includes(s.id)
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                    <div aria-hidden="true" className="flex h-[60px] w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-surface">
                      <span className="text-xl font-extrabold leading-[22px]">{dayNumber(s.startsAt)}</span>
                      <span className="text-[11px] font-bold text-brand">{monthShort(s.startsAt)}</span>
                    </div>
                    <div className="min-w-0 flex-1 basis-48">
                      <h3 className="text-base font-bold">{s.title}</h3>
                      <p className="text-[13px] text-muted">Hosted by {s.host} · <time dateTime={s.startsAt}>{formatTime(s.startsAt)}</time></p>
                      {s.tagline && <p className="mt-0.5 text-[13px] text-muted">{s.tagline}</p>}
                    </div>
                    <div className="ml-auto flex items-center gap-3">
                      <Badge>{s.category}</Badge>
                      <Button size="sm" variant={on ? 'primary' : 'outline'} aria-pressed={on} onClick={() => void toggle(s, !on)} className="min-w-[8.25rem]" icon={<Icon icon={on ? faCheck : faBell} size={12} />}>
                        {on ? 'Reminder set' : 'Remind me'}
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
        ))
      )}
    </div>
  )
}
