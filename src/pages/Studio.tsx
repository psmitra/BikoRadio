import { faFileAudio, faHeadphones, faMicrophoneSlash, faPhone, faPlug, faSliders, faStop, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CallInPanel from '../components/broadcaster/CallInPanel'
import FileControls from '../components/broadcaster/FileControls'
import MediaLibrary from '../components/broadcaster/MediaLibrary'
import GoldMembers from '../components/membership/GoldMembers'
import LiveChat from '../components/chat/LiveChat'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { MicStandIcon, WavesIcon } from '../components/ui/ConceptIcons'
import Icon from '../components/ui/Icon'
import Modal from '../components/ui/Modal'
import { useToast } from '../components/ui/useToast'
import { useMicTest } from '../hooks/useMicTest'
import { useTierNames } from '../services/tierNames'
import { endBroadcast, goLive, resumeBroadcast, turnOnMic } from '../services/api'
import { playFile, setHostMicMuted, useLive } from '../services/live'
import { getMediaLibrary, type MediaFile } from '../services/media'
import { SCHEDULE_WAIT_MIN, isDue, useUpcoming } from '../services/notices'
import { useChannels } from '../services/store'
import { formatNumber, formatTime } from '../utils/format'
import { readThumbnail, type Cover } from '../utils/thumbnail'
import { useZone } from '../utils/zone'

const pad = (n: number) => String(n).padStart(2, '0')
const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

/** Broadcast studio: opens after "Go live". Shows the on-air status, mic level and end-broadcast button. */
export default function Studio() {
  useZone() // times follow the flag: draw again when it is switched
  const navigate = useNavigate()
  const toast = useToast()
  const [channels] = useChannels()
  const on = useLive()
  const mic = useMicTest()
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const [pick, setPick] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [cover, setCover] = useState<Cover | undefined>()
  const [membersOnly, setMembersOnly] = useState(false)
  // what goes on air: your microphone, or one of your recorded files (played from Biko Radio, not from this device)
  const [source, setSource] = useState<'mic' | 'file'>('mic')
  const [file, setFile] = useState<MediaFile | null>(null)
  const [canPlayFiles, setCanPlayFiles] = useState(false)
  // no player on the server: this page plays the file itself, and has to stay open
  const [playsHere, setPlaysHere] = useState(false)
  const [choosing, setChoosing] = useState(false)
  useEffect(() => {
    let alive = true
    void getMediaLibrary().then((l) => {
      if (!alive) return
      setCanPlayFiles(l.enabled)
      setPlaysHere(l.from === 'browser')
    }, () => undefined)
    return () => {
      alive = false
    }
  }, [])
  const names = useTierNames()
  // A show you scheduled for about now: the form starts with its details. You still press "Go live" yourself.
  const due = useUpcoming()?.find((s) => s.mine && isDue(s, now)) ?? null
  const [applied, setApplied] = useState<string | null>(null)
  if (due && applied !== due.id) {
    setApplied(due.id)
    setPick(due.channelId ?? '')
    setTitle(due.title.slice(0, 80))
    setDescription((due.tagline ?? '').slice(0, 200))
    setMembersOnly(!!due.membersOnly)
  }
  const thumbnail = cover?.preview ?? (due && due.channelId === (pick || due.channelId) ? due.thumbnail : undefined)

  const live = channels.find((c) => c.live)
  // this tab is the one sending your voice (false after a reload, or when you went live in another tab)
  const sending = !!live && on.hosting && on.broadcast === live.broadcastId
  const muted = on.micMuted
  const { start, stop } = mic

  // Show the input level while this tab sends a microphone (not when only a recorded file is on air).
  const micOn = sending && on.micOn
  useEffect(() => {
    if (!micOn) return
    void start()
    return stop
  }, [micOn, start, stop])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const channelId = channels.some((c) => c.id === pick) ? pick : (channels[0]?.id ?? '')

  const begin = async () => {
    setBusy(true)
    try {
      const withFile = source === 'file' && canPlayFiles ? file : null
      const { coverSaved, playProblem } = await goLive(channelId, { title, description, cover: cover?.file, membersOnly, scheduleId: due && due.channelId === channelId ? due.id : undefined, mediaId: withFile?.id })
      if (playProblem) toast.error({ title: 'You are live, but the file did not start', message: `${playProblem} Choose a file again, or turn on your microphone.` })
      else toast.success({ title: "You're live!", message: withFile ? `“${withFile.title}” is playing to your listeners.` : 'Your microphone is connected.' })
      setSource('mic')
      setFile(null)
      if (!coverSaved) toast.error({ title: 'The image was not saved', message: 'Your broadcast is live without a cover image.' })
      setTitle('')
      setDescription('')
      setCover(undefined)
      setMembersOnly(false)
    } catch (e) {
      toast.error({ title: 'Could not go live', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const end = async () => {
    setBusy(true)
    try {
      await endBroadcast(live?.id)
      toast.success({ title: 'Broadcast ended', message: `“${live?.name}” is now offline.${sending ? ' Your recording is saved in My channels and Replays.' : ''}` })
      navigate('/channels')
    } catch (e) {
      toast.error({ title: 'Could not end the broadcast', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const reconnect = async (withMic = true) => {
    if (!live?.broadcastId) return
    setBusy(true)
    try {
      await resumeBroadcast(live.broadcastId, { mic: withMic })
      if (withMic) toast.success({ title: 'Microphone reconnected', message: 'Your listeners can hear you again.' })
    } catch (e) {
      toast.error({ title: 'Could not reconnect', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const openMic = async () => {
    if (!live?.broadcastId) return
    setBusy(true)
    try {
      await turnOnMic(live.broadcastId)
      toast.success({ title: 'Microphone on', message: 'Your listeners hear you together with the file.' })
    } catch (e) {
      toast.error({ title: 'Could not turn on the microphone', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  if (!live) {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <h1 className="text-[26px] font-extrabold leading-tight">Broadcast studio</h1>
        <Card className="space-y-4">
          {channels.length === 0 ? (
            <>
              <p className="text-sm text-muted">You need a channel before you can go live.</p>
              <Link to="/channels"><Button variant="gold">Create a channel</Button></Link>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">Pick a channel and start broadcasting{source === 'file' ? ' a recorded file.' : '. Your browser will ask for microphone access.'}</p>
              {due && (
                <p role="status" className="rounded-md border border-brand-border bg-brand-tint px-3 py-2 text-sm">
                  <strong>Start “{due.title}”</strong>, scheduled for {formatTime(due.startsAt)}. It does not start by itself: press Go live. It leaves the schedule {SCHEDULE_WAIT_MIN} minutes after its time if you have not started.
                </p>
              )}
              <label className="block text-sm font-bold">
                Channel
                <select value={channelId} onChange={(e) => setPick(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
                  {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-bold">
                Show title
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. Morning Rise Africa — Ep. 120" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
              </label>
              <label className="block text-sm font-bold">
                Description <span className="font-normal text-muted">(optional)</span>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} rows={2} placeholder="What is this show about?" className="mt-1 w-full resize-none rounded-md border border-line bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
              </label>
              <div className="text-sm font-bold">
                Thumbnail <span className="font-normal text-muted">(optional)</span>
                <div className="mt-1 flex items-center gap-3">
                  <div className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-md border border-dashed border-line bg-surface text-xs font-normal text-muted">
                    {thumbnail ? <img src={thumbnail} alt="Thumbnail preview" className="size-full object-cover" /> : 'No image'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer rounded-md border border-line bg-white px-3 py-2 text-sm font-bold hover:bg-surface focus-within:outline-2 focus-within:outline-brand">
                      {thumbnail ? 'Change image' : 'Upload image'}
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readThumbnail(f).then(setCover).catch(() => toast.error({ title: 'Could not read the image', message: 'Try a different file.' })); e.target.value = '' }} />
                    </label>
                    {cover && <button type="button" onClick={() => setCover(undefined)} className="rounded-md px-3 py-2 text-sm font-bold text-live hover:bg-surface">Remove</button>}
                  </div>
                </div>
              </div>
              <label className="flex items-start gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-sm font-normal">
                <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={membersOnly} onChange={(e) => setMembersOnly(e.target.checked)} />
                <span><strong className="font-bold">Members only</strong><span className="block text-xs text-muted">Only {names[2]} members of the channel can come in. Its recording is kept for {names[1]} and {names[2]} members.</span></span>
              </label>
              {canPlayFiles && (
                <fieldset className="text-sm" data-source>
                  <legend className="font-bold">What goes on air</legend>
                  <div className="mt-1 grid gap-2 sm:grid-cols-2">
                    {([['mic', 'My microphone', 'You speak live.'], ['file', 'A recorded file', 'A file you uploaded plays; you steer it.']] as const).map(([value, label, hint]) => (
                      <label key={value} className={`flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2.5 font-normal ${source === value ? 'border-brand bg-brand-tint' : 'border-line bg-white hover:bg-surface'}`}>
                        <input type="radio" name="source" value={value} checked={source === value} onChange={() => setSource(value)} className="mt-0.5 size-4 accent-brand" />
                        <span><strong className="font-bold">{label}</strong><span className="block text-xs text-muted">{hint}</span></span>
                      </label>
                    ))}
                  </div>
                  {source === 'file' && (
                    <div className="mt-3 space-y-2">
                      <MediaLibrary selected={file?.id} onSelect={setFile} />
                      <p className="text-xs text-muted">{playsHere ? 'The file plays from this page: keep it open while the file is on air. Your microphone stays off until you turn it on in the studio.' : 'The file plays from Biko Radio, not from this device. Your microphone stays off until you turn it on in the studio, and the file keeps playing if you close this page.'}</p>
                    </div>
                  )}
                </fieldset>
              )}
              <Button className="w-full py-3" disabled={busy || (source === 'file' && canPlayFiles && !file)} onClick={() => void begin()} icon={<WavesIcon size={22} strokeWidth={2.4} />}>{source === 'file' && canPlayFiles ? (file ? 'Go live with this file' : 'Choose a file to go live') : 'Go live'}</Button>
            </>
          )}
        </Card>
      </div>
    )
  }

  const since = live.liveSince ? new Date(live.liveSince).getTime() : now
  const listening = mic.state === 'listening'

  if (!sending) {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[26px] font-extrabold leading-tight">Broadcast studio</h1>
          <Badge variant="live">ON AIR</Badge>
        </div>
        <Card className="space-y-4">
          <h2 className="text-xl font-extrabold">You are still on air on “{live.showTitle || live.name}”</h2>
          {on.play?.local ? (
            <p className="text-sm text-muted" data-file-stopped>“{on.play.title}” is on air but stopped: it plays from the page you went live on, and that page was closed or reloaded. Open the controls to continue it from here. With you away for 15 minutes, the broadcast ends by itself.</p>
          ) : on.play ? (
            <p className="text-sm text-muted">“{on.play.title}” is {on.play.playing ? 'playing to your listeners' : 'on air, paused'}. This page is not connected to your broadcast (the page was reloaded, or you went live somewhere else). Open the controls to steer the file from here. The broadcast stays on air while the file plays; with nothing playing and you away for 15 minutes, it ends by itself.</p>
          ) : (
            <p className="text-sm text-muted">This page is not sending your microphone (the page was reloaded, or you went live somewhere else). Reconnect it to keep broadcasting from here. A broadcast whose host stays away for 15 minutes ends by itself.</p>
          )}
          <div className="flex flex-wrap gap-3">
            {on.play && <Button disabled={busy} onClick={() => void reconnect(false)} icon={<Icon icon={faSliders} />}>Open the controls</Button>}
            <Button variant={on.play ? 'outline' : 'primary'} disabled={busy} onClick={() => void reconnect()} icon={<Icon icon={faPlug} />}>Reconnect microphone</Button>
            <Button variant="red" disabled={busy} onClick={() => void end()} icon={<Icon icon={faStop} />}>End broadcast</Button>
          </div>
        </Card>
      </div>
    )
  }
  const level = muted ? 0 : mic.level

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[26px] font-extrabold leading-tight">Broadcast studio</h1>
        <Badge variant="live">ON AIR</Badge>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23.5rem]">
        <div className="space-y-5">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                {live.thumbnail && <img src={live.thumbnail} alt="" className="h-20 w-32 shrink-0 rounded-md object-cover" />}
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted">You are live on</p>
                  <h2 className="truncate text-3xl font-extrabold leading-tight">{live.showTitle || live.name}</h2>
                  {live.showTitle && <p className="text-sm font-bold text-muted">{live.name}</p>}
                  {(live.showDescription || live.description) && <p className="mt-1 text-sm text-muted">{live.showDescription || live.description}</p>}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-widest text-muted">On air for</p>
                <p className="font-mono text-3xl font-extrabold tabular-nums text-live">{clock(now - since)}</p>
              </div>
            </div>

            {on.micOn ? (
              <div>
                <div className="mb-2 flex items-center justify-between text-sm font-bold">
                  <span>Microphone</span>
                  <span className={muted ? 'text-live' : listening ? 'text-green' : 'text-muted'}>
                    {muted ? 'Muted' : listening ? 'Connected' : mic.state === 'denied' ? 'Blocked' : 'Connecting…'}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-surface" role="meter" aria-label="Input level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}>
                  <div
                    className="h-full w-full transition-[clip-path] duration-75"
                    style={{
                      background: 'linear-gradient(90deg, var(--color-sky) 0%, var(--color-royal) 70%, var(--color-navy) 100%)',
                      clipPath: `inset(0 ${100 - Math.max(level, 0.02) * 100}% 0 0 round 9999px)`,
                    }}
                  />
                </div>
                {mic.state === 'denied' && <p className="mt-2 text-sm text-live">Microphone access was blocked. Allow it in your browser settings.</p>}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2.5" data-mic-off>
                <p className="text-sm"><strong className="font-bold">Your microphone is off.</strong> <span className="text-muted">{on.play?.playing ? 'Your listeners hear the recorded file.' : on.play ? 'The recorded file is not playing: your listeners hear nothing.' : 'Nothing is on air: play a file or turn on your microphone.'}</span></p>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void openMic()} icon={<MicStandIcon size={16} />}>Turn on microphone</Button>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {on.micOn && (
                <Button variant={muted ? 'danger' : 'outline'} onClick={() => { if (!setHostMicMuted(!muted)) toast.error({ title: 'Not connected', message: 'Check your connection and try again in a moment.' }) }} icon={muted ? <Icon icon={faMicrophoneSlash} /> : <MicStandIcon size={20} />}>
                  {muted ? 'Unmute microphone' : 'Mute microphone'}
                </Button>
              )}
              {canPlayFiles && !on.play && <Button variant="outline" onClick={() => setChoosing(true)} icon={<Icon icon={faFileAudio} />}>Play a recorded file</Button>}
              <Button variant="red" className="ml-auto" disabled={busy} onClick={() => void end()} icon={<Icon icon={faStop} />}>End broadcast</Button>
            </div>
          </Card>

          {on.play && <FileControls onAnother={() => setChoosing(true)} />}

          <section aria-label="Stats" className="grid gap-5 sm:grid-cols-3">
            <Card className="flex items-center gap-3">
              <Icon icon={faHeadphones} size={22} className="text-brand" />
              <div><p className="text-xl font-extrabold">{formatNumber(on.listeners)}</p><p className="text-sm text-muted">Listening now</p></div>
            </Card>
            <Card className="flex items-center gap-3">
              <Icon icon={faPhone} size={22} className="text-amber" />
              <div><p className="text-xl font-extrabold">{on.queue.length}</p><p className="text-sm text-muted">Callers waiting</p></div>
            </Card>
            <Card className="flex items-center gap-3">
              <Icon icon={faUsers} size={22} className="text-green" />
              <div><p className="text-xl font-extrabold">{formatNumber(live.followers)}</p><p className="text-sm text-muted">Followers</p></div>
            </Card>
          </section>

          <CallInPanel />
          <GoldMembers />
        </div>

        <LiveChat key={live.broadcastId} broadcast={live.broadcastId} channelName={live.showTitle || live.name} />
      </div>

      <Modal title="Your recorded files" description="The file you choose goes on air at once, in place of the one that is playing." open={choosing} onClose={() => setChoosing(false)} size="lg">
        <MediaLibrary
          chooseLabel="Put on air"
          onAir={on.play?.mediaId}
          onSelect={(f) => {
            if (!f) return
            if (!playFile(f.id)) return toast.error({ title: 'Not connected', message: 'Check your connection and try again in a moment.' })
            setChoosing(false)
          }}
        />
      </Modal>
    </div>
  )
}
