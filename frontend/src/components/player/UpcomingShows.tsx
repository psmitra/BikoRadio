import { faBell, faCalendarDays, faCheck } from '@fortawesome/free-solid-svg-icons'
import { useState, type ReactNode } from 'react'
import type { Show } from '../../types'
import { dayNumber, formatTime, formatWeekday, monthShort } from '../../utils/format'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import Icon from '../ui/Icon'
import Modal from '../ui/Modal'
import Skeleton from '../ui/Skeleton'

const COLLAPSED_COUNT = 4

interface Props {
  /** null while loading */
  shows: Show[] | null
  reminderIds: string[]
  onToggleReminder: (show: Show, on: boolean) => void
  /** shown when the list is empty (e.g. because of the search or category filter) */
  empty: ReactNode
}

export default function UpcomingShows({ shows, reminderIds, onToggleReminder, empty }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [details, setDetails] = useState<Show | null>(null)
  const visible = shows && !expanded ? shows.slice(0, COLLAPSED_COUNT) : shows
  const canExpand = !!shows && shows.length > COLLAPSED_COUNT

  return (
    <Card aria-labelledby="upcoming-title">
      <div className="flex items-baseline justify-between gap-3 border-b border-line-soft pb-3">
        <h2 id="upcoming-title" className="text-xl font-bold">Upcoming shows</h2>
        {canExpand && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="rounded text-[13px] font-bold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {expanded ? 'Show fewer' : 'View full schedule →'}
          </button>
        )}
      </div>

      {visible === null ? (
        <div className="space-y-4 pt-4" aria-busy="true">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[60px] w-full" />)}
        </div>
      ) : visible.length === 0 ? (
        empty
      ) : (
        <ul className="divide-y divide-line-soft">
          {visible.map((s) => {
            const on = reminderIds.includes(s.id)
            return (
              <li key={s.id} onClick={() => setDetails(s)} className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-3 py-4 transition hover:bg-surface/60">
                <div aria-hidden="true" className="flex h-[60px] w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-surface">
                  <span className="text-xl font-extrabold leading-[22px]">{dayNumber(s.startsAt)}</span>
                  <span className="text-[11px] font-bold text-brand">{monthShort(s.startsAt)}</span>
                </div>
                <div className="min-w-0 flex-1 basis-48">
                  <h3 className="truncate text-base font-bold">
                    <button type="button" onClick={() => setDetails(s)} className="max-w-full truncate rounded text-left hover:text-brand hover:underline">{s.title}</button>
                  </h3>
                  <p className="text-[13px] text-muted">
                    Hosted by {s.host} · {formatWeekday(s.startsAt)} · <time dateTime={s.startsAt}>{formatTime(s.startsAt)}</time>
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-3">
                  <Badge>{s.category}</Badge>
                  <Button
                    size="sm"
                    variant={on ? 'primary' : 'outline'}
                    aria-pressed={on}
                    aria-label={`${on ? 'Remove reminder for' : 'Remind me about'} ${s.title}`}
                    onClick={(e) => { e.stopPropagation(); onToggleReminder(s, !on) }}
                    className="min-w-[8.25rem]"
                    icon={<Icon icon={on ? faCheck : faBell} size={12} />}
                  >
                    {on ? 'Reminder set' : 'Remind me'}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <Modal
        title={details?.title ?? ''}
        description={details ? `Hosted by ${details.host}` : undefined}
        size="sm"
        open={details !== null}
        onClose={() => setDetails(null)}
        footer={
          details && (
            <>
              <Button variant="outline" onClick={() => setDetails(null)}>Close</Button>
              <Button
                variant={reminderIds.includes(details.id) ? 'primary' : 'gold'}
                icon={<Icon icon={reminderIds.includes(details.id) ? faCheck : faBell} size={12} />}
                onClick={() => onToggleReminder(details, !reminderIds.includes(details.id))}
              >
                {reminderIds.includes(details.id) ? 'Reminder set' : 'Remind me'}
              </Button>
            </>
          )
        }
      >
        {details && (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">When</dt><dd className="font-bold">{formatWeekday(details.startsAt)} · {dayNumber(details.startsAt)} {monthShort(details.startsAt)} · {formatTime(details.startsAt)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Category</dt><dd><Badge>{details.category}</Badge></dd></div>
            {details.tagline && <p className="pt-1 text-muted">{details.tagline}</p>}
          </dl>
        )}
      </Modal>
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
