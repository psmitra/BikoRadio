import { faCrown, faHeadphones, faLock, faPlay } from '@fortawesome/free-solid-svg-icons'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChannelLink } from '../ui/ChannelLink'
import CoverPhoto from '../ui/CoverPhoto'
import Badge from '../ui/Badge'
import Icon from '../ui/Icon'
import SaveButton from '../ui/SaveButton'
import { thumbGradient, type Tone } from '../ui/tone'

interface Props {
  to: string
  tone: Tone
  title: string
  /** the line under the cover: the channel's name (or what to say instead) */
  host: string
  /** the channel it was on: the line under the cover opens that channel's page */
  channelId?: string
  live?: boolean
  /** e.g. "1:24:00" (recordings only) */
  duration?: string
  /** right side of the footer line, e.g. date */
  meta?: ReactNode
  /** listeners / listens text */
  count: string
  /** cover image; the studio photo is used when there is none */
  image?: string
  /** the broadcast's id: shows the bookmark that saves it to Watch later */
  saveId?: string
  /** a recording kept for members: 'open' when you can play it, 'locked' when you cannot */
  members?: 'open' | 'locked'
}

/**
 * One audio in a list. A cover (photo + colour wash + the title) over the channel and counts. The card opens the
 * audio; the channel's name opens the channel's page.
 */
export default function AudioCard({ to, tone, title, host, channelId, live, duration, meta, count, image, saveId, members }: Props) {
  return (
    <article className="group relative block overflow-hidden rounded-lg border border-line bg-white shadow-sm transition hover:shadow-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
      <div className={`relative isolate aspect-video overflow-hidden text-white ${thumbGradient[tone]}`}>
        <CoverPhoto tone={tone} seed={title} image={image} />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/20 to-black/10" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          {live ? <Badge variant="live">LIVE</Badge> : <Badge variant="popular">REPLAY</Badge>}
          {members && <Badge variant="category" className="bg-white/95! text-ink!"><Icon icon={faCrown} size={9} />MEMBERS</Badge>}
        </div>
        <span className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/95 text-brand shadow-md transition group-hover:scale-110">
          <Icon icon={members === 'locked' ? faLock : faPlay} size={14} className={members === 'locked' ? '' : 'translate-x-px'} />
        </span>
        {duration && <span className="absolute bottom-3 right-3 rounded bg-black/60 px-[7px] py-0.5 text-xs font-bold leading-none"><span className="sr-only">Duration </span>{duration}</span>}
        <h3 className="absolute inset-x-3 bottom-3 line-clamp-2 pr-14 text-lg font-extrabold leading-tight drop-shadow">
          <Link to={to} className="outline-none">{title}</Link>
        </h3>
      </div>
      {/* covers the whole card, so a click anywhere opens the audio (the title above is the link people tab to) */}
      <Link to={to} aria-hidden="true" tabIndex={-1} className="absolute inset-0 z-[1]" />
      <div className="p-3.5">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-sm font-bold"><ChannelLink id={channelId}>{host}</ChannelLink></p>
          {saveId && <SaveButton id={saveId} title={title} className="-mr-1" />}
        </div>
        <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><Icon icon={faHeadphones} size={11} />{count}</span>
          {meta}
        </p>
      </div>
    </article>
  )
}
