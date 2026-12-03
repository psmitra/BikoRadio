import { faCircleInfo } from '@fortawesome/free-solid-svg-icons'
import Icon from '../ui/Icon'

/** The "Screen callers before going on air" bar shown at the bottom of every page. */
export default function FooterNotice({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-md border border-brand-border bg-brand-soft px-4 py-3 text-sm ${className}`}>
      <Icon icon={faCircleInfo} className="shrink-0 text-brand" size={20} />
      <p>
        <strong>Screen callers before going on air.</strong>{' '}
        <span className="text-muted">Keep the conversation safe, respectful and on topic.</span>
      </p>
      <span className="ml-auto hidden text-xs text-muted sm:block">
        <span className="font-bold text-navy">Biko</span> <span className="font-bold text-brand">Radio</span>{' '}
        <span className="font-extrabold text-gold">—</span> Radio for a more connected world.
      </span>
    </div>
  )
}
