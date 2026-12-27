import { dayKey, inZone, zonedTime, zoneLabel } from './zone'

type ScheduleInput = { date: string; time: string }

/** Today in the member's zone as YYYY-MM-DD (for <input type="date" min>). */
export function todayISO(): string {
  return dayKey()
}

/** The moment a typed date and time mean: they are read in the member's zone (the flag's), not the device's. */
export function whenOf(s: Pick<ScheduleInput, 'date' | 'time'>): Date {
  const [y, m, d] = s.date.split('-').map(Number)
  const [h, min] = s.time.split(':').map(Number)
  return zonedTime(y, m, d, h, min)
}

export function isFuture(s: Pick<ScheduleInput, 'date' | 'time'>): boolean {
  const d = whenOf(s)
  return !Number.isNaN(d.getTime()) && d.getTime() > Date.now()
}

/** "5 Jan 2027, 10:00 (Kenya time)" */
export function formatWhen(s: Pick<ScheduleInput, 'date' | 'time'>): string {
  return `${whenOf(s).toLocaleString([], inZone({ dateStyle: 'medium', timeStyle: 'short' }))} (${zoneLabel()})`
}
