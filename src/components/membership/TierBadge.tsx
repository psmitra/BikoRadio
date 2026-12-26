import { faCrown } from '@fortawesome/free-solid-svg-icons'
import { useTierNames } from '../../services/tierNames'
import Icon from '../ui/Icon'

const tones = ['bg-[#f4e4d4] text-[#8a4b12]', 'bg-[#e7eaee] text-[#475261]', 'bg-[#fdf0c4] text-[#855d00]']

/** The supporter badge of a channel member: their tier's name beside a crown. Nothing for someone who is not a member. */
export default function TierBadge({ tier, className = '' }: { tier?: number; className?: string }) {
  const shown = tier === 1 || tier === 2 || tier === 3
  const names = useTierNames(shown)
  if (!shown) return null
  return (
    <span title={`${names[tier - 1]} member of this channel`} className={`inline-flex items-center gap-1 rounded px-1 py-px align-middle text-[10px] font-bold uppercase leading-[14px] ${tones[tier - 1]} ${className}`}>
      <Icon icon={faCrown} size={8} />
      {names[tier - 1]}
    </span>
  )
}
