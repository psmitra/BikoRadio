import { faHeadphones, faMicrophone, faTowerBroadcast, faTriangleExclamation, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ScheduleShowModal from '../components/broadcaster/ScheduleShowModal'
import ChannelMembershipSection from '../components/membership/ChannelMembershipSection'
import { LiveCard, RecordingCard, audioGrid } from '../components/player/AudioGrid'
import { ScheduleCard, scheduleGrid } from '../components/player/UpcomingShows'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { HostLink } from '../components/ui/ChannelLink'
import EmptyState from '../components/ui/EmptyState'
import ExpandableText from '../components/ui/ExpandableText'
import FollowButton from '../components/ui/FollowButton'
import Icon from '../components/ui/Icon'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { useAsyncData } from '../hooks/useAsyncData'
import { useCancelShow } from '../hooks/useCancelShow'
import { useReminderToggle } from '../hooks/useReminderAlerts'
import { getChannelPage } from '../services/api'
import { useFollowed, useUpcoming } from '../services/notices'
import type { Show } from '../types'
import { formatHours, formatNumber } from '../utils/format'
import { useZone } from '../utils/zone'

/**
 * A channel's page: where the cards lead. Who runs it, follow it, whether it is on air, what it has announced and
 * everything it has recorded.
 */
export default function Channel() {
  useZone() // times follow the flag: draw again when it is switched
  const { id = '' } = useParams()
  const data = useAsyncData(() => getChannelPage(id), id)
  const p = data.data
  const toggle = useReminderToggle()
  const cancel = useCancelShow()
  const [editing, setEditing] = useState<Show | null>(null)
  // announced shows and your follows stay in step by themselves (services/notices.ts)
  const allUpcoming = useUpcoming()
  const followed = useFollowed()

  if (data.status === 'error' && !p) {
    return (
      <div className="rounded-lg border border-line bg-white">
        <EmptyState tone="error" icon={faTriangleExclamation} title="This channel is not available" message="It may have been deleted, or the connection failed." action={<><Button onClick={data.reload}>Try again</Button><Link to="/"><Button variant="outline">Discover</Button></Link></>} />
      </div>
    )
  }
  if (!p) return <div className="space-y-4" aria-busy="true"><Skeleton className="h-40 rounded-lg" /><Skeleton className="h-52 rounded-lg" /></div>

  const c = p.channel
  const upcoming = allUpcoming?.filter((s) => s.channelId === c.id) ?? p.upcoming
  const following = followed ? followed.has(c.id) : !!c.following
  // the number moves with your own follow, without loading the page again
  const followers = Math.max(0, c.followers + Number(following) - Number(!!c.following))

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand text-2xl font-extrabold text-white sm:size-20 sm:text-3xl">{c.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1 basis-56">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 break-words text-2xl font-extrabold leading-tight sm:text-3xl">{c.name}</h1>
              {p.live && <Badge variant="live">LIVE</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5 align-middle">By <Avatar name={c.host || '?'} image={c.hostImage} className="size-5 text-[10px]" /><HostLink id={c.hostId} className="font-bold text-ink">{c.mine ? 'you' : c.host || 'the host'}</HostLink></span> · {c.category} · {c.language}
            </p>
          </div>
          {c.mine ? (
            <Link to="/channels"><Button variant="outline">Manage channel</Button></Link>
          ) : (
            <FollowButton channelId={c.id} name={c.name} following={c.following} className="!h-10 !px-5" />
          )}
        </div>
        {c.description && <ExpandableText text={c.description} />}
        <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line-soft pt-3 text-sm">
          <div className="inline-flex items-center gap-2"><Icon icon={faUsers} size={13} className="text-brand" /><dt className="sr-only">Followers</dt><dd><strong>{formatNumber(followers)}</strong> follower{followers === 1 ? '' : 's'}</dd></div>
          <div className="inline-flex items-center gap-2"><Icon icon={faMicrophone} size={13} className="text-brand" /><dt className="sr-only">Shows</dt><dd><strong>{formatNumber(c.shows)}</strong> show{c.shows === 1 ? '' : 's'}</dd></div>
          <div className="inline-flex items-center gap-2"><Icon icon={faHeadphones} size={13} className="text-brand" /><dt className="sr-only">Recordings</dt><dd><strong>{formatNumber(p.recordingsTotal)}</strong> recording{p.recordingsTotal === 1 ? '' : 's'}</dd></div>
          <div className="inline-flex items-center gap-2"><Icon icon={faTowerBroadcast} size={13} className="text-brand" /><dt className="sr-only">Time on air</dt><dd><strong>{formatHours(c.hoursOnAir)}</strong> on air</dd></div>
        </dl>
      </Card>

      <ChannelMembershipSection channel={c} />

      {p.live && (
        <section aria-label="On air now" className="space-y-3">
          <SectionHeader title="On air now" badge={<Badge variant="live">LIVE</Badge>} />
          <div className={audioGrid}><LiveCard show={p.live} /></div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-label="Coming up" className="@container space-y-3">
          <SectionHeader title="Coming up" action={<Link to="/schedule" className="text-[13px] font-bold text-brand hover:underline">Full schedule →</Link>} />
          <ul className={scheduleGrid}>
            {upcoming.map((s) => <ScheduleCard key={s.id} show={s} onToggleReminder={(x, on) => void toggle(x, on)} onCancel={(x) => void cancel(x)} onEdit={setEditing} />)}
          </ul>
        </section>
      )}

      <section aria-label="Recordings" className="space-y-3">
        <SectionHeader title="Recordings" subtitle={p.recordings.length < p.recordingsTotal ? `The newest ${p.recordings.length} of ${p.recordingsTotal}` : 'Newest first'} />
        {p.recordings.length === 0 ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState icon={faMicrophone} title="No recordings yet" message="When this channel has been on air, its broadcasts show up here." />
          </div>
        ) : (
          <div className={audioGrid}>{p.recordings.map((r) => <RecordingCard key={r.id} replay={r} />)}</div>
        )}
      </section>

      {editing && <ScheduleShowModal key={editing.id} open edit={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
