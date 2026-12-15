import { faChevronDown } from '@fortawesome/free-solid-svg-icons'
import Icon from './Icon'

interface Option<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  value: T
  onChange: (value: T) => void
  options: readonly Option<T>[]
  /** Accessible name, e.g. "Sort replays". */
  label: string
  className?: string
}

/** Styled native <select> (keeps keyboard and screen-reader behaviour). */
export default function SelectBox<T extends string>({ value, onChange, options, label, className = '' }: Props<T>) {
  return (
    <div className={`relative ${className}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label={label}
        className="h-[42px] w-full cursor-pointer appearance-none rounded-md border border-line bg-white pl-4 pr-10 text-sm font-bold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <Icon icon={faChevronDown} size={12} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink" />
    </div>
  )
}
