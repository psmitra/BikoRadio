import { faBell, faCalendarDays, faCalendarXmark, faClock, faShareNodes, faTowerBroadcast, faXmark } from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { useReminderToggle } from '../hooks/useReminderAlerts'
import { useShareShow } from '../hooks/useShareShow'
import { REMIND_BEFORE_MIN, loadOlderNotices, markNoticesRead, noticeLink, noticeText, useNotices, useOlderNotices, useUpcoming, type Notice } from '../services/notices'
import { formatDayMonth, formatTime } from '../utils/format'
import { useZone } from '../utils/zone'

const KIND: Record<Notice['kind'], { icon: IconDefinition; tone: string }> = {
  live: { icon: faTowerBroadcast, tone: 'bg-live/10 text-live' },
  scheduled: { icon: faCalendarDays, tone: 'bg-brand-soft text-brand' },
  soon: { icon: faClock, tone: 'bg-gold/20 text-navy' },
  missed: { icon: faCalendarXmark, tone: 'bg-surface text-muted' },
}

/** The show's picture, or an icon when it has none (or the picture is gone, as after a show was cancelled). */
function Thumb({ image, icon, tone }: { image?: string; icon: IconDefinition; tone: string }) {
  const [broken, setBroken] = useState(false)
  if (image && !broken) return <img src={image} alt="" onError={() => setBroken(true)} className="h-12 w-20 shrink-0 rounded-md object-cover" />
  return <span aria-hidden="true" className={`grid h-12 w-20 shrink-0 place-items-center rounded-md ${tone}`}><Icon icon={icon} size={16} /></span>
}

/**
 * "View all" from the side menu: every reminder you set, and what you have been told — a channel you follow
 * scheduled a show or is live, a show you set a reminder for starts soon or did not start.
 */
export default function Notifications() {
  useZone() // times follow the flag: draw again when it is switched
  const upcoming = useUpcoming()
  const notices = useNotices()
  const older = useOlderNotices()
  const [loadingOlder, setLoadingOlder] = useState(false)
  const showOlder = () => {
    setLoadingOlder(true)
    void loadOlderNotices().catch(() => undefined).finally(() => setLoadingOlder(false))
  }
  const toggle = useReminderToggle()
  const share = useShareShow()
  const reminders = upcoming?.filter((s) => s.reminded) ?? null

  // What was new when the page opened stays marked while you read it; the count in the menu goes away.
  const [fresh, setFresh] = useState<ReadonlySet<string> | null>(null)
  if (notices && fresh === null) setFresh(new Set(notices.filter((n) => !n.read).map((n) => n.id)))
  const loaded = notices !== null
  useEffect(() => {
    if (loaded) void markNoticesRead()
  }, [loaded, notices?.length])

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <SectionHeader level={1} title="Reminders and notifications" subtitle={`You are told ${REMIND_BEFORE_MIN} minutes before a show you set a reminder for, and when a channel you follow schedules a show or goes live.`} />

      <Card aria-labelledby="reminders-title">
        <h2 id="reminders-title" className="flex items-center gap-2.5 text-xl font-bold">
          <Icon icon={faBell} className="text-brand" size={18} /> Your reminders
        </h2>
        {reminders === null ? (
          <div className="mt-4 space-y-3" aria-busy="true">{[0, 1].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : reminders.length === 0 ? (
          <p className="mt-4 rounded-md bg-surface px-3 py-4 text-center text-sm text-muted">
            No reminders yet. Press “Remind me” on an <Link to="/schedule" className="font-bold text-brand hover:underline">upcoming show</Link>.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line-soft border-t border-line-soft">
            {reminders.map((s) => (
              <li key={s.id} className="relative flex items-center gap-3 py-3 hover:bg-surface/60">
                <Thumb image={s.thumbnail} icon={faBell} tone="bg-brand-soft text-brand" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{s.channelId ? <Link to={`/channel/${s.channelId}`} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand">{s.title}</Link> : s.title}</p>
                  <p className="truncate text-xs text-muted">{s.channelName || s.host} · {formatDayMonth(s.startsAt)} · <time dateTime={s.startsAt}>{formatTime(s.startsAt)}</time></p>
                </div>
                <button type="button" onClick={() => void share(s)} aria-label={`Share ${s.title}`} title="Share" className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand">
                  <Icon icon={faShareNodes} size={14} />
                </button>
                <button type="button" onClick={() => void toggle(s, false)} aria-label={`Remove reminder for ${s.title}`} className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand">
                  <Icon icon={faXmark} size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card aria-labelledby="notices-title">
        <h2 id="notices-title" className="text-xl font-bold">Notifications</h2>
        {notices === null ? (
          <div className="mt-4 space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : notices.length === 0 ? (
          <EmptyState icon={faBell} title="Nothing yet" message="Follow a channel to be told when it schedules a show or goes live." />
        ) : (
          <ul className="mt-3 divide-y divide-line-soft border-t border-line-soft">
            {notices.map((n) => (
              <li key={n.id}>
                <Link to={noticeLink(n)} className="flex items-center gap-3 py-3 hover:bg-surface/60">
                  <Thumb image={n.image} icon={KIND[n.kind].icon} tone={KIND[n.kind].tone} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{n.title}</p>
                    <p className="truncate text-xs text-muted">{noticeText(n)}</p>
                    <p className="text-[11px] text-faint"><time dateTime={n.at}>{formatDayMonth(n.at)} · {formatTime(n.at)}</time></p>
                  </div>
                  {fresh?.has(n.id) && <Badge variant="live">NEW</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {notices !== null && older && (
          <div className="mt-3 text-center"><Button variant="outline" size="sm" onClick={showOlder} disabled={loadingOlder}>{loadingOlder ? 'Loading…' : 'Show older'}</Button></div>
        )}
      </Card>
    </div>
  )
}
