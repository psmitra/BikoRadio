import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons'
import Icon from './Icon'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder: string
  /** Accessible name; defaults to the placeholder. */
  label?: string
  className?: string
}

/** Search box with a leading magnifier icon. */
export default function SearchInput({ value, onChange, placeholder, label, className = '' }: Props) {
  return (
    <div className={`relative ${className}`}>
      <Icon icon={faMagnifyingGlass} size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="h-[42px] w-full rounded-md border border-line bg-white pl-10 pr-3.5 text-sm text-ink outline-none placeholder:text-subtle focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
    </div>
  )
}
