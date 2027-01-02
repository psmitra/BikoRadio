import { Link } from 'react-router-dom'
import { channelPath } from '../ui/ChannelLink'
import { faCrown, faMicrophone, faPen, faPlay, faStop, faTrash, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useNow } from '../../hooks/useNow'
import { formatMoney } from '../../services/memberships'
import type { Channel } from '../../types'
import { channelStatus, hashIndex } from '../../utils/channels'
import { formatElapsed, formatNumber } from '../../utils/format'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import GradientThumb from '../ui/GradientThumb'
import { WavesIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import type { Tone } from '../ui/tone'

const CATEGORY_TONE: Record<string, Tone> = { Community: 'blue', Music: 'green', Talk: 'purple', News: 'navy', Education: 'gold', Faith: 'red' }
const FALLBACK_TONES: readonly Tone[] = ['blue', 'green', 'purple', 'navy', 'gold', 'red']

/** "LIVE · 1h 12m": the only part that re-renders every second. */
function LiveBadge({ since }: { since?: string }) {
  const now = useNow(1000)
  const elapsed = since ? now - new Date(since).getTime() : 0
  return <Badge variant="live">LIVE · {formatElapsed(elapsed)}</Badge>
}

interface Props {
  channel: Channel
  busy: boolean
  onToggleLive: () => void
  onEdit: () => void
  onDelete: () => void
  /** open the membership fees of this channel */
  onFees: () => void
}

export default function ChannelCard({ channel, busy, onToggleLive, onEdit, onDelete, onFees }: Props) {
  const status = channelStatus(channel)
  const tone = CATEGORY_TONE[channel.category] ?? FALLBACK_TONES[hashIndex(channel.id, FALLBACK_TONES.length)]

  return (
    <article className="relative flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm transition hover:shadow-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
      <GradientThumb
        tone={tone}
        seed={channel.name}
        image={channel.thumbnail}
        className="h-28"
        topLeft={status === 'live' ? <LiveBadge since={channel.liveSince} /> : <Badge variant="offline">OFFLINE</Badge>}
      >
        <WavesIcon size={44} strokeWidth={2.4} className="opacity-90" />
      </GradientThumb>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="break-words text-lg font-bold leading-tight"><Link to={channelPath(channel.id)} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand">{channel.name}</Link></h3>
        <p className="mt-0.5 text-[13px] text-muted">{channel.category} · {channel.language}</p>
        <p className="mt-3 min-h-10 break-words text-sm">{channel.description || <span className="text-muted">No description yet.</span>}</p>

        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><Icon icon={faUsers} size={12} />{formatNumber(channel.followers)} followers</span>
          <span className="inline-flex items-center gap-1.5"><Icon icon={faMicrophone} size={12} />{formatNumber(channel.shows)} shows</span>
          <span className="inline-flex items-center gap-1.5"><Icon icon={faCrown} size={12} />{channel.memberFrom == null ? 'Free channel' : channel.memberFrom === 0 ? 'Free membership' : channel.memberCurrency ? `Members from ${formatMoney(channel.memberFrom, channel.memberCurrency)}` : 'Paid membership'}</span>
        </p>

        <div className="relative z-10 mt-4 flex gap-2">
          <Button
            variant={status === 'live' ? 'red' : 'primary'}
            className="flex-1"
            disabled={busy}
            onClick={onToggleLive}
            icon={<Icon icon={status === 'live' ? faStop : faPlay} size={13} />}
          >
            {status === 'live' ? 'End broadcast' : 'Go live'}
          </Button>
          <Button variant="icon" aria-label={`Membership fees of ${channel.name}`} title="Membership fees" onClick={onFees} icon={<Icon icon={faCrown} size={14} />} />
          <Button variant="icon" aria-label={`Edit ${channel.name}`} onClick={onEdit} icon={<Icon icon={faPen} size={14} />} />
          <Button variant="iconDanger" aria-label={`Delete ${channel.name}`} onClick={onDelete} icon={<Icon icon={faTrash} size={14} />} />
        </div>
      </div>
    </article>
  )
}
