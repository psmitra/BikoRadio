import { Link } from 'react-router-dom'
import { faClock, faPen, faShareNodes } from '@fortawesome/free-solid-svg-icons'
import { useShareShow } from '../../hooks/useShareShow'
import type { ScheduleSlot, Show } from '../../types'
import { formatTime } from '../../utils/format'
import Badge from '../ui/Badge'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import Icon from '../ui/Icon'
import Skeleton from '../ui/Skeleton'

interface Props {
  /** null while loading */
  slots: ScheduleSlot[] | null
  /** your own announced show: change its title, time or cover */
  onEdit: (show: Show) => void
}

const rowButton = 'relative z-10 grid size-7 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

export default function TodaySchedule({ slots, onEdit }: Props) {
  const share = useShareShow()
  return (
    <Card aria-labelledby="today-schedule-title">
      <h2 id="today-schedule-title" className="flex items-center gap-2.5 text-xl font-bold">
        <Icon icon={faClock} className="text-brand" size={18} />
        Today’s schedule
      </h2>
      {slots === null ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-5 w-full" />)}
        </div>
      ) : slots.length === 0 ? (
        <EmptyState icon={faClock} title="Nothing on today" message="Shows of the channels you follow, and your own, appear here on their day." />
      ) : (
        <ul className="mt-3 divide-y divide-line-soft border-t border-line-soft text-sm">
          {slots.map((s) => (
            <li key={s.id} className="relative grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-2 py-2.5 hover:bg-surface/60">
              {s.status === 'live' ? <span className="font-bold text-live">Now</span> : <time dateTime={s.startsAt} className="font-bold text-slate">{formatTime(s.startsAt)}</time>}
              <span className="min-w-0">
                {s.to ? <Link to={s.to} className={`block truncate outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand ${s.status === 'live' ? 'font-bold' : ''}`}>{s.title}</Link> : <span className={`block truncate ${s.status === 'live' ? 'font-bold' : ''}`}>{s.title}</span>}
                {s.note && <span className="block truncate text-xs text-muted">{s.note}</span>}
              </span>
              {s.status === 'live' && <Badge variant="live">LIVE</Badge>}
              {s.show && (
                <span className="flex items-center gap-0.5">
                  {s.show.thumbnail && <img src={s.show.thumbnail} alt="" className="mr-1 h-8 w-14 rounded object-cover" />}
                  {s.show.mine && <button type="button" className={rowButton} aria-label={`Edit ${s.show.title}`} title="Edit" onClick={() => s.show && onEdit(s.show)}><Icon icon={faPen} size={12} /></button>}
                  <button type="button" className={rowButton} aria-label={`Share ${s.show.title}`} title="Share" onClick={() => s.show && void share(s.show)}><Icon icon={faShareNodes} size={12} /></button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
