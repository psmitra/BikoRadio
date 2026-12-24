export interface ChannelInput {
  name: string
  description: string
  category: string
  language: string
}

export interface Channel extends ChannelInput {
  id: string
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

export type ShowCategory = 'Talk' | 'Music' | 'News' | 'Community' | 'Education' | 'Faith'
export type ShowStatus = 'live' | 'upcoming'

export interface Show {
  id: string
  title: string
  host: string
  /** live shows carry their channel's category, which the main platform's admin defines */
  category: ShowCategory | (string & {})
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
  channelName?: string
  /** live shows: listeners who are on air with the host right now */
  speakers?: number
}

/** One line of "Today's schedule". */
export interface ScheduleSlot {
  id: string
  title: string
  startsAt: string
  status: ShowStatus
  /** e.g. "replay" */
  note?: string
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
}

export interface ReplayPage {
  items: Replay[]
  /** number of replays matching the query across all pages */
  total: number
  hasMore: boolean
}

// ---- membership --------------------------------------------------------------

export type PlanId = 'listener' | 'member' | 'champion'

export interface Plan {
  id: PlanId
  name: string
  tagline: string
  /** US dollars per month */
  price: number
  perks: string[]
  popular?: boolean
}

export interface Membership {
  planId: PlanId
  /** ISO date the paid plan started */
  since?: string
}

export interface ScheduledShow extends ScheduleInput {
  id: string
}

export interface ScheduleInput {
  title: string
  date: string
  time: string
}
