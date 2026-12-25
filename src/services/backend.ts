// The backend (sign-in, and later everything else) is a separate site: api.comm.sumduma.com when live.
// Every request goes there with the session cookie, which the backend set when the user signed in.
import { goToSignIn } from './auth'

// Without VITE_BACKEND_URL: the backend on this machine in development, the live one in a build.
const BASE = (import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? 'http://localhost:4000' : 'https://api.comm.sumduma.com')).replace(/\/+$/, '')

/** The address of a backend path such as `/api/auth/session`. */
export const backendUrl = (path: string) => `${BASE}${path}`

/**
 * `fetch` on the backend as the signed-in user. When the backend says the session has ended (401) the user is
 * sent through sign-in again and the response is still returned, so callers can stop quietly.
 */
export async function backendFetch(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(backendUrl(path), { credentials: 'include', cache: 'no-store', ...init })
  if (res.status === 401) goToSignIn()
  return res
}

/** A refusal from the backend: `message` is for the member, `fields` says which inputs are wrong. */
export class BackendProblem extends Error {
  readonly fields: Partial<Record<string, string>>
  readonly status: number
  constructor(message: string, fields: Partial<Record<string, string>> = {}, status = 0) {
    super(message)
    this.fields = fields
    this.status = status
  }
}

/** Call the backend and read its JSON answer; anything but a success is thrown as a BackendProblem. */
export async function backendJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await backendFetch(path, init)
  const body = (await res.json().catch(() => null)) as (T & { message?: string; errors?: Record<string, string[]> }) | null
  if (!res.ok || body === null) {
    const fields = Object.fromEntries(Object.entries(body?.errors ?? {}).map(([k, v]) => [k, v[0]]))
    throw new BackendProblem(body?.message || 'Something went wrong. Please try again.', fields, res.status)
  }
  return body
}

/** `backendJson(path, send('POST', data))` */
export const send = (method: string, data?: unknown): RequestInit => ({
  method,
  ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
})

/** The backend's WebSocket address. */
export const socketUrl = () => `${BASE.replace(/^http/, 'ws')}/ws`
