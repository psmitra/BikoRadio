import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { faCalendarDays, faGear, faHeadphones, faMicrophone, faTowerBroadcast } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { endLive, goLive } from '../../services/api'
import { useChannels, useSchedule } from '../../services/store'
import { formatWhen, isFuture } from '../../utils/dates'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import Modal from '../ui/Modal'
import { useToast } from '../ui/useToast'
import MicTestModal from './MicTestModal'
import ScheduleShowModal from './ScheduleShowModal'

function Tool({ icon, title, sub, primary, onClick, disabled }: { icon: IconDefinition; title: string; sub: string; primary?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-3 rounded-md border px-4 py-2.5 text-left transition disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${primary ? 'btn-blue' : 'border-line bg-white hover:bg-surface'}`}
    >
      <Icon icon={icon} size={20} className={primary ? '' : 'text-ink'} />
      <span>
        <span className="block text-[15px] font-bold leading-tight">{title}</span>
        <span className={`block text-[13px] ${primary ? 'text-white/80' : 'text-muted'}`}>{sub}</span>
      </span>
    </button>
  )
}

export default function BroadcasterTools() {
  const [channels] = useChannels()
  const [schedule] = useSchedule()
  const [micOpen, setMicOpen] = useState(false)
  const [schedOpen, setSchedOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const [selected, setSelected] = useState('')

  const liveChannel = channels.find((c) => c.live)
  const channelId = channels.some((c) => c.id === selected) ? selected : (channels[0]?.id ?? '')
  const upcoming = schedule.filter(isFuture).sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))

  const toggleLive = async () => {
    if (liveChannel) {
      await endLive()
      toast.success({ title: 'Broadcast ended', message: `“${liveChannel.name}” is now offline.` })
      return
    }
    if (!channelId) {
      toast.error({ title: 'No channel yet', message: 'Create a channel first, then you can go live.' })
      return
    }
    setBusy(true)
    try {
      await goLive(channelId)
      toast.success({ title: "You're live!", message: 'Your microphone is connected.' })
    } catch (e) {
      toast.error({ title: 'Could not go live', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <Icon icon={faGear} className="text-brand" size={22} />
        <h2 className="whitespace-nowrap text-xl font-extrabold">Broadcaster tools</h2>
        {/* With several channels, pick which one "Go live" uses. It sits in the title row so it adds no height. */}
        {channels.length > 1 && !liveChannel && (
          <select
            aria-label="Broadcast as"
            title="Broadcast as"
            className="ml-auto min-w-0 max-w-[7.25rem] truncate rounded-md border border-line bg-white px-2 py-1 text-xs font-bold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            value={channelId}
            onChange={(e) => setSelected(e.target.value)}
          >
            {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
      </div>
      <p className="mt-1 mb-3 text-sm text-muted">Everything you need to go live.</p>

      <div className="flex flex-1 flex-col gap-2 [&>button]:flex-1">
        <Tool primary icon={faHeadphones} title="Open studio" sub="Enter your broadcast studio" onClick={() => setStudioOpen(true)} />
        <Tool icon={faMicrophone} title="Test microphone" sub="Check your audio setup" onClick={() => setMicOpen(true)} />
        <Tool icon={faCalendarDays} title="Schedule show" sub="Plan for a future date" onClick={() => setSchedOpen(true)} />
        <Tool
          primary
          icon={faTowerBroadcast}
          title={liveChannel ? 'End broadcast' : 'Go live'}
          sub={liveChannel ? `Live as ${liveChannel.name}` : 'Start broadcasting now'}
          onClick={toggleLive}
          disabled={busy}
        />
      </div>

      {liveChannel && (
        <p className="mt-3 text-sm" role="status" title="Listeners will hear you once the streaming backend is connected.">
          <span className="font-bold text-live">● You are live</span>
          <span className="text-muted"> — microphone connected</span>
        </p>
      )}
      {upcoming[0] && (
        <p className="mt-3 text-sm text-muted">
          Next: <strong className="text-ink">{upcoming[0].title}</strong> · {formatWhen(upcoming[0])}
          {upcoming.length > 1 && <> · <Link to="/live" className="font-bold text-brand hover:underline">+{upcoming.length - 1} more</Link></>}
        </p>
      )}

      <MicTestModal open={micOpen} onClose={() => setMicOpen(false)} />

      <ScheduleShowModal open={schedOpen} onClose={() => setSchedOpen(false)} />

      <Modal title="Broadcast studio" open={studioOpen} onClose={() => setStudioOpen(false)}>
        <p className="text-sm text-muted">The studio (mixer, playlist, caller screening) needs the streaming backend and will be built in a later phase.</p>
      </Modal>
    </Card>
  )
}
