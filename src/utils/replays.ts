import type { Replay } from '../types'
import { hashIndex } from './channels'
import type { Tone } from '../components/ui/tone'

const SERIES_TONE: Record<string, Tone> = {
  'Community voices': 'navy',
  'Morning Rise Africa': 'navy',
  'The People’s Hour': 'green',
  'Sankofa Sounds': 'purple',
  'Youth Voices Roundtable': 'red',
  'Pan-African Business Hour': 'blue',
  'Faith & Community': 'gold',
  'The Learning Lab': 'green',
  'Afrobeats Sunrise': 'purple',
}
const FALLBACK: readonly Tone[] = ['navy', 'green', 'purple', 'red', 'blue', 'gold']

/** "Morning Rise Africa — Ep. 118" -> "Morning Rise Africa" */
export const seriesName = (r: Pick<Replay, 'title'>) => r.title.split(' — ')[0]

/** Thumbnail colour: one per show, so a show's episodes look alike. */
export function replayTone(r: Pick<Replay, 'title'>): Tone {
  const series = seriesName(r)
  return SERIES_TONE[series] ?? FALLBACK[hashIndex(series, FALLBACK.length)]
}

/** "Morning Rise Africa — Ep. 118" -> "Ep. 118", or null when the title has no episode number */
export function episodeLabel(r: Pick<Replay, 'title'>): string | null {
  const m = /Ep\. (\d+)/.exec(r.title)
  return m ? `Ep. ${m[1]}` : null
}

/** How a recording stands with memberships, for its card: kept for members and open to you, or locked. */
export const membersOf = (r: { membersOnly?: boolean; locked?: boolean }): 'open' | 'locked' | undefined => (r.locked ? 'locked' : r.membersOnly ? 'open' : undefined)
