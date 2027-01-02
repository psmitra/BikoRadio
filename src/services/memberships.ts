// Channel memberships. The main platform owns them: the admin writes the three tiers and what each gives, a
// channel sets only the monthly fees, and a member pays from their Kalam wallet there (fee + commission, the same
// rules as every other subscription on the platform). The backend passes everything on as the signed-in member.
import { sessionResetUrl, here } from './auth'
import { backendFetch, send } from './backend'

export interface TierOffer {
  /** what the channel asks a month */
  price: number
  /** unused days of your current tier, taken off an upgrade */
  credit: number
  /** of price and credit: the channel's */
  currency: string | null
  /** the platform commission added on top */
  commission: number
  /** what you pay now, commission included */
  total: number
  /** of commission and total: your wallet's */
  totalCurrency: string | null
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
  /** the channel's supporters list names you (your choice) */
  listed?: boolean
  periodEnd: string | null
  graceEndsAt: string | null
  nextTier: number | null
  nextTierName: string | null
  /** what the next renewal costs you (null: it does not renew, or there is no exchange rate today) */
  renewalTotal: number | null
  /** of renewalTotal: your wallet's */
  currency: string | null
}

export interface ChannelMembership {
  channelId: string
  mine: boolean
  /** what the channel's fees are set in */
  priceCurrency: string | null
  commissionPercent: number
  tiers: Tier[]
  membership: Membership | null
  /** your own channel: members per tier */
  members: number[] | null
  /** your Kalam balance and its currency, and where to add more */
  balance: number
  currency: string | null
  topUpUrl: string | null
}

export interface MyMemberships {
  data: Membership[]
  balance: number
  /** of the balance and of every renewal: your wallet's */
  currency: string | null
  topUpUrl: string
  /** the same memberships on the main platform */
  manageUrl: string
}

/** What a host earns from memberships, over all their channels. An amount that is null cannot be converted today. */
export interface HostEarnings {
  summary: {
    members: number
    /** what one month of renewals brings, at today's fees */
    monthly: number | null
    earned: number | null
    /** received, but not spendable yet */
    held: number | null
    /** of the three above: your wallet's */
    currency: string | null
    commissionPercent: number
  }
  /** each in its own currency */
  channels: Array<{ channelId: string; channelName: string; deleted: boolean; members: number; tiers: number[]; monthly: number; earned: number | null; currency: string | null }>
  balance: number
  currency: string | null
  walletUrl: string
}

/** One page of a host's members or payments. */
export interface EarningsPage<T> {
  data: T[]
  total: number
  page: number
  size: number
  hasMore: boolean
}
export const EARNINGS_PAGE_SIZE = 20

export interface EarningMember {
  id: string
  memberId: string
  name: string
  photo: string | null
  channelId: string
  channelName: string
  tier: number | null
  tierName: string
  status: 'active' | 'ending' | 'payment_due' | 'ended'
  startedAt: string | null
  periodEnd: string | null
  endedAt: string | null
  nextTierName: string | null
  /** what their next renewal pays you (null: it will not renew) */
  renewalAmount: number | null
  payments: number
  earned: number | null
  /** of renewalAmount and earned: the channel's */
  currency: string | null
}

export interface EarningPayment {
  id: string
  at: string | null
  orderNo: string
  kind: 'new' | 'renewal' | 'upgrade' | string
  name: string
  channelId: string
  channelName: string
  tierName: string
  periodStart: string | null
  periodEnd: string | null
  fee: number
  credit: number
  /** what you got */
  amount: number
  /** of fee, credit and amount: the channel's */
  currency: string | null
  commission: number
  memberPaid: number
  /** of commission and memberPaid: the member's */
  memberCurrency: string | null
  /** held: in your wallet, spendable from `availableAt` */
  payout: 'held' | 'available' | 'refunded'
  availableAt: string | null
}

export interface MembershipChange {
  mode: string | null
  membership: Membership | null
  balance: number
  currency: string | null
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
/** Someone on a channel's supporters list. */
export interface Supporter {
  name: string
  image: string | null
  tier: number
  tierName: string
  since: string | null
}
/** A page of a channel's supporters: its members who let themselves be named, the highest tier first. */
export const getSupporters = (channelId: string, page = 1) => ask<{ data: Supporter[]; total: number; page: number; hasMore: boolean }>(`/api/radio/channels/${encodeURIComponent(channelId)}/supporters?page=${page}`)
/** Be named on a channel's supporters list, or not. */
export const setMembershipListed = (channelId: string, listed: boolean) => ask<MembershipChange>(`${at(channelId)}/listed`, send('PUT', { listed }))
export const getMyMemberships = () => ask<MyMemberships>('/api/radio/memberships')
export const getHostEarnings = () => ask<HostEarnings>('/api/radio/membership/earnings')
const earningsPage = (what: 'members' | 'payments', page: number, channelId: string) =>
  `/api/radio/membership/earnings/${what}?page=${page}&size=${EARNINGS_PAGE_SIZE}${channelId ? `&channel=${encodeURIComponent(channelId)}` : ''}`
/** A host's members, current ones first; `channelId` "" for all their channels. */
export const getEarningMembers = (page: number, channelId = '') => ask<EarningsPage<EarningMember>>(earningsPage('members', page, channelId))
/** The payments a host received, newest first. */
export const getEarningPayments = (page: number, channelId = '') => ask<EarningsPage<EarningPayment>>(earningsPage('payments', page, channelId))

/** Memberships need a permission that older sign-ins do not have: sign in afresh, then come back here. */
export const signInForMemberships = () => window.location.assign(sessionResetUrl(here()))

/** What all renewals cost you in a month, in your wallet's currency. null: one of them cannot be converted today. */
export const monthlyRenewals = (list: Membership[]): number | null =>
  list.filter((m) => m.status !== 'ending').reduce<number | null>((sum, m) => (sum == null || m.renewalTotal == null ? null : sum + m.renewalTotal), 0)

const twoDecimals = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** A price or a payment with its currency: "GHS 1,234.50". null: it cannot be converted today. */
export const formatMoney = (n: number | null, currency: string | null | undefined) => (n == null ? 'No exchange rate today' : currency ? `${currency} ${twoDecimals(n)}` : `${twoDecimals(n)} Kalam`)

/** What is in your own wallet: "1,234.50 Kalam (GHS)". 1 Kalam is 1 unit of the wallet's currency. */
export const formatKalam = (n: number, currency: string | null | undefined) => `${twoDecimals(n)} Kalam${currency ? ` (${currency})` : ''}`
