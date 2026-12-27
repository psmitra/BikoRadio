import { inZone, zoneParts } from './zone'
/** 1284 -> "1,284" */
export function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

/** 2140 -> "2.1k" (used on compact cards) */
export function formatCompact(n: number): string {
  if (n < 1000) return String(n)
  const k = n / 1000
  return `${k >= 10 ? Math.round(k) : Math.round(k * 10) / 10}k`
}

/** seconds -> "58:12" or "1:02:40" */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

/** "41 min left" / "1h 5m left" */
export function formatTimeLeft(seconds: number): string {
  const min = Math.max(1, Math.round(seconds / 60))
  if (min < 60) return `${min} min left`
  return `${Math.floor(min / 60)}h ${min % 60}m left`
}

/** Live timer: "12m 05s" under an hour, "1h 12m" after. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}h ${m}m`
  return `${m}m ${String(s).padStart(2, '0')}s`
}

/** hours on air as a short label: 0.4 -> "24 m", 36 -> "36 h", 12.5 -> "12.5 h" */
export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} m`
  return `${Number.isInteger(hours) ? hours : Math.round(hours * 10) / 10} h`
}

const dateFmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString('en-GB', inZone(opts))

/** "Sun 22 Nov" */
export const formatDayMonth = (iso: string) => dateFmt(iso, { weekday: 'short', day: 'numeric', month: 'short' })

/** "Wed" */
export const formatWeekday = (iso: string) => dateFmt(iso, { weekday: 'short' })

/** "6:00 pm" */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', inZone({ hour: 'numeric', minute: '2-digit' })).toLowerCase()
}

export const dayNumber = (iso: string) => zoneParts(iso).day
export const monthShort = (iso: string) => dateFmt(iso, { month: 'short' }).toUpperCase()
