export interface ChannelInput {
  name: string
  description: string
  category: string
  language: string
}

export interface Channel extends ChannelInput {
  id: string
  /** the member whose channel it is, and their name */
  hostId?: string
  host?: string
  /** the host's photo on the main platform (channel page) */
  hostImage?: string | null
  /** on a channel or host page: it is yours / you follow it */
  mine?: boolean
  following?: boolean
  /** it sells memberships: the lowest monthly fee (null: the channel is free) */
  memberFrom?: number | null
  /** of memberFrom. Missing with a fee: the amount is from before fees had a currency, so it is not shown */
  memberCurrency?: string | null
  createdAt: string
  /** true while the owner is broadcasting; use channelStatus() (utils/channels.ts) for 'live' | 'offline' */
  live: boolean
  /** the broadcast that is on air now (only while live) */
  broadcastId?: string
  /** ISO time the current broadcast started (only while live) */
  liveSince?: string
  /** title, description and cover image of the current broadcast (set in the studio) */
  showTitle?: string
  showDescription?: string
  thumbnail?: string
  followers: number
  /** number of shows broadcast so far */
  shows: number
  /** all-time listeners */
  listeners: number
  hoursOnAir: number
}

export type ChannelStatus = 'live' | 'offline'

// ---- shows -------------------------------------------------------------------

/** A show's category is its channel's, which the main platform's admin defines. */
export type ShowCategory = string
export type ShowStatus = 'live' | 'upcoming'

export interface Show {
  id: string
  title: string
  host: string
  /** live shows carry their channel's category, which the main platform's admin defines */
  category: ShowCategory
  status: ShowStatus
  listeners: number
  /** ISO start time (for live shows: when they started) */
  startsAt: string
  tagline?: string
  /** cover image */
  thumbnail?: string
  /** live shows: it is your own broadcast */
  mine?: boolean
  hostId?: string
  channelId?: string
  channelName?: string
  /** you follow this show's channel */
  following?: boolean
  /** upcoming shows: you asked to be reminded */
  reminded?: boolean
  /** live shows: listeners who are on air with the host right now */
  speakers?: number
  /** a show for the channel's members only (live or still to come) */
  membersOnly?: boolean
  /** live shows: for members only, and you are not one */
  locked?: boolean
}

/** One line of "Today's schedule". */
export interface ScheduleSlot {
  id: string
  title: string
  startsAt: string
  status: ShowStatus
  /** a second line, e.g. the show's title */
  note?: string
  /** where the row leads: the live show, or the channel of an announced one */
  to?: string
  /** an announced show: its cover is shown, it can be shared, and its host can edit it */
  show?: Show
}

// ---- replays -----------------------------------------------------------------

export type ReplayCategory = 'Talk' | 'Music' | 'News' | 'Community' | 'Faith' | 'Education'
export type ReplayFilter = 'All' | ReplayCategory | 'Saved'
export type ReplaySort = 'newest' | 'oldest' | 'listened'

export interface Replay {
  id: string
  title: string
  host: string
  /** the channel's category, which the main platform's admin defines */
  category: ReplayCategory | (string & {})
  /** ISO date of the broadcast */
  date: string
  /** length in seconds */
  duration: number
  listens: number
  /** what the host wrote about it (recordings you published) */
  description?: string
  /** cover image the host uploaded */
  thumbnail?: string
  /** it is a recording of your own broadcast */
  mine?: boolean
  hostId?: string
  channelId?: string
  channelName?: string
  /** you follow this recording's channel */
  following?: boolean
  /** the host keeps it for members of the channel (Silver and above) */
  membersOnly?: boolean
  /** kept for members and you are not one: it cannot be played */
  locked?: boolean
  /** the audio, in playing order: more than one when the host reloaded the page during the broadcast */
  parts: ReplayPart[]
  saved: boolean
  /** how much you have heard, 0 to 100 */
  progress: number
}

export interface ReplayPart {
  url: string
  seconds: number
}

/** When you last listened to a replay, and how far you got. */
export interface ReplayProgress {
  percent: number
  at: number
}

export interface ReplayQuery {
  q?: string
  category?: ReplayFilter
  sort?: ReplaySort
  page?: number
  /** Only your own recordings and those of channels you follow (the Replays page). The backend knows whom you follow. */
  yours?: boolean
  /** Everything, with your own recordings and those of channels you follow before the rest (Discover). */
  followedFirst?: boolean
}

export interface ReplayPage {
  items: Replay[]
  /** number of replays matching the query across all pages */
  total: number
  hasMore: boolean
}

// ---- membership --------------------------------------------------------------


