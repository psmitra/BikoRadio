import { faBell, faCalendarDays, faCheck, faPen, faShareNodes, faTowerBroadcast, faXmark } from '@fortawesome/free-solid-svg-icons'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useShareShow } from '../../hooks/useShareShow'
import { isDue, isWaiting } from '../../services/notices'
import type { Show } from '../../types'
import { hashIndex } from '../../utils/channels'
import { formatDayMonth, formatTime } from '../../utils/format'
import MembersMark from '../membership/MembersMark'
import Button from '../ui/Button'
import { ChannelLink, channelPath } from '../ui/ChannelLink'
import Card from '../ui/Card'
import CoverPhoto from '../ui/CoverPhoto'
import EmptyState from '../ui/EmptyState'
import Icon from '../ui/Icon'
import Skeleton from '../ui/Skeleton'
import type { Tone } from '../ui/tone'

const COLLAPSED_COUNT = 6 // the rest is on the Schedule page
const TONES: readonly Tone[] = ['navy', 'green', 'purple', 'red', 'gold', 'blue']

interface CardProps {
  show: Show
  onToggleReminder: (show: Show, on: boolean) => void
  /** your own show: take it off the schedule */
  onCancel: (show: Show) => void
  /** your own show: change its title, time or thumbnail */
  onEdit: (show: Show) => void
}

/**
 * A scheduled show: its thumbnail and its time. It does not start by itself; when the time has come it says it is
 * waiting for the host, and it goes away if the host has not started in time.
 */
export function ScheduleCard({ show: s, onToggleReminder, onCancel, onEdit }: CardProps) {
  const on = !!s.reminded
  const waiting = isWaiting(s)
  const share = useShareShow()
  const shareButton = <Button size="sm" variant="outline" aria-label={`Share ${s.title}`} title="Share" onClick={() => void share(s)} icon={<Icon icon={faShareNodes} size={12} />}>{s.mine ? null : 'Share'}</Button>
  return (
    <li className="group relative overflow-hidden rounded-lg border border-line bg-white transition hover:shadow-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand" aria-label={`${s.title}, ${formatDayMonth(s.startsAt)} at ${formatTime(s.startsAt)}`}>
      <div className="relative isolate aspect-video overflow-hidden">
        <CoverPhoto tone={TONES[hashIndex(s.id, TONES.length)]} seed={s.id} image={s.thumbnail} />
        {waiting && <span className="absolute left-2.5 top-2.5 rounded-full bg-gold px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-navy">Waiting for the host</span>}
        <div className="absolute inset-x-0 bottom-0 p-3 text-white">
          {s.membersOnly && <MembersMark className="mb-1.5" />}
          <p className="text-xs font-bold uppercase tracking-wide">{formatDayMonth(s.startsAt)}</p>
          <p className="text-2xl font-extrabold leading-tight"><time dateTime={s.startsAt}>{formatTime(s.startsAt)}</time></p>
        </div>
      </div>
      <div className="space-y-2.5 p-3">
        <p className="truncate text-[13px] text-muted" title={`${s.title} · ${s.channelName ?? s.host}`}>
          {/* the card opens the channel the show is on */}
          {s.channelId ? <Link to={channelPath(s.channelId)} className="font-bold text-ink outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand">{s.title}</Link> : <strong className="text-ink">{s.title}</strong>} · <ChannelLink id={s.channelId}>{s.channelName || s.host}</ChannelLink>
        </p>
        <div className="relative z-10 flex flex-wrap gap-2">
          {s.mine ? (
            <>
              {isDue(s) && <Link to="/studio" className="flex-1"><Button size="sm" className="w-full" icon={<Icon icon={faTowerBroadcast} size={12} />}>Go live</Button></Link>}
              <Button size="sm" variant="outline" className="flex-1" aria-label={`Edit ${s.title}`} onClick={() => onEdit(s)} icon={<Icon icon={faPen} size={12} />}>Edit</Button>
              <Button size="sm" variant="outline" className="flex-1" aria-label={`Cancel ${s.title}`} onClick={() => onCancel(s)} icon={<Icon icon={faXmark} size={12} />}>Cancel</Button>
              {shareButton}
            </>
          ) : (
            <>
              <Button size="sm" variant={on ? 'primary' : 'outline'} aria-pressed={on} aria-label={`${on ? 'Remove reminder for' : 'Remind me about'} ${s.title}`} onClick={() => onToggleReminder(s, !on)} className="flex-1" icon={<Icon icon={on ? faCheck : faBell} size={12} />}>
                {on ? 'Reminder set' : 'Remind me'}
              </Button>
              {shareButton}
            </>
          )}
        </div>
      </div>
    </li>
  )
}

export const scheduleGrid = 'grid gap-4 @min-[520px]:grid-cols-2 @min-[820px]:grid-cols-3'

interface Props extends Omit<CardProps, 'show'> {
  /** null while loading */
  shows: Show[] | null
  /** shown when the list is empty (e.g. because of the search or category filter) */
  empty: ReactNode
}

export default function UpcomingShows({ shows, onToggleReminder, onCancel, onEdit, empty }: Props) {
  const visible = shows ? shows.slice(0, COLLAPSED_COUNT) : shows
  const canExpand = !!shows && shows.length > COLLAPSED_COUNT

  return (
    <Card aria-labelledby="upcoming-title" className="@container">
      <div className="flex items-baseline justify-between gap-3 border-b border-line-soft pb-3">
        <h2 id="upcoming-title" className="text-xl font-bold">Upcoming shows</h2>
        {canExpand && (
          <Link to="/schedule" className="rounded text-[13px] font-bold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            View full schedule →
          </Link>
        )}
      </div>

      {visible === null ? (
        <div className={`${scheduleGrid} pt-4`} aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-video w-full rounded-lg" />)}
        </div>
      ) : visible.length === 0 ? (
        empty
      ) : (
        <ul className={`${scheduleGrid} pt-4`}>
          {visible.map((s) => <ScheduleCard key={s.id} show={s} onToggleReminder={onToggleReminder} onCancel={onCancel} onEdit={onEdit} />)}
        </ul>
      )}
    </Card>
  )
}

/** Default empty message for the upcoming list. */
export function NoUpcoming({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <EmptyState
      icon={faCalendarDays}
      title={filtered ? 'No upcoming shows match' : 'Nothing scheduled yet'}
      message={filtered ? 'Try a different search or category.' : 'Use “Schedule show” to plan your own broadcast.'}
      action={filtered ? <Button variant="outline" size="sm" onClick={onClear}>Clear filters</Button> : undefined}
    />
  )
}
