import { faArrowDown } from '@fortawesome/free-solid-svg-icons'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { sendMessage } from '../../services/api'
import { useChat } from '../../services/store'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Card from '../ui/Card'
import { ChatBubbleIcon, ChatSolidIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'

const NEAR_BOTTOM_PX = 48

interface Props {
  /** Chat room (a channel id). Leave out for the general room used on Discover. */
  room?: string
  /** Shown as a red "live" badge next to the title. */
  channelName?: string
}

/** Pass `key={room}` from the parent when the room can change, so scroll state resets with it. */
export default function LiveChat({ room, channelName }: Props = {}) {
  const [messages] = useChat(room)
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
    if (atBottomRef.current || fresh.some((m) => m.user === 'You')) scrollToBottom(true)
    else setUnread((n) => n + fresh.length)
  }, [messages, scrollToBottom])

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
    if (!t) return
    setText('')
    await sendMessage('You', t, room)
  }

  const showJump = !atBottom

  return (
    <Card className="flex flex-col">
      <div className="flex items-center gap-2.5">
        <ChatBubbleIcon className="text-brand lg:hidden" size={26} />
        <ChatSolidIcon className="hidden text-navy lg:block" size={32} />
        <h2 className="text-[22px] font-extrabold lg:text-xl">Live chat</h2>
        {channelName && <Badge variant="live" className="ml-auto max-w-[55%] truncate"><span className="truncate">{channelName}</span></Badge>}
      </div>

      <p className="-mt-0.5 ml-9 text-base text-muted lg:hidden">Join the conversation.</p>

      {/* The list is absolutely positioned so its content never changes the card's height:
          the wrapper sets the size (and stretches with the row), the list scrolls inside it. */}
      <div className={`relative mt-3 min-h-44 flex-1 ${messages.length === 0 ? 'max-lg:hidden' : ''}`}>
        <div ref={listRef} onScroll={onScroll} className="absolute inset-0 space-y-2 overflow-y-auto rounded-md border border-line bg-field p-3 text-sm" aria-live="polite">
          <p className="text-muted">A respectful space for open conversation. Different people. Shared humanity.</p>
          {messages.map((m) => {
            const mine = m.user === 'You'
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <span className="text-xs text-muted">
                  {!mine && <span className="font-bold text-brand">{m.user} </span>}
                  {m.time}
                </span>
                <span className={`mt-0.5 max-w-[85%] break-words rounded-2xl px-3 py-1.5 ${mine ? 'rounded-br-sm bg-royal text-white' : 'rounded-bl-sm border border-line bg-white text-ink'}`}>
                  {m.text}
                </span>
              </div>
            )
          })}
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
          placeholder={typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches ? 'Type a message...' : 'Say something...'}
          aria-label="Chat message"
          maxLength={300}
          className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 text-sm placeholder:text-faint outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <Button type="submit" className="px-5">Send</Button>
      </form>
    </Card>
  )
}
