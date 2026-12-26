import type { Replay, Show } from '../../types'
import { formatCompact, formatDayMonth, formatDuration, formatNumber } from '../../utils/format'
import { membersOf, replayTone } from '../../utils/replays'
import AudioCard from './AudioCard'

export const audioGrid = 'grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 xl:grid-cols-3'
const LIVE_TONES = ['red', 'blue', 'purple', 'green'] as const

/** A live show as a card: it opens the show; the channel's name opens the channel. */
export function LiveCard({ show: s, index = 0 }: { show: Show; index?: number }) {
  return <AudioCard to={`/listen/live/${s.id}`} live members={membersOf(s)} tone={LIVE_TONES[index % LIVE_TONES.length]} title={s.title} host={s.channelName || s.host} channelId={s.channelId} image={s.thumbnail} count={`${formatNumber(s.listeners)} listening`} />
}

/** A recording as a card. */
export function RecordingCard({ replay: r }: { replay: Replay }) {
  return <AudioCard to={`/listen/replay/${r.id}`} members={membersOf(r)} tone={replayTone(r)} title={r.title} host={r.channelName || r.host} channelId={r.channelId} image={r.thumbnail} duration={formatDuration(r.duration)} count={`${formatCompact(r.listens)} listen${r.listens === 1 ? '' : 's'}`} meta={<time dateTime={r.date}>{formatDayMonth(r.date)}</time>} />
}
