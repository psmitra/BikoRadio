interface Props {
  /** 0 to 100 */
  value: number
  /** Accessible name, e.g. "Morning Rise Africa, 41 minutes left". */
  label: string
  size?: 'sm' | 'md'
  className?: string
}

const sizes = { sm: 'h-1', md: 'h-[5px]' }

/** Thin progress track with the brand blue gradient fill. */
export default function ProgressBar({ value, label, size = 'md', className = '' }: Props) {
  const pct = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`w-full overflow-hidden rounded-full bg-line-soft ${sizes[size]} ${className}`}
    >
      <div className="h-full rounded-full bg-linear-to-r from-sky to-blue-deep" style={{ width: `${pct}%` }} />
    </div>
  )
}
