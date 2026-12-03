import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import type { ReactNode } from 'react'
import Icon from './Icon'

interface Props {
  icon: IconDefinition
  title: string
  message?: string
  /** A button or link, e.g. "Clear filters" or "Try again". */
  action?: ReactNode
  /** error = something failed; empty = nothing to show */
  tone?: 'empty' | 'error'
  className?: string
}

/** Centred message for "nothing here" and "something went wrong". */
export default function EmptyState({ icon, title, message, action, tone = 'empty', className = '' }: Props) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex flex-col items-center px-4 py-10 text-center ${className}`}>
      <span aria-hidden="true" className={`grid size-12 place-items-center rounded-full ${tone === 'error' ? 'bg-live-soft text-live' : 'bg-brand-tint text-brand'}`}>
        <Icon icon={icon} size={20} />
      </span>
      <p className="mt-3 font-bold">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
