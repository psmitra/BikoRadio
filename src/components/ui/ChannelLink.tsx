import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Where a channel's page and a host's page are. A host is addressed by id: names are not unique. */
export const channelPath = (id: string) => `/channel/${encodeURIComponent(id)}`
export const hostPath = (id: string) => `/host/${encodeURIComponent(id)}`

interface Props {
  /** nothing to link to without it: the text is shown plain */
  id?: string
  children: ReactNode
  className?: string
}

const look = 'rounded hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand'
// A card is often clickable as a whole: the link sits above that and keeps its click to itself.
const own = { onClick: (e: { stopPropagation: () => void }) => e.stopPropagation() }

/** A channel's name that opens the channel's page. On cards, this is where the name leads. */
export function ChannelLink({ id, children, className = '' }: Props) {
  if (!id) return <span className={className}>{children}</span>
  return <Link to={channelPath(id)} {...own} className={`relative z-10 ${look} ${className}`}>{children}</Link>
}

/** A host's name that opens the page with all their channels. */
export function HostLink({ id, children, className = '' }: Props) {
  if (!id) return <span className={className}>{children}</span>
  return <Link to={hostPath(id)} {...own} className={`relative z-10 ${look} ${className}`}>{children}</Link>
}
