import { faXmark } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChatSolidIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import LiveChat, { useBroadcastChat } from './LiveChat'

interface Props {
  broadcast?: string
  channelName?: string
}

/** Phone / tablet chat: a floating "Chat" button that opens a bottom sheet with the messages and the message box. */
export default function ChatSheet({ broadcast, channelName }: Props) {
  const [open, setOpen] = useState(false)
  const { messages } = useBroadcastChat(broadcast)
  const seen = useRef(messages.length)
  const unread = open ? 0 : Math.max(0, messages.length - seen.current)

  useEffect(() => {
    if (open) seen.current = messages.length
  }, [open, messages.length])

  // Esc closes it, and the page behind does not scroll while it is open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={unread > 0 ? `Open live chat, ${unread} new` : 'Open live chat'}
        className="btn-blue fixed bottom-20 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-extrabold shadow-xl"
      >
        <ChatSolidIcon size={20} />
        Chat
        {unread > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-live px-1.5 text-xs leading-5">{unread}</span>}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[60] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Live chat">
          <button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
          <div className="relative flex h-[75dvh] flex-col rounded-t-2xl bg-white shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
              <ChatSolidIcon className="text-navy" size={22} />
              <h2 className="text-lg font-extrabold">Live chat</h2>
              {channelName && <span className="ml-1 min-w-0 truncate text-sm text-muted">{channelName}</span>}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="ml-auto grid size-9 place-items-center rounded-md text-muted hover:bg-surface">
                <Icon icon={faXmark} size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 p-3">
              <LiveChat bare broadcast={broadcast} channelName={channelName} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
