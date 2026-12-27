import TierBadge from '../membership/TierBadge'
import { faArrowDown, faStar } from '@fortawesome/free-solid-svg-icons'
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { sendChat, useLive, type ChatEntry } from '../../services/live'
import { usePlatformUser } from '../../services/platformUser'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Card from '../ui/Card'
import { ChatSolidIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import { inZone } from '../../utils/zone'

const NEAR_BOTTOM_PX = 48

const NONE: ChatEntry[] = []
const clock = (at: string) => new Date(at).toLocaleTimeString([], inZone({ hour: '2-digit', minute: '2-digit' }))

/**
 * The chat you can see for a broadcast (pass its id), or, without one, for the live show you are in right now
 * (listening to, on air in, or hosting). A chat belongs to one live broadcast: only the people in it read and write
 * it, and there is none when you are not in a live show.
 */
export function useBroadcastChat(broadcast?: string) {
  const live = useLive()
  const open = !!live.broadcast && !live.ended && (broadcast === undefined || live.broadcast === broadcast)
  return { open, messages: open ? live.chat : NONE }
}

/**
 * One line of a chat: a message with who wrote it (and their badges), or the host's shout-out. The live chat and the
 * chat replay of a finished show both draw their lines with this, so they look the same.
 * `stamp`: shown in place of the time of day (a replay shows the moment in the recording). `onPick`: the line can be pressed.
 */
export function ChatLine({ m, meId, stamp, onPick }: { m: ChatEntry; meId: string; stamp?: string; onPick?: () => void }) {
  const mine = m.user.id === meId
  const when = stamp ?? clock(m.at)
  const pick = onPick ? { onClick: onPick, role: 'button' as const, tabIndex: 0, title: 'Go to this moment', onKeyDown: (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick()) } : {}
  if (m.shoutout) {
    return (
      <p data-shoutout {...pick} className={`rounded-lg border border-gold bg-gold/15 px-3 py-2 text-center font-bold text-ink ${onPick ? 'cursor-pointer' : ''}`}>
        <Icon icon={faStar} size={12} className="mr-1.5 text-gold" />
        {m.shoutout.id === meId ? 'Shout-out to you!' : `Shout-out to ${m.shoutout.name}`}
        <span className="block text-xs font-normal text-muted">from the host · {when}</span>
      </p>
    )
  }
  return (
    <div {...pick} className={`flex flex-col ${mine ? 'items-end' : 'items-start'} ${onPick ? 'cursor-pointer' : ''}`}>
      <span className="text-xs text-muted">
        {!mine && <span className="font-bold text-brand">{m.user.name} </span>}
        {m.host && <span className="mr-1 rounded bg-live px-1 py-px text-[10px] font-bold uppercase text-white">Host</span>}
        <TierBadge tier={m.tier} className="mr-1" />
        {when}
      </span>
      <span className={`mt-0.5 max-w-[85%] break-words rounded-2xl px-3 py-1.5 ${mine ? 'rounded-br-sm bg-royal text-white' : 'rounded-bl-sm border border-line bg-white text-ink'}`}>
        {m.text}
      </span>
    </div>
  )
}

interface Props {
  /** The live broadcast this chat belongs to. Leave out for "the live show I am in now". */
  broadcast?: string
  /** Shown as a red "live" badge next to the title. */
  channelName?: string
  /** no card or heading: fills its parent (used inside the phone chat sheet) */
  bare?: boolean
}

/** Pass `key={broadcast}` from the parent when the broadcast can change, so scroll state resets with it. */
export default function LiveChat({ broadcast, channelName, bare = false }: Props = {}) {
  const { open, messages } = useBroadcastChat(broadcast)
  const me = usePlatformUser()
  const [text, setText] = useState('')
  const [atBottom, setAtBottom] = useState(true)
  const [unread, setUnread] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)
  const seenCount = useRef(messages.length)

  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [])

  // Start at the newest message.
  useEffect(() => scrollToBottom(false), [scrollToBottom])

  // New messages: follow them if you're at the bottom (or wrote them); otherwise count them.
  useEffect(() => {
    const fresh = messages.slice(seenCount.current)
    seenCount.current = messages.length
    if (fresh.length === 0) return
    if (atBottomRef.current || fresh.some((m) => m.user.id === me.id)) scrollToBottom(true)
    else setUnread((n) => n + fresh.length)
  }, [messages, scrollToBottom, me.id])

  const onScroll = () => {
    const el = listRef.current
    if (!el) return
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX
    atBottomRef.current = near
    setAtBottom(near)
    if (near) setUnread(0)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t || !open) return
    if (sendChat(t)) setText('') // not connected: the text stays so it can be sent again
  }

  const showJump = !atBottom

  const Root = bare ? 'div' : Card
  return (
    <Root className={bare ? 'flex h-full min-h-0 flex-col' : 'flex flex-col'}>
      <div className={bare ? 'hidden' : 'flex items-center gap-2.5'}>
        <ChatSolidIcon className="shrink-0 text-navy" size={26} />
        <h2 className="text-lg font-extrabold sm:text-xl">Live chat</h2>
        {channelName && <Badge variant="live" className="ml-auto max-w-[55%] truncate"><span className="truncate">{channelName}</span></Badge>}
      </div>

      {/* The list is absolutely positioned so its content never changes the card's height:
          the wrapper sets the size (and stretches with the row), the list scrolls inside it. */}
      <div className={bare ? 'relative min-h-0 flex-1' : 'relative mt-3 h-56 shrink-0 xl:h-auto xl:min-h-44 xl:flex-1 xl:shrink'}>
        <div ref={listRef} onScroll={onScroll} className="absolute inset-0 space-y-2 overflow-y-auto rounded-md border border-line bg-field p-3 text-sm" aria-live="polite">
          <p className="text-muted">{open ? 'A respectful space for open conversation. Different people. Shared humanity.' : 'The chat belongs to a live show. Join one to read and write with the people in it.'}</p>
          {messages.map((m) => <ChatLine key={m.id} m={m} meId={me.id} />)}
        </div>

        {/* Slides up from the bottom edge when you've scrolled away from the newest messages. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <button
            type="button"
            onClick={() => {
              scrollToBottom(true)
              setUnread(0)
            }}
            aria-label={unread > 0 ? `Scroll to latest messages, ${unread} new` : 'Scroll to latest messages'}
            aria-hidden={!showJump}
            tabIndex={showJump ? 0 : -1}
            className={`btn-blue inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-bold shadow-lg transition-[opacity,translate] duration-300 ease-out ${
              showJump ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
            }`}
          >
            <Icon icon={faArrowDown} size={13} />
            {unread > 0 ? `${unread} new` : 'Latest'}
          </button>
        </div>
      </div>

      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={open ? 'Say something...' : 'Join a live show to chat'}
          disabled={!open}
          aria-label="Chat message"
          maxLength={500}
          className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 text-sm placeholder:text-faint outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <Button type="submit" className="px-5" disabled={!open}>Send</Button>
      </form>
    </Root>
  )
}
