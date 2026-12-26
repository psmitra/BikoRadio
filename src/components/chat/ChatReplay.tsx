import { faArrowDown, faMicrophone } from '@fortawesome/free-solid-svg-icons'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReplayTimeline } from '../../services/api'
import { usePlatformUser } from '../../services/platformUser'
import { formatDuration } from '../../utils/format'
import Card from '../ui/Card'
import { ChatSolidIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import { ChatLine } from './LiveChat'

const NEAR_BOTTOM_PX = 48

interface Props {
  timeline: ReplayTimeline
  /** where the replay is now, in seconds */
  currentTime: number
  /** go to a moment of the replay (a line was pressed) */
  onSeek: (seconds: number) => void
}

/**
 * The chat of a finished show, played back with its replay: each line appears at the moment it was written, and
 * going back in the recording takes the later lines away again. Also says who was on air at that moment.
 * Nothing can be written: the show is over. Pressing a line goes to its moment.
 */
export default function ChatReplay({ timeline, currentTime, onSeek }: Props) {
  const me = usePlatformUser()
  const listRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)
  const [atBottom, setAtBottom] = useState(true)

  // how many lines have been written by now (the lines are in order of time)
  const count = useMemo(() => {
    let n = 0
    while (n < timeline.chat.length && timeline.chat[n].t <= currentTime) n++
    return n
  }, [timeline.chat, currentTime])
  const shown = useMemo(() => timeline.chat.slice(0, count), [timeline.chat, count])

  // who is on air at this moment
  const onAir = useMemo(() => {
    const now = new Map<string, string>()
    for (const a of timeline.air) {
      if (a.t > currentTime) break
      if (a.on) now.set(a.user.id, a.user.name)
      else now.delete(a.user.id)
    }
    return [...now.values()]
  }, [timeline.air, currentTime])

  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [])
  // follow the chat as it is played, unless the reader has scrolled up
  useEffect(() => {
    if (atBottomRef.current) scrollToBottom(false)
  }, [count, scrollToBottom])

  const onScroll = () => {
    const el = listRef.current
    if (!el) return
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX
    atBottomRef.current = near
    setAtBottom(near)
  }

  const left = timeline.chat.length - count
  return (
    <Card className="flex flex-col" data-chat-replay>
      <div className="flex items-center gap-2.5">
        <ChatSolidIcon className="shrink-0 text-navy" size={26} />
        <h2 className="text-lg font-extrabold sm:text-xl">Chat replay</h2>
        <span className="ml-auto text-xs text-muted" aria-label="Messages shown">{count} of {timeline.chat.length}</span>
      </div>

      {onAir.length > 0 && (
        <p data-on-air className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <Icon icon={faMicrophone} size={11} className="text-live" />
          On air with the host:
          {onAir.map((name) => <span key={name} className="rounded-full bg-live/10 px-2 py-0.5 font-bold text-ink">{name}</span>)}
        </p>
      )}

      <div className="relative mt-3 h-72 shrink-0">
        <div ref={listRef} onScroll={onScroll} className="absolute inset-0 space-y-2 overflow-y-auto rounded-md border border-line bg-field p-3 text-sm" aria-live="off">
          <p className="text-muted">
            {timeline.chat.length === 0 ? 'Nobody wrote in the chat during this show.' : 'What people wrote during the live show, at the moment they wrote it. Press a message to go to its moment.'}
          </p>
          {shown.map((m) => <ChatLine key={m.id} m={m} meId={me.id} stamp={formatDuration(m.t)} onPick={() => onSeek(m.t)} />)}
          {timeline.chat.length > 0 && left > 0 && count === 0 && <p className="text-xs text-faint">The first message comes at {formatDuration(timeline.chat[0].t)}.</p>}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label="Scroll to the latest messages"
            aria-hidden={atBottom}
            tabIndex={atBottom ? -1 : 0}
            className={`btn-blue inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-bold shadow-lg transition-[opacity,translate] duration-300 ease-out ${atBottom ? 'translate-y-6 opacity-0' : 'pointer-events-auto translate-y-0 opacity-100'}`}
          >
            <Icon icon={faArrowDown} size={13} />
            Latest
          </button>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">The show is over, so nothing can be written here.</p>
    </Card>
  )
}
