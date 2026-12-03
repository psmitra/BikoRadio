import type { ReactNode } from 'react'
import { thumbGradient, type Tone } from './tone'

interface Props {
  tone?: Tone
  /** Centred content, usually an icon or a play button. */
  children?: ReactNode
  /** Duration chip in the bottom-right corner, e.g. "58:12". */
  duration?: string
  /** Badge or chip pinned to the top-left corner (LIVE / OFFLINE). */
  topLeft?: ReactNode
  /** Chip pinned to the top-right corner (listener count). */
  topRight?: ReactNode
  /** Sets the size, e.g. "h-24" or "aspect-video". */
  className?: string
}

/** Coloured gradient thumbnail with optional corner overlays. Purely decorative; text overlays stay readable. */
export default function GradientThumb({ tone = 'blue', children, duration, topLeft, topRight, className = 'h-32' }: Props) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden text-white ${thumbGradient[tone]} ${className}`}>
      {children}
      {topLeft && <div className="absolute left-3 top-3">{topLeft}</div>}
      {topRight && <div className="absolute right-3 top-3">{topRight}</div>}
      {duration && (
        <span className="absolute bottom-2.5 right-2.5 rounded bg-black/60 px-[7px] py-0.5 text-xs font-bold leading-none">
          <span className="sr-only">Duration </span>
          {duration}
        </span>
      )}
    </div>
  )
}
