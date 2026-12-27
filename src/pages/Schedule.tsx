import { faArrowLeft, faCalendarDays } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import ScheduleShowModal from '../components/broadcaster/ScheduleShowModal'
import { ScheduleCard, scheduleGrid } from '../components/player/UpcomingShows'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { useCancelShow } from '../hooks/useCancelShow'
import { useReminderToggle } from '../hooks/useReminderAlerts'
import { SCHEDULE_WAIT_MIN, useUpcoming } from '../services/notices'
import type { Show } from '../types'
import { formatDayMonth } from '../utils/format'
import { useZone } from '../utils/zone'
import { dayKey } from '../utils/zone'

/** The full upcoming schedule, grouped by day. Opened from "View full schedule" on Live shows. */
export default function Schedule() {
  const zone = useZone() // times follow the flag: draw again when it is switched
  const upcoming = useUpcoming()
  const toggle = useReminderToggle()
  const cancel = useCancelShow()
  const [editing, setEditing] = useState<Show | null>(null)

  // group by calendar day (the list is already in time order)
  const days = new Map<string, Show[]>()
  for (const s of upcoming ?? []) {
    const key = dayKey(s.startsAt)
    days.set(key, [...(days.get(key) ?? []), s])
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        level={1}
        title="Full schedule"
        subtitle={`Every upcoming show. A show starts when its host goes live; one not started ${SCHEDULE_WAIT_MIN} minutes after its time is taken off. Times are in ${zone.label}.`}
        action={<Link to="/live"><Button variant="outline" icon={<Icon icon={faArrowLeft} size={13} />}>Live shows</Button></Link>}
      />

      {upcoming === null ? (
        <div className="space-y-4" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-lg" />)}</div>
      ) : days.size === 0 ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faCalendarDays} title="Nothing scheduled yet" message="Use “Schedule show” on Live shows to plan your own broadcast." />
        </div>
      ) : (
        [...days.entries()].map(([key, shows]) => (
          <Card key={key} aria-label={formatDayMonth(shows[0].startsAt)} className="@container">
            <h2 className="border-b border-line-soft pb-3 text-lg font-bold">{formatDayMonth(shows[0].startsAt)}</h2>
            <ul className={`${scheduleGrid} pt-4`}>
              {shows.map((s) => <ScheduleCard key={s.id} show={s} onToggleReminder={(x, on) => void toggle(x, on)} onCancel={(x) => void cancel(x)} onEdit={setEditing} />)}
            </ul>
          </Card>
        ))
      )}
      {editing && <ScheduleShowModal key={editing.id} open edit={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
