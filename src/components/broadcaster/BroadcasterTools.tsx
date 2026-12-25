import { faGear, faHeadphones } from '@fortawesome/free-solid-svg-icons'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useShareShow } from '../../hooks/useShareShow'
import { endLive } from '../../services/api'
import { useUpcoming } from '../../services/notices'
import { useChannels } from '../../services/store'
import type { Show } from '../../types'
import { formatDayMonth, formatTime } from '../../utils/format'
import Card from '../ui/Card'
import { CalendarGridIcon, MicStandIcon, WavesIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import { useToast } from '../ui/useToast'
import MicTestModal from './MicTestModal'
import ScheduleShowModal from './ScheduleShowModal'

function Tool({ icon, title, sub, primary, onClick, disabled, className = '' }: { icon: ReactNode; title: string; sub: string; primary?: boolean; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${className} flex w-full items-center justify-center gap-3 rounded-md border px-2 py-2.5 text-center transition lg:justify-start lg:px-4 lg:text-left disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${primary ? 'btn-blue' : 'border-line bg-white hover:bg-surface'}`}
    >
      <span className={`shrink-0 max-lg:hidden ${primary ? '' : 'text-navy'}`}>{icon}</span>
      <span>
        <span className="block text-[15px] font-bold leading-tight">{title}</span>
        <span className={`block text-[13px] max-lg:hidden ${primary ? 'text-white/80' : 'text-muted'}`}>{sub}</span>
      </span>
    </button>
  )
}

export default function BroadcasterTools() {
  const [channels] = useChannels()
  const [micOpen, setMicOpen] = useState(false)
  const [schedOpen, setSchedOpen] = useState(false)
  const busy = false
  const toast = useToast()
  const navigate = useNavigate()

  const liveChannel = channels.find((c) => c.live)
  const channelId = channels[0]?.id ?? ''
  const upcoming = useUpcoming()?.filter((s) => s.mine) ?? []
  const [editing, setEditing] = useState<Show | null>(null)
  const share = useShareShow()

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
    // The studio asks for the show title and thumbnail, then starts the broadcast.
    navigate('/studio')
  }

  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <Icon icon={faGear} className="text-brand" size={22} />
        <h2 className="whitespace-nowrap text-xl font-extrabold">Broadcaster tools</h2>
      </div>
      <p className="mt-1 mb-3 text-sm text-muted">Everything you need to go live.</p>

      <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-1 lg:flex-col lg:[&>button]:flex-1">
        <Tool className="max-lg:order-1" primary icon={<Icon icon={faHeadphones} size={22} />} title="Open studio" sub="Enter your broadcast studio" onClick={() => navigate('/studio')} />
        <Tool className="max-lg:order-3 max-lg:border-brand max-lg:text-brand" icon={<MicStandIcon size={24} />} title="Test microphone" sub="Check your audio setup" onClick={() => setMicOpen(true)} />
        <Tool className="max-lg:order-2 max-lg:btn-blue" icon={<CalendarGridIcon size={24} />} title="Schedule show" sub="Plan for a future date" onClick={() => setSchedOpen(true)} />
        <Tool
          className="max-lg:order-4 max-lg:bg-white! max-lg:text-brand! max-lg:border-brand! max-lg:shadow-none!"
          primary
          icon={<WavesIcon size={28} strokeWidth={2.4} />}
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
          {upcoming[0].thumbnail && <img src={upcoming[0].thumbnail} alt="" className="mr-2 inline-block h-8 w-14 rounded object-cover align-middle" />}
          Next: <strong className="text-ink">{upcoming[0].title}</strong> · {formatDayMonth(upcoming[0].startsAt)}, {formatTime(upcoming[0].startsAt)}
          {' · '}<button type="button" className="font-bold text-brand hover:underline" onClick={() => setEditing(upcoming[0])}>Edit</button>
          {' · '}<button type="button" className="font-bold text-brand hover:underline" onClick={() => void share(upcoming[0])}>Share</button>
          {upcoming.length > 1 && <> · <Link to="/schedule" className="font-bold text-brand hover:underline">+{upcoming.length - 1} more</Link></>}
        </p>
      )}

      <MicTestModal open={micOpen} onClose={() => setMicOpen(false)} />

      <ScheduleShowModal open={schedOpen} onClose={() => setSchedOpen(false)} />
      {editing && <ScheduleShowModal key={editing.id} open edit={editing} onClose={() => setEditing(null)} />}
    </Card>
  )
}
