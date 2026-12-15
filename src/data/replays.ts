import type { Replay, ReplayCategory } from '../types'
import { dayAt } from './shows'

/** A catalogue entry before your own state (saved / progress) is merged in. */
export type ReplayBase = Omit<Replay, 'saved' | 'progress'>

const MIN = 60
const hms = (h: number, m: number, s: number) => h * 3600 + m * MIN + s

const e = (id: string, title: string, host: string, category: ReplayCategory, daysAgo: number, duration: number, listens: number): ReplayBase => ({
  id,
  title,
  host,
  category,
  date: dayAt(-daysAgo, 18),
  duration,
  listens,
})

/** The first entries are hand-written to match the design; the rest are generated below. */
const HAND_WRITTEN: ReplayBase[] = [
  e('rp-community-voices-42', 'Community voices — Ep. 42', 'Biko Radio', 'Community', 1, hms(1, 24, 0), 4200),
  e('rp-morning-rise-118', 'Morning Rise Africa — Ep. 118', 'Amara Okoye', 'Talk', 2, hms(0, 58, 12), 2100),
  e('rp-peoples-hour-housing', 'The People’s Hour — Land & Housing', 'Kwame Mensah', 'Community', 3, hms(1, 2, 40), 1400),
  e('rp-sankofa-highlife', 'Sankofa Sounds — Highlife Classics', 'DJ Zuri', 'Music', 4, hms(1, 30, 5), 3800),
  e('rp-youth-voices-roundtable', 'Youth Voices Roundtable', 'Nia Adebayo', 'Talk', 5, hms(0, 47, 30), 960),
  e('rp-business-hour', 'Pan-African Business Hour', 'Tunde Bakare', 'News', 6, hms(0, 54, 21), 1100),
  e('rp-faith-community', 'Faith & Community', 'Pastor Joy', 'Faith', 7, hms(1, 10, 0), 780),
  e('rp-morning-rise-117', 'Morning Rise Africa — Ep. 117', 'Amara Okoye', 'Talk', 8, hms(0, 56, 48), 1900),
  e('rp-peoples-hour-elections', 'The People’s Hour — Local Elections', 'Kwame Mensah', 'Community', 9, hms(1, 5, 12), 2600),
  // these two appear under "Continue listening"
  e('rp-youth-voices-9', 'Youth Voices Roundtable — Ep. 9', 'Nia Adebayo', 'Talk', 10, hms(0, 55, 10), 840),
  e('rp-sankofa-31', 'Sankofa Sounds — Ep. 31', 'DJ Zuri', 'Music', 11, hms(1, 8, 20), 1700),
]

const SERIES: { name: string; host: string; category: ReplayCategory }[] = [
  { name: 'Morning Rise Africa', host: 'Amara Okoye', category: 'Talk' },
  { name: 'The People’s Hour', host: 'Kwame Mensah', category: 'Community' },
  { name: 'Sankofa Sounds', host: 'DJ Zuri', category: 'Music' },
  { name: 'Youth Voices Roundtable', host: 'Nia Adebayo', category: 'Talk' },
  { name: 'Pan-African Business Hour', host: 'Tunde Bakare', category: 'News' },
  { name: 'Faith & Community', host: 'Pastor Joy', category: 'Faith' },
  { name: 'The Learning Lab', host: 'Dr. Efua Sarpong', category: 'Education' },
  { name: 'Afrobeats Sunrise', host: 'Femi Ade', category: 'Music' },
]

export const REPLAY_COUNT = 128

const GENERATED: ReplayBase[] = Array.from({ length: REPLAY_COUNT - HAND_WRITTEN.length }, (_, i) => {
  const index = HAND_WRITTEN.length + i
  const s = SERIES[index % SERIES.length]
  const episode = 116 - Math.floor(i / SERIES.length) - (index % SERIES.length)
  return e(
    `rp-gen-${index}`,
    `${s.name} — Ep. ${Math.max(1, episode)}`,
    s.host,
    s.category,
    index + 1,
    2400 + ((index * 7919) % 3600),
    300 + ((index * 104729) % 3500),
  )
})

/** Every replay on offer, newest first. */
export const REPLAY_CATALOG: ReplayBase[] = [...HAND_WRITTEN, ...GENERATED]

/** Replays marked "saved" the first time you open the page (matches the design). */
export const DEFAULT_SAVED_IDS: string[] = ['rp-morning-rise-118', 'rp-sankofa-highlife', 'rp-peoples-hour-elections']

export interface ReplayProgress {
  /** 0 to 100 */
  percent: number
  /** last played, used to order "Continue listening" (higher = more recent) */
  at: number
}

/** Partly played replays shown under "Continue listening" at first (matches the design). */
export const DEFAULT_PROGRESS: Record<string, ReplayProgress> = {
  'rp-morning-rise-118': { percent: 29, at: 3 },
  'rp-youth-voices-9': { percent: 78, at: 2 },
  'rp-sankofa-31': { percent: 15, at: 1 },
}
