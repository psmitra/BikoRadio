// Times follow the flag: every time is shown, and every typed time is read, in the timezone of the country
// whose flag the member browses on the main platform, never in the device's own. The backend says which
// zone that is (GET /api/auth/zone); it is asked on load and each time the app comes back to the front,
// because the flag can be switched on the platform at any moment.
import { useSyncExternalStore } from 'react'
import { backendUrl } from '../services/backend'

export interface Zone {
  /** IANA name, e.g. "Africa/Nairobi" */
  timezone: string
  /** short words to print next to a time, e.g. "Kenya time" */
  label: string
}

const KEY = 'sumduma:zone'

const usable = (name: unknown): name is string => {
  if (typeof name !== 'string' || !name) return false
  try {
    new Intl.DateTimeFormat('en', { timeZone: name })
    return true
  } catch {
    return false
  }
}

/** Until the platform has answered once: the zone it gave last time in this browser, else the device's. */
function first(): Zone {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Zone> | null
    if (saved && usable(saved.timezone)) return { timezone: saved.timezone, label: String(saved.label ?? saved.timezone) }
  } catch {
    /* nothing saved, or storage is off */
  }
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone
  return usable(device) ? { timezone: device, label: 'your device’s time' } : { timezone: 'UTC', label: 'UTC' }
}

let current = first()
const listeners = new Set<() => void>()

export function setZone(next: { timezone?: unknown; label?: unknown } | null): void {
  if (!next || !usable(next.timezone)) return // the platform could not say: keep what we have
  const label = typeof next.label === 'string' && next.label.trim() ? next.label.trim() : next.timezone
  if (next.timezone === current.timezone && label === current.label) return
  current = { timezone: next.timezone, label }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    /* storage is off: it is asked again on the next load */
  }
  listeners.forEach((tell) => tell())
}

export const zoneName = () => current.timezone
export const zoneLabel = () => current.label

/** Asks the backend for the zone. Never throws; gives up after a few seconds so a slow platform cannot hold the app. */
export async function loadZone(): Promise<void> {
  try {
    const res = await fetch(backendUrl('/api/auth/zone'), { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (res.ok) setZone((await res.json()) as { timezone?: unknown; label?: unknown })
  } catch {
    /* keep what we have */
  }
}

let watching = false
/** Ask again whenever the app comes back to the front (the flag is switched in another tab, on the platform). */
export function watchZone(): void {
  if (watching) return
  watching = true
  const ask = () => {
    if (document.visibilityState === 'visible') void loadZone()
  }
  document.addEventListener('visibilitychange', ask)
  window.addEventListener('focus', ask)
}

const subscribe = (tell: () => void) => {
  listeners.add(tell)
  return () => void listeners.delete(tell)
}

/** Draws the component again when the zone changes. Every screen that prints a time calls it. */
export const useZone = (): Zone => useSyncExternalStore(subscribe, () => current)

/** Options for toLocaleString and friends, with the zone added. */
export const inZone = (opts: Intl.DateTimeFormatOptions = {}): Intl.DateTimeFormatOptions => ({ ...opts, timeZone: current.timezone })

export interface ZoneParts {
  year: number
  /** 1 to 12 */
  month: number
  day: number
  hour: number
  minute: number
  second: number
  /** 0 = Sunday */
  weekday: number
}

const formats = new Map<string, Intl.DateTimeFormat>()
const partsFormat = (timezone: string) => {
  let f = formats.get(timezone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' })
    formats.set(timezone, f)
  }
  return f
}
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** What the zone's calendar and clock show at this moment. */
export function zoneParts(at: Date | string | number, timezone: string = current.timezone): ZoneParts {
  const d = at instanceof Date ? at : new Date(at)
  if (Number.isNaN(d.getTime())) return { year: NaN, month: NaN, day: NaN, hour: NaN, minute: NaN, second: NaN, weekday: NaN }
  const got: Record<string, string> = {}
  for (const p of partsFormat(timezone).formatToParts(d)) got[p.type] = p.value
  return { year: +got.year, month: +got.month, day: +got.day, hour: +got.hour % 24, minute: +got.minute, second: +got.second, weekday: WEEKDAYS.indexOf(got.weekday) }
}

/** The moment at which the zone's clock shows this date and time (month 1 to 12). */
export function zonedTime(year: number, month: number, day: number, hour = 0, minute = 0, timezone: string = current.timezone): Date {
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  if (Number.isNaN(wall)) return new Date(NaN)
  const shownAt = (t: number) => {
    const p = zoneParts(t, timezone)
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)
  }
  // twice, so a clock change between the first guess and the answer is taken into account
  let t = wall - (shownAt(wall) - wall)
  t = wall - (shownAt(t) - t)
  return new Date(t)
}

const p2 = (n: number) => String(n).padStart(2, '0')

/** The zone's calendar day of a moment as YYYY-MM-DD: for grouping by day and for <input type="date">. */
export function dayKey(at: Date | string | number = Date.now()): string {
  const p = zoneParts(at)
  return `${p.year}-${p2(p.month)}-${p2(p.day)}`
}

/** The zone's clock at a moment as HH:MM, for <input type="time">. */
export function clockKey(at: Date | string | number = Date.now()): string {
  const p = zoneParts(at)
  return `${p2(p.hour)}:${p2(p.minute)}`
}
