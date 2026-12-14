import { faArrowLeft, faHeadphones, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import CallInCard from '../components/call/CallInCard'
import LiveChat from '../components/chat/LiveChat'
import AudioCard from '../components/player/AudioCard'
import FeaturedLiveShow from '../components/player/FeaturedLiveShow'
import ReplayPlayer from '../components/player/ReplayPlayer'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { SAMPLE_REPLAY_URL } from '../data/audio'
import { useAsyncData } from '../hooks/useAsyncData'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { getLiveShows, getReplay, getReplays, leaveQueue, toggleSaved } from '../services/api'
import { KEYS, getItem, useSavedReplays } from '../services/store'
import type { QueueStatus } from '../types'
import { formatCompact, formatDayMonth, formatDuration, formatNumber } from '../utils/format'
import { replayTone } from '../utils/replays'
import { shareLink } from '../utils/share'

const Back = () => (
  <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">
    <Icon icon={faArrowLeft} size={13} /> Back to Discover
  </Link>
)

function NotFound() {
  return (
    <div className="space-y-4">
      <Back />
      <div className="rounded-lg border border-line bg-white">
        <EmptyState tone="error" icon={faTriangleExclamation} title="This audio isn’t available" message="It may have ended or been removed." action={<Link to="/"><Button>Browse audio</Button></Link>} />
      </div>
    </div>
  )
}

export default function Listen() {
  const { kind, id = '' } = useParams()
  // The key restarts the page (and its audio / call-in request) whenever you open another audio.
  return kind === 'live' ? <LiveListen key={id} id={id} /> : kind === 'replay' ? <ReplayListen key={id} id={id} /> : <NotFound />
}

// ---- live: player, call-in (join queue) and chat ---------------------------------

function LiveListen({ id }: { id: string }) {
  const toast = useToast()
  const shows = useAsyncData(getLiveShows)
  const show = shows.data?.find((s) => s.id === id) ?? null
  const others = shows.data?.filter((s) => s.id !== id) ?? []
  const player = useAudioPlayer(show?.streamUrl ?? '')

  // Leaving this page cancels your call-in request, so you are free to join another live show.
  useEffect(
    () => () => {
      if (getItem<QueueStatus>(KEYS.queue, 'idle') !== 'idle') void leaveQueue()
    },
    [],
  )

  useEffect(() => {
    if (player.error) toast.error({ title: 'Could not play the stream', message: player.error })
  }, [player.error, toast])

  if (shows.status === 'error' && !shows.data) return <NotFound />
  if (shows.data && !show) return <NotFound />

  return (
    <div className="space-y-5">
      <Back />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          {show ? (
            <>
              <FeaturedLiveShow show={show} playing={player.playing} loading={player.loading} onToggle={() => void player.toggle()} volume={player.volume} onVolume={player.setVolume} />
              <Card>
                <h1 className="text-2xl font-extrabold leading-tight">{show.title}</h1>
                <p className="mt-1 text-sm text-muted">{show.tagline ?? `with ${show.host}`} · {show.category}</p>
                <p className="mt-3 inline-flex items-center gap-2 text-sm font-bold"><Icon icon={faHeadphones} size={13} className="text-brand" />{formatNumber(show.listeners)} listening now</p>
              </Card>
            </>
          ) : (
            <Skeleton className="h-[300px] rounded-lg" />
          )}
          {others.length > 0 && (
            <section aria-label="More live shows" className="space-y-3">
              <h2 className="text-lg font-extrabold">More live now</h2>
              <div className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2">
                {others.map((s, i) => (
                  <AudioCard key={s.id} to={`/listen/live/${s.id}`} live tone={(['green', 'purple', 'red', 'gold', 'blue'] as const)[i % 5]} title={s.title} host={s.tagline ?? s.host} count={`${formatNumber(s.listeners)} listening`} />
                ))}
              </div>
            </section>
          )}
        </div>

        {show && (
          <aside aria-label="Call in and chat" className="space-y-5">
            <CallInCard />
            <p className="-mt-3 px-1 text-xs text-muted">Your call-in request is cancelled if you leave this page, so you can join another live show.</p>
            <LiveChat key={show.id} room={show.id} channelName={show.title} />
          </aside>
        )}
      </div>

    </div>
  )
}

// ---- recorded: player only. No call-in, no join queue. -----------------------------

function ReplayListen({ id }: { id: string }) {
  const toast = useToast()
  const replay = useAsyncData(() => getReplay(id), id)
  const more = useAsyncData(async () => (await getReplays({ page: 1 })).items)
  const [savedIds] = useSavedReplays()
  const r = replay.data
  const player = useAudioPlayer(r ? `${SAMPLE_REPLAY_URL}#${r.id}` : '', { live: false })

  useEffect(() => {
    if (player.error) toast.error({ title: 'Could not play the replay', message: player.error })
  }, [player.error, toast])

  if (replay.status === 'error' || (replay.status === 'ready' && !r)) return <NotFound />

  const share = async () => {
    if (!r) return
    try {
      const result = await shareLink({ title: r.title, text: `Listen to ${r.title} on Biko Radio` })
      if (result === 'copied') toast.success({ title: 'Link copied', message: 'The page link is on your clipboard. Paste it anywhere to share.' })
    } catch {
      toast.error({ title: 'Could not share', message: 'Copy the link from the address bar instead.' })
    }
  }
  const save = async () => {
    if (!r) return
    const now = await toggleSaved(r.id)
    toast.success(now ? { title: 'Saved', message: `“${r.title}” is in your saved replays.` } : { title: 'Removed from saved', message: `“${r.title}” was removed.` })
  }

  const next = more.data?.filter((x) => x.id !== id).slice(0, 6) ?? []

  return (
    <div className="space-y-5">
      <Back />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          {r ? (
            <>
              <ReplayPlayer
                replay={r}
                isLatest={false}
                saved={savedIds.includes(r.id)}
                playing={player.playing}
                loading={player.loading}
                currentTime={player.currentTime}
                duration={player.duration}
                volume={player.volume}
                onToggle={() => void player.toggle()}
                onSeek={player.seek}
                onVolume={player.setVolume}
                onShare={() => void share()}
                onToggleSave={() => void save()}
              />
              <Card>
                <h1 className="text-2xl font-extrabold leading-tight">{r.title}</h1>
                <p className="mt-1 text-sm text-muted">{r.host} · {r.category} · {formatDayMonth(r.date)} · {formatDuration(r.duration)}</p>
                <p className="mt-3 inline-flex items-center gap-2 text-sm font-bold"><Icon icon={faHeadphones} size={13} className="text-brand" />{formatCompact(r.listens)} listens</p>
                <p className="mt-3 text-sm text-muted">This is a recording, so there is no call-in. Catch the host live to join the conversation.</p>
              </Card>
            </>
          ) : (
            <Skeleton className="h-[420px] rounded-lg" />
          )}
        </div>

        <aside aria-label="Up next" className="space-y-3">
          <h2 className="text-lg font-extrabold">Up next</h2>
          {next.map((x) => (
            <AudioCard key={x.id} to={`/listen/replay/${x.id}`} tone={replayTone(x)} title={x.title} host={x.host} duration={formatDuration(x.duration)} count={formatCompact(x.listens)} meta={<time dateTime={x.date}>{formatDayMonth(x.date)}</time>} />
          ))}
        </aside>
      </div>
    </div>
  )
}
