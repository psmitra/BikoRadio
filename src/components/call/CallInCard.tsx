import { faMicrophone, faMicrophoneSlash, faPhone, faRightFromBracket, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { leaveQueueOrAir, muteMyself, requestToSpeak, useLive } from '../../services/live'
import MicTestModal from '../broadcaster/MicTestModal'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import { useToast } from '../ui/useToast'

/**
 * A listener's side of the call-in: ask the host to join, wait (or cancel), and once the host lets you on air, speak
 * when the host has unmuted you. The host decides; this card only shows where you stand and sends your choices.
 * Without `broadcast` it is about whichever live show you are listening to.
 */
export default function CallInCard({ broadcast, hostName }: { broadcast?: string; hostName?: string }) {
  const toast = useToast()
  const live = useLive()
  const [micOpen, setMicOpen] = useState(false)

  const here = !!live.broadcast && !live.hosting && (broadcast === undefined || live.broadcast === broadcast)
  const you = here ? live.you : { status: 'idle' as const, muted: false, hostMuted: false }
  const speakers = here ? live.speakers : []
  const offline = () => toast.error({ title: 'Not connected', message: 'Check your connection and try again in a moment.' })

  const ask = () => {
    if (!here && broadcast === undefined) toast.error({ title: 'Listen to a live show first', message: 'Start a live show, then ask its host to join.' })
    else if (!here || !requestToSpeak()) offline()
  }
  const leave = () => {
    if (!leaveQueueOrAir()) offline()
  }
  const toggleMute = () => {
    if (!muteMyself(!you.muted)) offline()
  }

  const text =
    you.status === 'queued'
      ? you.priority
        ? 'You asked to join. Your membership puts you ahead in the queue. Waiting for the host to let you on air…'
        : 'You asked to join. Waiting for the host to let you on air…'
      : you.hostMuted
        ? 'You are on air, muted by the host. You can speak when the host unmutes you.'
        : you.muted
          ? 'You are on air with your microphone muted.'
          : 'You are on air. Everyone listening can hear you.'
  const tone = you.status === 'queued' ? 'bg-gold animate-pulse' : you.muted ? 'bg-amber' : 'bg-live'

  return (
    <Card className="flex flex-col border-brand-border/60 bg-brand-tint">
      <div className="flex items-center gap-2.5">
        <Icon icon={faPhone} className="shrink-0 text-brand" size={22} />
        <h2 className="text-lg font-extrabold sm:text-xl">Call in to the show</h2>
      </div>
      <p className="mt-1 text-sm text-muted">Be part of the conversation. Ask a question or add your voice.</p>

      {you.status !== 'idle' ? (
        <div className="mt-3 space-y-3">
          <p role="status" className="flex items-center gap-2.5 rounded-lg border border-line bg-white px-3 py-2.5 text-sm font-bold">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${tone}`} />
            {text}
          </p>
          {you.status === 'onAir' && (
            <Button variant={you.muted ? 'outline' : 'primary'} className="w-full" onClick={toggleMute} disabled={you.hostMuted} icon={<Icon icon={you.muted ? faMicrophoneSlash : faMicrophone} />}>
              {you.hostMuted ? 'Muted by the host' : you.muted ? 'Unmute my microphone' : 'Mute my microphone'}
            </Button>
          )}
          <Button variant="danger" className="w-full" onClick={leave} icon={<Icon icon={faRightFromBracket} />}>
            {you.status === 'onAir' ? 'Leave the air' : 'Cancel request'}
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-2.5 min-[480px]:flex-row xl:flex-col">
          <Button className="min-[480px]:flex-1 xl:flex-none" onClick={ask} icon={<Icon icon={faUsers} />}>
            Request to join
          </Button>
          <Button variant="outline" className="min-[480px]:flex-1 xl:flex-none" onClick={() => setMicOpen(true)} icon={<Icon icon={faMicrophone} />}>
            Test microphone
          </Button>
        </div>
      )}
      {you.status === 'idle' && <p className="mt-2.5 text-center text-[13px] text-muted xl:text-left" role="status">The host decides who goes on air and when you can speak.</p>}

      {here && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">On air now</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Who is on air and whose microphone is muted">
            {[{ id: 'host', name: hostName ? `${hostName} (host)` : 'Host', muted: live.micMuted, away: false }, ...speakers].map((s) => (
              <li key={s.id} className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[13px] font-bold ${s.away ? 'opacity-60' : ''}`}>
                <Icon icon={s.muted ? faMicrophoneSlash : faMicrophone} size={11} className={s.muted ? 'text-live' : 'text-green'} />
                {s.name}
                <span className={`font-normal ${s.muted ? 'text-live' : 'text-muted'}`}>{s.away ? 'reconnecting' : s.muted ? 'muted' : 'speaking'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <MicTestModal open={micOpen} onClose={() => setMicOpen(false)} />
    </Card>
  )
}
