import { faBell, faXmark } from '@fortawesome/free-solid-svg-icons'
import type { Show } from '../../types'
import { formatTime, formatWeekday } from '../../utils/format'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import Skeleton from '../ui/Skeleton'

interface Props {
  /** null while loading */
  reminders: Show[] | null
  onRemove: (show: Show) => void
}

/** Shows you asked to be reminded about. Removing one here switches off its "Remind me" button too. */
export default function RemindersCard({ reminders, onRemove }: Props) {
  return (
    <Card aria-labelledby="reminders-title">
      <h2 id="reminders-title" className="flex items-center gap-2.5 text-xl font-bold">
        <Icon icon={faBell} className="text-brand" size={18} />
        Your reminders
      </h2>
      <p className="mt-1 text-[13px] text-muted">We’ll notify you before these shows start.</p>
      {reminders === null ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          {[0, 1].map((i) => <Skeleton key={i} className="h-11 w-full" />)}
        </div>
      ) : reminders.length === 0 ? (
        <p className="mt-4 rounded-md bg-surface px-3 py-4 text-center text-sm text-muted">No reminders yet. Press “Remind me” on an upcoming show.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line-soft border-t border-line-soft">
          {reminders.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                <Icon icon={faBell} size={14} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{s.title}</p>
                <p className="text-xs text-muted">{formatWeekday(s.startsAt)} · {formatTime(s.startsAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => onRemove(s)}
                aria-label={`Remove reminder for ${s.title}`}
                className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
              >
                <Icon icon={faXmark} size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
