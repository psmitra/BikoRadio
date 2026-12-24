// The backend (sign-in, and later everything else) is a separate site: api.comm.sumduma.com when live.
// Every request goes there with the session cookie, which the backend set when the user signed in.
import { goToSignIn } from './auth'

const BASE = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')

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
