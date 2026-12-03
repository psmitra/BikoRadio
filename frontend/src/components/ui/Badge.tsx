import type { ReactNode } from 'react'

export type BadgeVariant = 'live' | 'offline' | 'category' | 'popular'

const variants: Record<BadgeVariant, string> = {
  live: 'bg-live text-white text-[11px] font-extrabold tracking-wide',
  // sits on top of coloured thumbnails, so it is a translucent dark chip
  offline: 'bg-black/30 text-white text-xs font-bold',
  category: 'bg-brand-soft text-brand text-[11px] font-bold',
  popular: 'bg-gold text-ink text-[11px] font-bold',
}

interface Props {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

/** Small label: LIVE (with a pulsing dot), OFFLINE, a category tag, or MOST POPULAR / REPLAY · LATEST. */
export default function Badge({ variant = 'category', children, className = '' }: Props) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[5px] px-2 py-[3px] leading-none ${variants[variant]} ${className}`}>
      {variant === 'live' && <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-white" />}
      {children}
    </span>
  )
}
