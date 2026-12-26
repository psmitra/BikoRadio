import { faCrown } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { backendJson } from '../../services/backend'
import Icon from '../ui/Icon'

// The admin names the tiers; until the names are loaded (or when they cannot be), the usual ones are shown.
let names = ['Bronze', 'Silver', 'Gold']
let asked: Promise<void> | null = null
const listeners = new Set<() => void>()
const load = () =>
  (asked ??= backendJson<{ tiers: Array<{ tier: number; name: string }> }>('/api/radio/membership/tiers')
    .then((res) => {
      names = [1, 2, 3].map((t, i) => res.tiers.find((x) => x.tier === t)?.name || names[i])
      listeners.forEach((l) => l())
    })
    .catch(() => {
      asked = null // asked again by the next badge
    }))

const tones = ['bg-[#f4e4d4] text-[#8a4b12]', 'bg-[#e7eaee] text-[#475261]', 'bg-[#fdf0c4] text-[#855d00]']

/** The supporter badge of a channel member: their tier's name beside a crown. Nothing for someone who is not a member. */
export default function TierBadge({ tier, className = '' }: { tier?: number; className?: string }) {
  const [, redraw] = useState(0)
  const shown = tier === 1 || tier === 2 || tier === 3
  useEffect(() => {
    if (!shown) return
    const l = () => redraw((n) => n + 1)
    listeners.add(l)
    void load()
    return () => void listeners.delete(l)
  }, [shown])
  if (!shown) return null
  return (
    <span title={`${names[tier - 1]} member of this channel`} className={`inline-flex items-center gap-1 rounded px-1 py-px align-middle text-[10px] font-bold uppercase leading-[14px] ${tones[tier - 1]} ${className}`}>
      <Icon icon={faCrown} size={8} />
      {names[tier - 1]}
    </span>
  )
}
