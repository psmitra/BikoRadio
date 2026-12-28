import LockedReplay from '../components/membership/LockedReplay'
import { faHeadphones, faTowerBroadcast, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import CallInCard from '../components/call/CallInCard'
import ChatReplay from '../components/chat/ChatReplay'
import LiveChat from '../components/chat/LiveChat'
import { usePlayer, useTrackControls } from '../components/player/playerContext'
import AudioCard from '../components/player/AudioCard'
import FeaturedLiveShow from '../components/player/FeaturedLiveShow'
import ReplayPlayer from '../components/player/ReplayPlayer'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { useAsyncData } from '../hooks/useAsyncData'
import { getLiveShowById, getLiveShows, getReplay, getReplays, getReplayTimeline, toggleSaved } from '../services/api'
import { leaveQueueOrAir, liveState, unwatchBroadcast, useLive, watchBroadcast } from '../services/live'
import { useSavedReplays } from '../services/library'
import { formatCompact, formatDayMonth, formatDuration, formatNumber, formatTime } from '../utils/format'
import { membersOf, replayTone } from '../utils/replays'
import { shareLink } from '../utils/share'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { ChannelLink, HostLink } from '../components/ui/ChannelLink'
import FollowButton from '../components/ui/FollowButton'
import SaveButton from '../components/ui/SaveButton'
import ChatSheet from '../components/chat/ChatSheet'
import ExpandableText from '../components/ui/ExpandableText'
import { liveTrack, replayTrack } from '../utils/tracks'
import { useZone } from '../utils/zone'


function NotFound() {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-line bg-white">
        <EmptyState tone="error" icon={faTriangleExclamation} title="This audio isn’t available" message="It may have ended or been removed." action={<Link to="/"><Button>Browse audio</Button></Link>} />
      </div>
    </div>
  )
}

export default function Listen() {
  useZone() // times follow the flag: draw again when it is switched
  const { kind, id = '' } = useParams()
  // The key restarts the page (and its audio / call-in request) whenever you open another audio.
  return kind === 'live' ? <LiveListen key={id} id={id} /> : kind === 'replay' ? <ReplayListen key={id} id={id} /> : <NotFound />
}

// ---- live: player, call-in (join queue) and chat ---------------------------------

function LiveListen({ id }: { id: string }) {
  // this show by its id (it need not be among the first ones listed), then a few others
  const shows = useAsyncData(async () => {
    const [one, first] = await Promise.all([getLiveShowById(id), getLiveShows()])
    return [...(one ? [one] : []), ...first.filter((s) => s.id !== id)]
  }, id)
  const show = shows.data?.find((s) => s.id === id) ?? null
  const others = shows.data?.filter((s) => s.id !== id) ?? []
  const mine = !!show?.mine
  const on = useLive()
  const following = on.broadcast === id
  const ended = following && on.ended
  const wide = useMediaQuery('(min-width: 1280px)') // two columns from here
  /** on air for members, and you are not one: no sound, no chat, no call-in */
  const locked = !!show?.locked
  const track = show && !mine && !locked ? liveTrack(show) : null
  const player = useTrackControls(track)
  const { start } = usePlayer()
  const trackId = track?.id
  const alreadyLoaded = player.current

  // Opening the play page starts the audio (unless it is already the one playing).
  useEffect(() => {
    if (track && !alreadyLoaded) start(track)
  }, [trackId]) // eslint-disable-line react-hooks/exhaustive-deps

  // While this page is open, follow the broadcast: listener count, who is on air, your call-in status.
  // Leaving the page cancels your request (or takes you off air), so you are free to join another live show.
  const found = !!show
  useEffect(() => {
    if (!found || locked) return
    void watchBroadcast(id)
    return () => {
      if (liveState().broadcast === id && liveState().you.status !== 'idle' && !liveState().hosting) leaveQueueOrAir()
      unwatchBroadcast(id)
    }
  }, [id, found, locked])

  if (shows.status === 'error' && !shows.data) return <NotFound />
  if ((shows.data && !show) || ended) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState icon={faTowerBroadcast} title="This broadcast has ended" message="The host is off air. Find another live show or a recording." action={<Link to="/"><Button>Browse audio</Button></Link>} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          {show ? (
            <>
              {mine ? (
                <Card className="flex flex-wrap items-center justify-between gap-4 border-brand-border bg-brand-tint">
                  <div className="min-w-0">
                    <Badge variant="live">YOU ARE ON AIR</Badge>
                    <p className="mt-2 text-sm text-muted">You are the host of this show. Listeners find it in Discover and can join your call-in queue. Manage the broadcast, your microphone and callers in the studio.</p>
                  </div>
                  <Link to="/studio"><Button icon={<Icon icon={faTowerBroadcast} size={14} />}>Open studio</Button></Link>
                </Card>
              ) : locked ? (
                <LockedReplay live title={show.title} channelId={show.channelId} channelName={show.channelName} image={show.thumbnail} />
              ) : (
                <FeaturedLiveShow show={following ? { ...show, listeners: on.listeners } : show} playing={player.playing} loading={player.loading} onToggle={() => void player.toggle()} volume={player.volume} analyser={player.analyser} onVolume={player.setVolume} />
              )}
              {!mine && following && on.play && !on.play.playing && !on.play.finished && (
                <p role="status" data-file-paused className="rounded-lg border border-line bg-surface px-4 py-3 text-sm font-bold">
                  The host has paused the recording. It goes on when they press play.
                </p>
              )}
              {!mine && following && on.hostAwayUntil && (
                <p role="status" className="rounded-lg border border-gold bg-gold/10 px-4 py-3 text-sm font-bold">
                  The host is away. The show closes at {formatTime(on.hostAwayUntil)} if they are not back.
                </p>
              )}
              <Card>
                <h1 className="text-2xl font-extrabold leading-tight">{show.title}</h1>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-sm text-muted"><ChannelLink id={show.channelId} className="font-bold text-ink">{show.channelName || show.host}</ChannelLink> · {mine ? 'You' : <HostLink id={show.hostId}>{show.host}</HostLink>} · {show.category}</p>
                  {!mine && <FollowButton channelId={show.channelId} name={show.channelName || show.host} following={show.following} />}
                  {!mine && <SaveButton id={show.id} title={show.title} />}
                </div>
                <p className="mt-3 inline-flex items-center gap-2 text-sm font-bold"><Icon icon={faHeadphones} size={13} className="text-brand" />{formatNumber(following ? on.listeners : show.listeners)} listening now</p>
                {show.tagline && <ExpandableText className="mt-3" text={show.tagline} />}
              </Card>
              {!mine && !wide && !locked && <CallInCard broadcast={id} hostName={show?.host} />}
              {!wide && show && !locked && <ChatSheet key={show.id} broadcast={show.id} channelName={show.title} />}
            </>
          ) : (
            <Skeleton className="h-[300px] rounded-lg" />
          )}
          {others.length > 0 && (
            <section aria-label="More live shows" className="space-y-3">
              <h2 className="text-lg font-extrabold">More live now</h2>
              <div className="grid grid-cols-1 gap-5 min-[520px]:grid-cols-2">
                {others.map((s, i) => (
                  <AudioCard key={s.id} to={`/listen/live/${s.id}`} live members={membersOf(s)} tone={(['green', 'purple', 'red', 'gold', 'blue'] as const)[i % 5]} title={s.title} host={s.tagline ?? s.host} image={s.thumbnail} count={`${formatNumber(s.listeners)} listening`} />
                ))}
              </div>
            </section>
          )}
        </div>

        {show && wide && !locked && (
          <aside aria-label="Call in and chat" className="space-y-5 xl:self-stretch">
            {!mine && wide && (
              <div className="space-y-2">
                <CallInCard broadcast={id} hostName={show?.host} />
                <p className="px-1 text-xs text-muted">Your call-in request is cancelled if you leave this page, so you can join another live show.</p>
              </div>
            )}
            <div className="xl:sticky xl:top-24"><LiveChat key={show.id} broadcast={show.id} channelName={show.title} /></div>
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
  // what happened during the show: its chat, and who came on air
  const timeline = useAsyncData(() => getReplayTimeline(id), id).data
  const markers = useMemo(
    () => [
      ...(timeline?.air ?? []).filter((a) => a.on).map((a) => ({ t: a.t, label: `${a.user.name} came on air` })),
      ...(timeline?.chat ?? []).filter((m) => m.shoutout).map((m) => ({ t: m.t, label: `Shout-out to ${m.shoutout?.name ?? 'a member'}` })),
    ],
    [timeline],
  )
  const track = r ? replayTrack(r) : null
  const player = useTrackControls(track)
  const { start } = usePlayer()
  const trackId = track?.id
  const alreadyLoaded = player.current

  // Opening the play page starts the recording (from where you left off), unless it is already playing.
  useEffect(() => {
    if (r && track && !alreadyLoaded && !r.locked) start(track, { fraction: r.progress / 100 })
  }, [trackId]) // eslint-disable-line react-hooks/exhaustive-deps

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
    try {
      const now = await toggleSaved(r.id)
      toast.success(now ? { title: 'Saved', message: `“${r.title}” is in your saved replays.` } : { title: 'Removed from saved', message: `“${r.title}” was removed.` })
    } catch (e) {
      toast.error({ title: 'Could not update', message: e instanceof Error ? e.message : 'Please try again.' })
    }
  }

  const next = more.data?.filter((x) => x.id !== id).slice(0, 6) ?? []

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto xl:overscroll-contain xl:[scrollbar-width:none] xl:[&::-webkit-scrollbar]:hidden">
          {r ? (
            <>
              {r.locked ? <LockedReplay title={r.title} channelId={r.channelId} channelName={r.channelName} image={r.thumbnail} /> : <ReplayPlayer
                replay={r}
                isLatest={false}
                saved={savedIds.includes(r.id)}
                playing={player.playing}
                loading={player.loading}
                currentTime={player.currentTime}
                duration={player.duration}
                volume={player.volume}
                analyser={player.analyser}
                onToggle={() => void player.toggle()}
                onSeek={player.seek}
                markers={markers}
                onVolume={player.setVolume}
                onShare={() => void share()}
                onToggleSave={() => void save()}
              />}
              <Card>
                <h1 className="text-2xl font-extrabold leading-tight">{r.title}</h1>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-sm text-muted"><ChannelLink id={r.channelId} className="font-bold text-ink">{r.channelName || r.host}</ChannelLink> · <HostLink id={r.hostId}>{r.host}</HostLink> · {r.category} · {formatDayMonth(r.date)} · {formatDuration(r.duration)}</p>
                  {!r.mine && <FollowButton channelId={r.channelId} name={r.channelName || r.host} following={r.following} />}
                </div>
                <p className="mt-3 inline-flex items-center gap-2 text-sm font-bold"><Icon icon={faHeadphones} size={13} className="text-brand" />{formatCompact(r.listens)} listens</p>
                {r.description && <ExpandableText className="mt-3" text={r.description} />}
                <p className="mt-3 text-sm text-muted">This is a recording, so there is no call-in. Catch the host live to join the conversation.</p>
              </Card>
            </>
          ) : (
            <Skeleton className="h-[420px] rounded-lg" />
          )}
        </div>

        <aside aria-label="Chat replay and up next" className="space-y-3">
          {r && !r.locked && timeline && !timeline.locked && <ChatReplay key={r.id} timeline={timeline} currentTime={player.currentTime} onSeek={player.seek} />}
          <h2 className="text-lg font-extrabold">Up next</h2>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-1 xl:gap-4">
          {next.map((x) => (
            <AudioCard key={x.id} to={`/listen/replay/${x.id}`} members={membersOf(x)} tone={replayTone(x)} title={x.title} host={x.host} image={x.thumbnail} duration={formatDuration(x.duration)} count={formatCompact(x.listens)} meta={<time dateTime={x.date}>{formatDayMonth(x.date)}</time>} />
          ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
