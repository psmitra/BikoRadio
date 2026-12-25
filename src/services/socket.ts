// The one WebSocket to the backend (shared with every feature that needs realtime). It reconnects by itself; each
// connection gets a fresh short-lived ticket from /api/ws-ticket. Same logic as the calls app's socket.
import { backendFetch, socketUrl } from './backend'

export type ServerMessage = { t: string } & Record<string, unknown>
type Handler = (m: ServerMessage) => void

const handlers = new Set<Handler>()
let ws: WebSocket | null = null
let started = false
let retry = 0
let timer: ReturnType<typeof setTimeout> | undefined
let ready = false
/** the `ready` of the connection that is open now, for whoever starts listening after it arrived */
let hello: ServerMessage | null = null

function schedule() {
  retry = Math.min(retry + 1, 6)
  clearTimeout(timer)
  timer = setTimeout(() => void connect(), Math.min(15_000, 500 * 2 ** retry))
}

async function connect() {
  try {
    const res = await backendFetch('/api/ws-ticket') // a 401 sends the member through sign-in again
    if (!res.ok) throw new Error('ticket')
    const { ticket } = (await res.json()) as { ticket: string }
    const socket = new WebSocket(`${socketUrl()}?ticket=${encodeURIComponent(ticket)}`)
    ws = socket
    socket.onopen = () => {
      retry = 0
    }
    socket.onmessage = (ev) => {
      let m: ServerMessage
      try {
        m = JSON.parse(String(ev.data)) as ServerMessage
      } catch {
        return
      }
      if (m.t === 'ready') {
        ready = true
        hello = m
      }
      handlers.forEach((h) => h(m))
    }
    socket.onclose = () => {
      if (ws === socket) ws = null
      ready = false
      hello = null
      schedule()
    }
    socket.onerror = () => socket.close()
  } catch {
    schedule()
  }
}

/** Listen to everything the server sends (`ready` arrives after every (re)connect). Returns the "stop listening". */
export function onSocket(handler: Handler): () => void {
  handlers.add(handler)
  // The socket may be open already (another feature started it): this listener still learns who is signed in.
  const missed = hello
  if (missed) queueMicrotask(() => handlers.has(handler) && hello === missed && handler(missed))
  if (!started) {
    started = true
    void connect()
  }
  return () => void handlers.delete(handler)
}

/** False when the socket is not connected right now: say it again when `ready` arrives. */
export function sendSocket(message: { t: string } & Record<string, unknown>): boolean {
  if (!ready || ws?.readyState !== WebSocket.OPEN) return false
  ws.send(JSON.stringify(message))
  return true
}
