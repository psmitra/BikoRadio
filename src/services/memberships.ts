// Channel memberships. The main platform owns them: the admin writes the three tiers and what each gives, a
// channel sets only the monthly fees, and a member pays from their Kalam wallet there (fee + commission, the same
// rules as every other subscription on the platform). The backend passes everything on as the signed-in member.
import { sessionResetUrl, here } from './auth'
import { backendFetch, send } from './backend'

export interface TierOffer {
  /** what the channel asks a month, in its owner's currency */
  price: number
  /** the same in Kalam today, and the commission added on top */
  kalam: number
  commission: number
  /** unused days of your current tier, taken off an upgrade */
  credit: number
  /** what you pay now, in Kalam */
  total: number
  /** new: join · upgrade: starts now · scheduled: starts at your next renewal · current · keep: undo a planned change · own: your channel */
  mode: 'new' | 'upgrade' | 'scheduled' | 'current' | 'keep' | 'own'
}

export interface Tier {
  tier: number
  name: string
  benefits: string[]
  /** null: the channel does not sell this tier */
  offer: TierOffer | null
}

export interface Membership {
  id: string
  channelId: string
  channelName: string
  host?: string
  /** false: the channel was deleted; the membership runs to the end of what is paid */
  channelExists?: boolean
  tier: number | null
  tierName: string
  /** active: renews · ending: on until periodEnd, then over · payment_due: the renewal is waiting for Kalam */
  status: 'active' | 'ending' | 'payment_due'
  /** you stopped it yourself, so you can resume it */
  cancelled: boolean
  periodEnd: string | null
  graceEndsAt: string | null
  nextTier: number | null
  nextTierName: string | null
  /** what the next renewal costs in Kalam (null: it does not renew) */
  renewalTotal: number | null
}

export interface ChannelMembership {
  channelId: string
  mine: boolean
  currency: string
  commissionPercent: number
  tiers: Tier[]
  membership: Membership | null
  /** your own channel: members per tier */
  members: number[] | null
  /** your Kalam balance, and where to add more */
  balance: number
  topUpUrl: string | null
}

export interface MyMemberships {
  data: Membership[]
  balance: number
  topUpUrl: string
  /** the same memberships on the main platform */
  manageUrl: string
}

export interface MembershipChange {
  mode: string | null
  membership: Membership | null
  balance: number
}

/** A refusal. `code`: "insufficient_balance" (add Kalam at `topUpUrl`), "reauth" (sign in again), or "refused". */
export class MembershipProblem extends Error {
  readonly code: string
  readonly topUpUrl: string | null
  constructor(message: string, code = 'refused', topUpUrl: string | null = null) {
    super(message)
    this.code = code
    this.topUpUrl = topUpUrl
  }
}

async function ask<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await backendFetch(path, init)
  } catch {
    throw new MembershipProblem('Check your connection and try again.', 'offline')
  }
  const body = (await res.json().catch(() => null)) as (T & { message?: string; code?: string; topUpUrl?: string | null }) | null
  if (!res.ok || body === null) throw new MembershipProblem(body?.message || 'Something went wrong. Please try again.', body?.code, body?.topUpUrl ?? null)
  return body
}

const at = (channelId: string) => `/api/radio/channels/${encodeURIComponent(channelId)}/membership`

export const getChannelMembership = (channelId: string) => ask<ChannelMembership>(at(channelId))
/** `prices[tier]`: the monthly fee, or null to not sell that tier. */
export const saveChannelPrices = (channelId: string, prices: Record<number, number | null>) => ask<ChannelMembership>(at(channelId), send('PUT', { prices }))
export const joinTier = (channelId: string, tier: number) => ask<MembershipChange>(at(channelId), send('POST', { tier }))
export const cancelMembership = (channelId: string) => ask<MembershipChange>(at(channelId), send('DELETE'))
export const resumeMembership = (channelId: string) => ask<MembershipChange>(`${at(channelId)}/resume`, send('POST'))
export const payMembership = (channelId: string) => ask<MembershipChange>(`${at(channelId)}/pay`, send('POST'))
export const getMyMemberships = () => ask<MyMemberships>('/api/radio/memberships')

/** Memberships need a permission that older sign-ins do not have: sign in afresh, then come back here. */
export const signInForMemberships = () => window.location.assign(sessionResetUrl(here()))

export const formatKalam = (n: number) => `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kalam`
export const formatFee = (n: number, currency: string) => `${currency ? `${currency} ` : ''}${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
