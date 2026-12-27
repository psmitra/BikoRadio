import { fetchMyChannels } from '../services/channels'
import { faClock, faHeadphones, faPlus, faTriangleExclamation, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AudioCard from '../components/player/AudioCard'
import BroadcasterTools from '../components/broadcaster/BroadcasterTools'
import ChannelCard from '../components/channel/ChannelCard'
import CreateChannelForm from '../components/channel/CreateChannelForm'
import LiveChat from '../components/chat/LiveChat'
import MembershipCard from '../components/membership/MembershipCard'
import PricesModal from '../components/membership/PricesModal'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { WavesIcon } from '../components/ui/ConceptIcons'
import Icon from '../components/ui/Icon'
import Modal from '../components/ui/Modal'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import StatCard from '../components/ui/StatCard'
import { useToast } from '../components/ui/useToast'
import { useAsyncData } from '../hooks/useAsyncData'
import { deleteChannel, deleteReplay, endBroadcast, getMyChannels, getMyRecordings, goLive, MY_RECORDINGS_PAGE_SIZE, setReplayMembersOnly } from '../services/api'
import { useChannels } from '../services/store'
import type { Channel } from '../types'
import { formatDayMonth, formatDuration, formatHours, formatNumber } from '../utils/format'
import { replayTone } from '../utils/replays'
import { useZone } from '../utils/zone'

export default function MyChannels() {
  useZone() // times follow the flag: draw again when it is switched
  const toast = useToast()
  const navigate = useNavigate()
  // useAsyncData gives the loading / error states; the list itself comes from the store so that
  // creating, editing, deleting and going live show up instantly (and the stats follow).
  const load = useAsyncData(getMyChannels)
  const [channels] = useChannels()
  // Recordings come a page at a time; "Show more" adds the next page, and a reload asks again for the pages shown.
  const [recordingPages, setRecordingPages] = useState(1)
  const mine = useAsyncData(async () => {
    const pages = await Promise.all(Array.from({ length: recordingPages }, (_, i) => getMyRecordings(i + 1)))
    return { items: pages.flatMap((p) => p.items), total: pages[0].total, hasMore: pages[pages.length - 1].hasMore }
  }, recordingPages)
  const recordings = mine.data?.items ?? []
  const reloadRecordings = mine.reload
  /** Keep a recording for members, or open it again. The backend refuses when the channel sells no tier that opens it. */
  const keepForMembers = (id: string, on: boolean) =>
    setReplayMembersOnly(id, on).then(
      () => {
        reloadRecordings()
        toast.success(on ? { title: 'Members only', message: 'Only Silver and Gold members of the channel can play it now.' } : { title: 'Open to everyone', message: 'Anyone can play this recording again.' })
      },
      (e) => toast.error({ title: 'Could not change the recording', message: e instanceof Error ? e.message : 'Please try again.' }),
    )

  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<Channel | null>(null)
  const [deleting, setDeleting] = useState<Channel | null>(null)
  const [fees, setFees] = useState<Channel | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const liveChannel = channels.find((c) => c.live)

  // A broadcast that just ended becomes a recording a moment later: look again, twice.
  const onAirId = liveChannel?.broadcastId
  useEffect(() => {
    if (onAirId) return
    const timers = [2500, 8000].map((ms) => setTimeout(reloadRecordings, ms))
    return () => timers.forEach(clearTimeout)
  }, [onAirId, reloadRecordings])
  const loading = load.status === 'loading' && load.data === null
  const failed = load.status === 'error' && load.data === null

  const stats = {
    channels: channels.length,
    listeners: channels.reduce((sum, c) => sum + c.listeners, 0),
    hours: channels.reduce((sum, c) => sum + c.hoursOnAir, 0),
    followers: channels.reduce((sum, c) => sum + c.followers, 0),
  }

  const toggleLive = async (c: Channel) => {
    setBusyId(c.id)
    try {
      if (c.live) {
        await endBroadcast(c.id)
        toast.success({ title: 'Broadcast ended', message: `“${c.name}” is now offline. The recording is saved below and in Replays.` })
      } else {
        await goLive(c.id)
        toast.success({ title: "You're live!", message: `“${c.name}” is on air. Your microphone is connected.` })
        navigate('/studio')
      }
    } catch (e) {
      toast.error({ title: 'Could not go live', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await deleteChannel(deleting.id)
      toast.success({ title: 'Channel deleted', message: `“${deleting.name}” has been removed.` })
      setDeleting(null)
    } catch {
      toast.error({ title: 'Could not delete channel', message: 'Something went wrong. Please try again.' })
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        level={1}
        title="My channels"
        subtitle="Create, manage and broadcast from your own radio channels."
        action={<Button variant="gold" className="max-lg:hidden" onClick={() => setCreateOpen(true)} icon={<Icon icon={faPlus} size={14} />}>Create channel</Button>}
      />

      {/* Phone / tablet layout from the mobile mockup: create form, broadcaster tools, membership. */}
      <div className="space-y-4 lg:hidden">
        <CreateChannelForm />
        <div className="rounded-lg bg-brand-soft p-3"><BroadcasterTools /></div>
        <MembershipCard />
      </div>

      {failed ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState
            tone="error"
            icon={faTriangleExclamation}
            title="We couldn’t load your channels"
            message="Check your connection and try again."
            action={<Button onClick={load.reload}>Try again</Button>}
          />
        </div>
      ) : (
        <div className="grid items-start gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_23.5rem]">
          <div className="@container min-w-0 space-y-5">
            {loading ? (
              <div className="grid gap-5 @min-[420px]:grid-cols-2 @min-[860px]:grid-cols-4" aria-busy="true">
                {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[88px] rounded-lg" />)}
              </div>
            ) : (
              <section aria-label="Channel statistics" className="grid gap-5 @min-[420px]:grid-cols-2 @min-[860px]:grid-cols-4">
                <StatCard icon={<WavesIcon size={24} strokeWidth={2.4} />} tone="blue" value={formatNumber(stats.channels)} label={stats.channels === 1 ? 'Channel' : 'Channels'} />
                <StatCard icon={faHeadphones} tone="green" value={formatNumber(stats.listeners)} label="Total listeners" />
                <StatCard icon={faClock} tone="gold" value={formatHours(stats.hours)} label="Time on air" />
                <StatCard icon={faUsers} tone="purple" value={formatNumber(stats.followers)} label="Followers" />
              </section>
            )}

            <section aria-label="Your channels" className="grid gap-5 @min-[640px]:grid-cols-2">
              {loading ? (
                [0, 1, 2].map((i) => <Skeleton key={i} className="h-[300px] rounded-lg" />)
              ) : (
                <>
                  {channels.map((c) => (
                    <ChannelCard key={c.id} channel={c} busy={busyId === c.id} onToggleLive={() => void toggleLive(c)} onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} onFees={() => setFees(c)} />
                  ))}
                  <div className="flex min-h-[300px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-line bg-white/60 p-6 text-center">
                    <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
                      <Icon icon={faPlus} size={22} />
                    </span>
                    <h3 className="mt-4 text-base font-bold">{channels.length === 0 ? 'Create your first channel' : 'Create a new channel'}</h3>
                    <p className="mt-1 max-w-[16rem] text-[13px] text-muted">Start your own channel and share your voice with the Biko Radio community.</p>
                    <Button variant="gold" className="mt-4" onClick={() => setCreateOpen(true)}>Create channel</Button>
                  </div>
                </>
              )}
            </section>

            <section aria-label="Your recordings" className="space-y-3">
              <SectionHeader title="Your recordings" subtitle="Every live show you broadcast is recorded and published to Replays when it ends. It can take a moment to appear." />
              {recordings.length === 0 ? (
                <p className="rounded-lg border border-line bg-white p-5 text-sm text-muted">No recordings yet. Go live and end the broadcast to publish your first one.</p>
              ) : (
                <div className="grid gap-5 @min-[420px]:grid-cols-2 @min-[860px]:grid-cols-3">
                  {recordings.map((r) => (
                    <div key={r.id}>
                      <AudioCard
                        to={`/listen/replay/${r.id}`}
                        tone={replayTone({ title: r.title })}
                        title={r.title}
                        host={r.channelName ?? r.host}
                        image={r.thumbnail}
                        duration={formatDuration(r.duration)}
                        count="Recorded live"
                        meta={<time dateTime={r.date}>{formatDayMonth(r.date)}</time>}
                        members={r.membersOnly ? 'open' : undefined}
                      />
                      <label className="mt-1.5 flex cursor-pointer items-center gap-2 text-xs font-bold" title="Only Silver and Gold members of the channel can play a members-only recording.">
                        <input type="checkbox" checked={!!r.membersOnly} onChange={(e) => void keepForMembers(r.id, e.target.checked)} className="size-3.5 accent-current" aria-label={`Members only: ${r.title}`} />
                        Members only
                      </label>
                      <button type="button" onClick={() => void deleteReplay(r.id).then(reloadRecordings, () => toast.error({ title: 'Could not delete the recording', message: 'Please try again.' }))} className="mt-1.5 text-xs font-bold text-live hover:underline">Delete recording</button>
                    </div>
                  ))}
                </div>
              )}
              {mine.data?.hasMore && (
                <div className="text-center">
                  <Button variant="outline" size="sm" onClick={() => setRecordingPages((n) => n + 1)} disabled={mine.data.items.length < recordingPages * MY_RECORDINGS_PAGE_SIZE && mine.status === 'loading'}>
                    Show more ({recordings.length} of {mine.data.total})
                  </Button>
                </div>
              )}
            </section>
          </div>

          <aside aria-label="Broadcaster tools and chat" className="space-y-5 max-lg:hidden">
            <BroadcasterTools />
            <LiveChat key={liveChannel?.broadcastId ?? 'none'} broadcast={liveChannel?.broadcastId} channelName={liveChannel?.name} />
          </aside>
        </div>
      )}

      <Modal title="Create a new channel" open={createOpen} onClose={() => setCreateOpen(false)}>
        <CreateChannelForm embedded onDone={() => setCreateOpen(false)} />
      </Modal>

      <Modal title="Edit channel" open={editing !== null} onClose={() => setEditing(null)}>
        {editing && <CreateChannelForm key={editing.id} embedded editing={editing} onDone={() => setEditing(null)} />}
      </Modal>

      <Modal
        title="Delete this channel?"
        description={deleting ? `“${deleting.name}” will be removed from your account. This can’t be undone.` : undefined}
        size="sm"
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="red" disabled={deleteBusy} onClick={() => void confirmDelete()}>{deleteBusy ? 'Deleting…' : 'Delete channel'}</Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          {deleting?.live ? 'This channel is live: deleting it ends the broadcast.' : 'Your followers will no longer see this channel.'}
        </p>
      </Modal>

      {/* the card's "members from" line follows what was saved */}
      <PricesModal channel={fees} onClose={() => setFees(null)} onSaved={() => void fetchMyChannels().catch(() => undefined)} />
    </div>
  )
}
