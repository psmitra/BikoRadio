import TierBadge from '../membership/TierBadge'
import { faMicrophone, faMicrophoneSlash, faPhone, faUserMinus, faUserPlus, faVolumeHigh, faVolumeXmark, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { declineRequest, letOnAir, muteSpeaker, removeSpeaker, setGuestVolume, useLive, type Person } from '../../services/live'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import { inZone } from '../../utils/zone'

function Face({ person }: { person: Person }) {
  const [ok, setOk] = useState(true)
  return person.image && ok ? (
    <img src={person.image} alt="" onError={() => setOk(false)} className="size-9 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-extrabold text-brand">{person.name.slice(0, 1).toUpperCase()}</span>
  )
}

/**
 * The host's side of the call-in, in the studio: who asked to join (let in one, several at once, or decline) and who
 * is on air (mute, unmute, remove). The number of places is set in the main platform's admin.
 */
export default function CallInPanel() {
  const live = useLive()
  const [picked, setPicked] = useState<string[]>([])

  const free = Math.max(0, live.max - live.speakers.length)
  const chosen = picked.filter((id) => live.queue.some((q) => q.id === id))
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const letIn = (ids: string[]) => {
    if (letOnAir(ids)) setPicked((p) => p.filter((id) => !ids.includes(id)))
  }

  return (
    <Card className="space-y-5">
      <section aria-label="Requests to join" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Icon icon={faPhone} className="text-brand" size={18} />
          <h2 className="text-lg font-extrabold">Requests to join</h2>
          {live.queue.length > 0 && <Badge variant="popular">{live.queue.length} waiting</Badge>}
          {chosen.length > 0 && (
            <Button size="sm" className="ml-auto" disabled={chosen.length > free} onClick={() => letIn(chosen)} icon={<Icon icon={faUserPlus} size={12} />}>
              Let in selected ({chosen.length})
            </Button>
          )}
        </div>
        {live.queue.length === 0 ? (
          <p className="text-sm text-muted">Nobody is waiting. Listeners ask with “Request to join” on your show's page.</p>
        ) : (
          <>
            {free === 0 && <p className="text-sm font-bold text-live">All {live.max} places are taken. Remove someone to let another person in.</p>}
            {free > 0 && chosen.length > free && <p className="text-sm font-bold text-live">Only {free} {free === 1 ? 'place is' : 'places are'} free.</p>}
            <ul className="divide-y divide-line-soft">
              {live.queue.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input type="checkbox" checked={picked.includes(q.id)} onChange={() => toggle(q.id)} className="size-4 accent-[var(--color-brand)]" aria-label={`Select ${q.name}`} />
                    <Face person={q} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5"><span className="truncate text-sm font-bold">{q.name}</span><TierBadge tier={q.tier} /></span>
                      <span className="block text-xs text-muted">{q.tier ? 'member, ahead in the queue · ' : ''}asked at {new Date(q.since).toLocaleTimeString([], inZone({ hour: '2-digit', minute: '2-digit' }))}</span>
                    </span>
                  </label>
                  <Button size="sm" disabled={free === 0} onClick={() => letIn([q.id])} icon={<Icon icon={faUserPlus} size={12} />}>Let in</Button>
                  <Button size="sm" variant="outline" onClick={() => declineRequest(q.id)} icon={<Icon icon={faXmark} size={12} />}>Decline</Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-label="On air" className="space-y-3 border-t border-line-soft pt-5">
        <div className="flex items-center gap-2.5">
          <Icon icon={faMicrophone} className="text-green" size={18} />
          <h2 className="text-lg font-extrabold">On air with you</h2>
          <span className="ml-auto text-sm font-bold tabular-nums text-muted">{live.speakers.length} / {live.max}</span>
        </div>
        {live.speakers.length === 0 ? (
          <p className="text-sm text-muted">Only you are on air. People you let in join muted: unmute them when it is their turn to speak.</p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {live.speakers.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <Face person={s} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{s.name}</span>
                  <span className={`block text-xs font-bold ${s.muted ? 'text-muted' : 'text-green'}`}>{s.away ? 'Reconnecting… ' : ''}{s.hostMuted ? 'Muted by you' : s.muted ? 'Muted themself' : 'Can speak'}</span>
                </span>
<label className="flex items-center gap-1.5 text-muted" title={`How loud you hear ${s.name}. Listeners are not affected.`}>
                  <Icon icon={(live.guestVolumes[s.id] ?? 1) === 0 ? faVolumeXmark : faVolumeHigh} size={13} />
                  <input type="range" min={0} max={1} step={0.05} value={live.guestVolumes[s.id] ?? 1} onChange={(e) => setGuestVolume(s.id, Number(e.target.value))} aria-label={`Volume of ${s.name} for you`} className="h-1 w-20 cursor-pointer accent-current" />
                </label>
                <Button size="sm" variant={s.hostMuted ? 'primary' : 'outline'} onClick={() => muteSpeaker(s.id, !s.hostMuted)} icon={<Icon icon={s.hostMuted ? faMicrophone : faMicrophoneSlash} size={12} />}>
                  {s.hostMuted ? 'Unmute' : 'Mute'}
                </Button>
                <Button size="sm" variant="danger" onClick={() => removeSpeaker(s.id)} icon={<Icon icon={faUserMinus} size={12} />}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  )
}
