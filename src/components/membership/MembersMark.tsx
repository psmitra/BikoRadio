import { faCrown } from '@fortawesome/free-solid-svg-icons'
import Icon from '../ui/Icon'

/** The small "MEMBERS" mark on a show or recording that is for a channel's members. */
export default function MembersMark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-[5px] bg-white/95 px-2 py-[3px] text-[11px] font-extrabold uppercase leading-none tracking-wide text-ink ${className}`}>
      <Icon icon={faCrown} size={9} />Members
    </span>
  )
}
