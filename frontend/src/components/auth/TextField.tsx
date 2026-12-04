import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { useId, useState, type InputHTMLAttributes } from 'react'
import Icon from '../ui/Icon'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string
  icon: IconDefinition
  value: string
  onChange: (v: string) => void
  error?: string
  /** adds a show / hide button */
  password?: boolean
  /** shown at the right of the label row, e.g. "Forgot password?" */
  aside?: React.ReactNode
}

export default function TextField({ label, icon, value, onChange, error, password, aside, className = '', ...rest }: Props) {
  const id = useId()
  const [shown, setShown] = useState(false)
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-bold">{label}</label>
        {aside}
      </div>
      <div className={`flex items-center gap-2 rounded-md border bg-white px-3 focus-within:ring-2 ${error ? 'border-live focus-within:ring-live/20' : 'border-line focus-within:border-brand focus-within:ring-brand/20'}`}>
        <Icon icon={icon} size={15} className="text-subtle" />
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          type={password && !shown ? 'password' : password ? 'text' : rest.type ?? 'text'}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className={`min-w-0 flex-1 bg-transparent py-2.5 text-[15px] outline-none placeholder:text-faint ${className}`}
          {...rest}
        />
        {password && (
          <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? 'Hide password' : 'Show password'} className="grid size-8 place-items-center rounded text-subtle hover:text-ink">
            <Icon icon={shown ? faEyeSlash : faEye} size={15} />
          </button>
        )}
      </div>
      {error && <p id={`${id}-err`} className="mt-1 text-[13px] text-live">{error}</p>}
    </div>
  )
}
