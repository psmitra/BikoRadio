import { faMicrophone, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { Link, useParams } from 'react-router-dom'
import AudioCard from '../components/player/AudioCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import FollowButton from '../components/ui/FollowButton'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { useAsyncData } from '../hooks/useAsyncData'
import { getHost } from '../services/api'
import { useFollowedHosts } from '../services/store'
import { formatCompact, formatDayMonth, formatDuration, formatNumber, formatTime } from '../utils/format'
import { replayTone } from '../utils/replays'

const LIVE_TONES = ['red', 'blue', 'purple', 'green'] as const

/** A host's page: who they are, then their posts (what they are airing, then their recordings). */
export default function Host() {
  const { name = '' } = useParams()
  const host = decodeURIComponent(name)
  const data = useAsyncData(() => getHost(host), host)
  const [followed] = useFollowedHosts()
  const p = data.data

  if (data.status === 'error' && !p) {
    return (
      <div className="rounded-lg border border-line bg-white">
        <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load this host" message="Check your connection and try again." action={<Button onClick={data.reload}>Try again</Button>} />
      </div>
    )
  }

  const nothing = p && p.live.length === 0 && p.recordings.length === 0 && p.upcoming.length === 0
  const followers = p ? p.followers + (followed.includes(host) ? 1 : 0) : 0

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-brand text-2xl font-extrabold text-white sm:size-20 sm:text-3xl">{host.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="truncate text-2xl font-extrabold leading-tight sm:text-3xl">{host}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {p ? `${formatNumber(followers)} followers · ${p.recordings.length} recording${p.recordings.length === 1 ? '' : 's'}` : 'Loading…'}
          </p>
        </div>
        <FollowButton host={host} className="!h-10 !px-5" />
      </Card>

      {!p ? (
        <div className="space-y-4" aria-busy="true"><Skeleton className="h-52 rounded-lg" /><Skeleton className="h-52 rounded-lg" /></div>
      ) : nothing ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faMicrophone} title="Nothing posted yet" message="When this host goes live or publishes a recording, it shows up here." />
        </div>
      ) : (
        <>
          {p.live.length > 0 && (
            <section aria-label="On air now" className="space-y-3">
              <SectionHeader title="On air now" badge={<Badge variant="live">LIVE</Badge>} />
              <div className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 xl:grid-cols-3">
                {p.live.map((s, i) => (
                  <AudioCard key={s.id} to={`/listen/live/${s.id}`} live tone={LIVE_TONES[i % LIVE_TONES.length]} title={s.title} host={s.tagline ?? s.host} image={s.thumbnail} count={`${formatNumber(s.listeners)} listening`} meta={<span className="font-bold text-live">Join the call-in</span>} />
                ))}
              </div>
            </section>
          )}

          {p.recordings.length > 0 && (
            <section aria-label="Recordings" className="space-y-3">
              <SectionHeader title="Recordings" subtitle="Newest first" />
              <div className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 xl:grid-cols-3">
                {p.recordings.map((r) => (
                  <AudioCard key={r.id} to={`/listen/replay/${r.id}`} tone={replayTone(r)} title={r.title} host={r.host} image={r.thumbnail} duration={formatDuration(r.duration)} count={formatCompact(r.listens)} meta={<time dateTime={r.date}>{formatDayMonth(r.date)}</time>} />
                ))}
              </div>
            </section>
          )}

          {p.upcoming.length > 0 && (
            <section aria-label="Coming up" className="space-y-3">
              <SectionHeader title="Coming up" action={<Link to="/schedule" className="text-[13px] font-bold text-brand hover:underline">Full schedule →</Link>} />
              <Card>
                <ul className="divide-y divide-line-soft">
                  {p.upcoming.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                      <span className="font-bold">{s.title}</span>
                      <span className="text-sm text-muted">{formatDayMonth(s.startsAt)} · {formatTime(s.startsAt)}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}
        </>
      )}
    </div>
  )
}
