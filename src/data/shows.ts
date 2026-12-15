import type { ScheduleSlot, Show, ShowCategory } from '../types'
import { LIVE_STREAM_URL } from './audio'

export const SHOW_CATEGORIES: readonly ShowCategory[] = ['Talk', 'Music', 'News', 'Community', 'Education', 'Faith']

/** A moment `days` from today at the given local time, as an ISO string. Keeps the mock schedule fresh. */
export function dayAt(days: number, hour: number, minute = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()

export const LIVE_SHOWS: Show[] = [
  {
    id: 'live-community-voices',
    title: 'Community voices',
    host: 'Biko Radio',
    category: 'Community',
    status: 'live',
    listeners: 1284,
    startsAt: minutesAgo(52),
    tagline: 'Real people. Real conversations. Stronger communities.',
    streamUrl: LIVE_STREAM_URL,
  },
  {
    id: 'live-morning-rise',
    title: 'Morning Rise Africa',
    host: 'Amara Okoye',
    category: 'Talk',
    status: 'live',
    listeners: 642,
    startsAt: minutesAgo(34),
    streamUrl: LIVE_STREAM_URL,
  },
  {
    id: 'live-peoples-hour',
    title: 'The People’s Hour',
    host: 'Kwame Mensah',
    category: 'Community',
    status: 'live',
    listeners: 418,
    startsAt: minutesAgo(18),
    streamUrl: LIVE_STREAM_URL,
  },
  {
    id: 'live-sankofa-sounds',
    title: 'Sankofa Sounds',
    host: 'DJ Zuri',
    category: 'Music',
    status: 'live',
    listeners: 1102,
    startsAt: minutesAgo(71),
    streamUrl: LIVE_STREAM_URL,
  },
]

/** Fixed ids so reminders survive a refresh; dates are relative to today. */
export const UPCOMING_SHOWS: Show[] = [
  { id: 'up-youth-voices', title: 'Youth Voices Roundtable', host: 'Nia Adebayo', category: 'Talk', status: 'upcoming', listeners: 0, startsAt: dayAt(1, 18) },
  { id: 'up-business-hour', title: 'Pan-African Business Hour', host: 'Tunde Bakare', category: 'News', status: 'upcoming', listeners: 0, startsAt: dayAt(2, 8, 30) },
  { id: 'up-friday-highlife', title: 'Friday Night Highlife', host: 'DJ Zuri', category: 'Music', status: 'upcoming', listeners: 0, startsAt: dayAt(3, 21) },
  { id: 'up-faith-community', title: 'Faith & Community', host: 'Pastor Joy', category: 'Faith', status: 'upcoming', listeners: 0, startsAt: dayAt(5, 10) },
  { id: 'up-learning-lab', title: 'The Learning Lab', host: 'Dr. Efua Sarpong', category: 'Education', status: 'upcoming', listeners: 0, startsAt: dayAt(6, 16) },
  { id: 'up-afrobeats-sunrise', title: 'Afrobeats Sunrise', host: 'Femi Ade', category: 'Music', status: 'upcoming', listeners: 0, startsAt: dayAt(7, 7) },
  { id: 'up-market-talk', title: 'Market Women Talk', host: 'Adaeze Obi', category: 'Community', status: 'upcoming', listeners: 0, startsAt: dayAt(8, 12) },
]

/** Today's schedule; the first entry is whatever is live right now. */
export const TODAY_SCHEDULE: ScheduleSlot[] = [
  { id: 'slot-now', title: 'Community voices', startsAt: new Date().toISOString(), status: 'live' },
  { id: 'slot-1', title: 'Morning Rise Africa', startsAt: dayAt(0, 14), status: 'upcoming', note: 'replay' },
  { id: 'slot-2', title: 'The People’s Hour', startsAt: dayAt(0, 16), status: 'upcoming' },
  { id: 'slot-3', title: 'Youth Voices Roundtable', startsAt: dayAt(0, 18), status: 'upcoming' },
  { id: 'slot-4', title: 'Sankofa Sounds', startsAt: dayAt(0, 21), status: 'upcoming' },
]

/** Reminders switched on the first time you open the page (matches the design). */
export const DEFAULT_REMINDER_IDS: string[] = ['up-youth-voices', 'up-friday-highlife']
