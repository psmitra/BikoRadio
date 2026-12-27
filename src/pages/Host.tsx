import { faMicrophone, faTriangleExclamation, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ScheduleShowModal from '../components/broadcaster/ScheduleShowModal'
import { ScheduleCard, scheduleGrid } from '../components/player/UpcomingShows'
import { LiveCard, RecordingCard, audioGrid } from '../components/player/AudioGrid'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { channelPath } from '../components/ui/ChannelLink'
import EmptyState from '../components/ui/EmptyState'
import FollowButton from '../components/ui/FollowButton'
import Icon from '../components/ui/Icon'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { useAsyncData } from '../hooks/useAsyncData'
import { useCancelShow } from '../hooks/useCancelShow'
import { useReminderToggle } from '../hooks/useReminderAlerts'
import { getHostPage } from '../services/api'
import { useUpcoming } from '../services/notices'
import { usePlatformUser } from '../services/platformUser'
import type { Show } from '../types'
import { formatNumber } from '../utils/format'
import { useZone } from '../utils/zone'

/**
 * A host's page, found by their id: all the channels they have, what they have on air, their most listened
 * recordings and their newest ones. Following happens per channel, on each channel's card.
 */
export default function Host() {
  useZone() // times follow the flag: draw again when it is switched
  const { id = '' } = useParams()
  const data = useAsyncData(() => getHostPage(id), id)
  const me = usePlatformUser()
  const p = data.data
  const toggle = useReminderToggle()
  const cancel = useCancelShow()
  const [editing, setEditing] = useState<Show | null>(null)
  // announced shows stay in step by themselves (services/notices.ts): an edit or a cancel shows at once
  const allUpcoming = useUpcoming()

  if (data.status === 'error' && !p) {
    return (
      <div className="rounded-lg border border-line bg-white">
        <EmptyState tone="error" icon={faTriangleExclamation} title="This host is not available" message="They may have no channels, or the connection failed." action={<><Button onClick={data.reload}>Try again</Button><Link to="/"><Button variant="outline">Discover</Button></Link></>} />
      </div>
    )
  }
  if (!p) return <div className="space-y-4" aria-busy="true"><Skeleton className="h-28 rounded-lg" /><Skeleton className="h-52 rounded-lg" /></div>
  const upcoming = allUpcoming?.filter((s) => p.channels.some((c) => c.id === s.channelId)) ?? p.upcoming

  // the same recording is not shown twice when a host has only a few
  const latestIds = new Set(p.latest.map((r) => r.id))
  const sameSet = p.top.length === p.latest.length && p.top.every((r) => latestIds.has(r.id))

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center gap-4">
        <Avatar name={p.name} image={p.image ?? (p.mine ? me.image : null)} className="size-16 text-2xl sm:size-20 sm:text-3xl" />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="truncate text-2xl font-extrabold leading-tight sm:text-3xl">{p.name}{p.mine && <span className="text-muted"> (you)</span>}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {p.channels.length} channel{p.channels.length === 1 ? '' : 's'} · {formatNumber(p.followers)} follower{p.followers === 1 ? '' : 's'} · {p.recordingsTotal} recording{p.recordingsTotal === 1 ? '' : 's'}
          </p>
        </div>
        {p.mine && <Link to="/channels"><Button variant="outline">Manage channels</Button></Link>}
      </Card>

      <section aria-label="Channels" className="space-y-3">
        <SectionHeader title="Channels" subtitle={p.mine ? 'Everything you broadcast on.' : `Everything ${p.name} broadcasts on.`} />
        <ul className="grid grid-cols-1 gap-4 min-[620px]:grid-cols-2 xl:grid-cols-3">
          {p.channels.map((c) => (
            <li key={c.id} className="relative flex flex-col gap-3 rounded-lg border border-line bg-white p-4 shadow-sm transition hover:shadow-md">
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-lg font-extrabold text-brand">{c.name.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold">
                    <Link to={channelPath(c.id)} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand">{c.name}</Link>
                  </h3>
                  <p className="truncate text-xs text-muted">{c.category} · {c.language}</p>
                </div>
                {c.live && <Badge variant="live">LIVE</Badge>}
              </div>
              {c.description && <p className="line-clamp-2 text-sm text-muted">{c.description}</p>}
              <div className="mt-auto flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted"><Icon icon={faUsers} size={11} />{formatNumber(c.followers)} follower{c.followers === 1 ? '' : 's'} · {c.shows} show{c.shows === 1 ? '' : 's'}</span>
                {!p.mine && <FollowButton channelId={c.id} name={c.name} following={c.following} className="relative z-10" />}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {p.live.length > 0 && (
        <section aria-label="On air now" className="space-y-3">
          <SectionHeader title="On air now" badge={<Badge variant="live">LIVE</Badge>} />
          <div className={audioGrid}>{p.live.map((s, i) => <LiveCard key={s.id} show={s} index={i} />)}</div>
        </section>
      )}

      {p.top.length === 0 ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faMicrophone} title="No recordings yet" message="When this host has been on air, their broadcasts show up here." />
        </div>
      ) : (
        <>
          <section aria-label="Most listened" className="space-y-3">
            <SectionHeader title={sameSet ? 'Recordings' : 'Most listened'} subtitle={sameSet ? undefined : 'The top three.'} />
            <div className={audioGrid}>{p.top.map((r) => <RecordingCard key={r.id} replay={r} />)}</div>
          </section>
          {!sameSet && (
            <section aria-label="Latest" className="space-y-3">
              <SectionHeader title="Latest" subtitle="The three newest. Open a channel for all of its recordings." />
              <div className={audioGrid}>{p.latest.map((r) => <RecordingCard key={r.id} replay={r} />)}</div>
            </section>
          )}
        </>
      )}

      {upcoming.length > 0 && (
        <section aria-label="Coming up" className="@container space-y-3">
          <SectionHeader title="Coming up" action={<Link to="/schedule" className="text-[13px] font-bold text-brand hover:underline">Full schedule →</Link>} />
          <ul className={scheduleGrid}>
            {upcoming.map((s) => <ScheduleCard key={s.id} show={s} onToggleReminder={(x, on) => void toggle(x, on)} onCancel={(x) => void cancel(x)} onEdit={setEditing} />)}
          </ul>
        </section>
      )}

      {editing && <ScheduleShowModal key={editing.id} open edit={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
