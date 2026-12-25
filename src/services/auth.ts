// Signing in. Biko Radio has no login of its own: the backend signs the user in with the main platform (the user is
// already signed in there, so there is no password prompt) and sends the browser back here, signed in.
//
// It must never loop. Whenever there is no session the answer is the same: sign in; if that did not help, wipe the
// session and sign in from scratch; if even that did not help, stop and tell the user what to check.
import { backendUrl } from './backend'
import { nextSignInAction, recordEvent } from './loopGuard'

const ATTEMPTS = 'biko-radio:sign-in-attempts'
const GW = 'biko-radio:platform-address'
const WINDOW_MS = 2 * 60_000

/** The main platform, for messages and the "go there" link. */
export const PLATFORM_NAME = import.meta.env.VITE_PLATFORM_NAME || 'Sumduma'
// In development the platform runs on this machine; a build without VITE_PLATFORM_URL is the live site.
export const PLATFORM_URL = (import.meta.env.VITE_PLATFORM_URL || (import.meta.env.DEV ? 'http://localhost:8000' : 'https://sumduma.com')).replace(/\/+$/, '')

/**
 * The sister sites in the side menu. Each environment sets its own address (`VITE_LUMUMBA_URL`,
 * `VITE_SANKARA_URL`); without one, a build points at the live site and development at where that app runs on
 * this machine (Sankara Television: port 5174; Lumumba has no local copy, so the live one).
 */
const site = (set: string | undefined, dev: string, live: string) => (set || (import.meta.env.DEV ? dev : live)).replace(/\/+$/, '')
export const LUMUMBA_URL = site(import.meta.env.VITE_LUMUMBA_URL, 'https://lumumba.sumduma.com', 'https://lumumba.sumduma.com')
export const SANKARA_URL = site(import.meta.env.VITE_SANKARA_URL, 'http://localhost:5174', 'https://sankara-tv.sumduma.com')

let cameFrom: string | null = null
/** The platform address this member is signed in at, as the backend knows it (it has checked it). */
export function setPlatformAddress(address: string | null | undefined) {
  cameFrom = address ? address.replace(/\/+$/, '') : null
}
/** Where "Back to Sumduma" leads: the page of the platform that lists Biko Radio, at the address the member uses. */
export const backToPlatformUrl = () => `${cameFrom ?? PLATFORM_URL}/media-list`
/** The main site itself (behind its logo in the side menu), at the address the member uses. */
export const platformHomeUrl = () => `${cameFrom ?? PLATFORM_URL}/`

const read = (): number[] => {
  try {
    return JSON.parse(sessionStorage.getItem(ATTEMPTS) ?? '[]') as number[]
  } catch {
    return []
  }
}
const write = (v: number[]) => {
  try {
    sessionStorage.setItem(ATTEMPTS, JSON.stringify(v))
  } catch {
    /* storage blocked: the guard then only works within one page load */
  }
}

/** Only paths on this site are allowed as the place to come back to. */
export function safeNext(v: string | null | undefined): string {
  return v && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/login') ? v : '/'
}

/** Where the user is now, to come back to after signing in. */
export const here = () => safeNext(window.location.pathname + window.location.search + window.location.hash)

/**
 * The platform address the user came from, when the link said so (`?gw=`). The platform can be reached at more than
 * one address and a login belongs to one of them; the backend checks the value before using it.
 */
export function rememberPlatformAddress(gw: string | null) {
  try {
    if (gw) sessionStorage.setItem(GW, gw)
  } catch {
    /* not essential */
  }
}
const platformAddress = (): string | null => {
  try {
    return sessionStorage.getItem(GW)
  } catch {
    return null
  }
}

/** Starts the sign-in; the browser comes back to `next` on this site, signed in. */
export function signInUrl(next: string): string {
  const p = new URLSearchParams({ next: safeNext(next), front: window.location.origin })
  const gw = platformAddress()
  if (gw) p.set('gw', gw)
  return backendUrl(`/api/auth/login?${p.toString()}`)
}

/** Wipes the session and signs in from scratch, coming back to `next` on this site. */
export function sessionResetUrl(next: string): string {
  const p = new URLSearchParams({ next: safeNext(next), front: window.location.origin })
  return backendUrl(`/api/auth/session-reset?${p.toString()}`)
}

/** Call after a page load that found the user signed in: the next problem starts counting from zero. */
export function signInSucceeded() {
  try {
    sessionStorage.removeItem(ATTEMPTS)
  } catch {
    /* nothing to clear */
  }
}

/** Forget earlier failures (the user pressed "Try again"). */
export const forgetAttempts = signInSucceeded

let leaving = false

/**
 * Send the user to sign in and come back to `next` (default: where they are). Returns false, and does nothing,
 * only when a normal sign-in and a full reset have both already failed within the last two minutes.
 */
export function goToSignIn(next: string = here()): boolean {
  if (leaving) return true // several requests can notice the missing session at once: leave only once
  const attempts = recordEvent(read(), Date.now(), WINDOW_MS)
  write(attempts)
  const action = nextSignInAction(attempts.length)
  if (action === 'give-up') return false
  leaving = true
  window.location.assign(action === 'reset' ? sessionResetUrl(next) : signInUrl(next))
  return true
}

/** Sign in without counting it as a failure: used right after a reset, which is itself the second attempt. */
export function signInNow(next: string) {
  leaving = true
  window.location.assign(signInUrl(next))
}
