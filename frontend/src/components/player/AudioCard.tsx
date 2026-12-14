import { faHeadphones, faPlay } from '@fortawesome/free-solid-svg-icons'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import CoverPhoto from '../ui/CoverPhoto'
import Badge from '../ui/Badge'
import Icon from '../ui/Icon'
import { thumbGradient, type Tone } from '../ui/tone'

interface Props {
  to: string
  tone: Tone
  title: string
  host: string
  live?: boolean
  /** e.g. "1:24:00" (recordings only) */
  duration?: string
  /** right side of the footer line, e.g. date */
  meta?: ReactNode
  /** listeners / listens text */
  count: string
  /** cover image; the studio photo is used when there is none */
  image?: string
}

/** One audio in a list. A cover (photo + colour wash + the title) over the host and counts. Opens the audio page. */
export default function AudioCard({ to, tone, title, host, live, duration, meta, count, image }: Props) {
  return (
    <Link to={to} className="group block overflow-hidden rounded-lg border border-line bg-white shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      <div className={`relative isolate aspect-video overflow-hidden text-white ${thumbGradient[tone]}`}>
        <CoverPhoto tone={tone} seed={title} image={image} />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/20 to-black/10" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          {live ? <Badge variant="live">LIVE</Badge> : <Badge variant="popular">REPLAY</Badge>}
        </div>
        <span className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/95 text-brand shadow-md transition group-hover:scale-110">
          <Icon icon={faPlay} size={14} className="translate-x-px" />
        </span>
        {duration && <span className="absolute bottom-3 right-3 rounded bg-black/60 px-[7px] py-0.5 text-xs font-bold leading-none"><span className="sr-only">Duration </span>{duration}</span>}
        <h3 className="absolute inset-x-3 bottom-3 line-clamp-2 pr-14 text-lg font-extrabold leading-tight drop-shadow">{title}</h3>
      </div>
      <div className="p-3.5">
        <p className="truncate text-sm font-bold">{host}</p>
        <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><Icon icon={faHeadphones} size={11} />{count}</span>
          {meta}
        </p>
      </div>
    </Link>
  )
}
