export interface PillOption<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  options: readonly PillOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Describes what the pills filter, e.g. "Filter shows by category". */
  label: string
  className?: string
}

/** Row of single-select pill buttons (All / Talk / Music …). */
export default function FilterPills<T extends string>({ options, value, onChange, label, className = '' }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-4 py-[7px] text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              active ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-surface'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
