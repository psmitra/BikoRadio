import { faCrown, faTriangleExclamation, faWallet } from '@fortawesome/free-solid-svg-icons'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import HostEarningsPanel from '../components/membership/HostEarningsPanel'
import MembershipActions from '../components/membership/MembershipActions'
import MembershipStatus from '../components/membership/MembershipStatus'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { channelPath } from '../components/ui/ChannelLink'
import FilterPills from '../components/ui/FilterPills'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import SectionHeader from '../components/ui/SectionHeader'
import Skeleton from '../components/ui/Skeleton'
import { PLATFORM_NAME } from '../services/auth'
import { formatKalam, getMyMemberships, MembershipProblem, setMembershipListed, signInForMemberships, type MyMemberships } from '../services/memberships'
import { useZone } from '../utils/zone'

const STATUS: Record<string, { label: string; variant: 'live' | 'category' | 'offline' }> = {
  active: { label: 'Active', variant: 'category' },
  ending: { label: 'Ending', variant: 'offline' },
  payment_due: { label: 'Payment due', variant: 'live' },
}

const TABS = [
  { value: 'mine', label: 'My memberships' },
  { value: 'members', label: 'My channels’ members' },
] as const
type Tab = (typeof TABS)[number]['value']

/** Memberships: what you pay other channels, and (for a host) who pays yours. The tab is in the address (?tab=members). */
export default function Membership() {
  useZone() // times follow the flag: draw again when it is switched
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'members' ? 'members' : 'mine'
  return (
    <div className="space-y-5">
      <SectionHeader
        level={1}
        title="Memberships"
        subtitle={tab === 'mine' ? 'The channels you support, and what you pay for each.' : 'Who is a member of your channels, what renews, and what you were paid.'}
      />
      <FilterPills options={TABS} value={tab} onChange={(t) => setParams(t === 'mine' ? {} : { tab: t }, { replace: true })} label="Which memberships to show" />
      {tab === 'mine' ? <MyMembershipsPanel /> : <HostEarningsPanel />}
    </div>
  )
}

/**
 * My memberships: every channel you are a member of, with its tier, when it renews and what for, and the same
 * actions as on the main platform (change tier, cancel, resume, pay a waiting renewal). Joining happens on a
 * channel's own page.
 */
function MyMembershipsPanel() {
  const [list, setList] = useState<MyMemberships | null>(null)
  const [problem, setProblem] = useState<MembershipProblem | null>(null)
  const [topUp, setTopUp] = useState<string | null>(null)

  /** Be named on a channel's supporters list, or not. Shown at once; put back if it could not be saved. */
  const setListed = async (channelId: string, listed: boolean) => {
    const show = (on: boolean) => setList((l) => l && { ...l, data: l.data.map((m) => (m.channelId === channelId ? { ...m, listed: on } : m)) })
    show(listed)
    try {
      await setMembershipListed(channelId, listed)
    } catch {
      show(!listed)
    }
  }

  const load = useCallback(() => {
    getMyMemberships().then(
      (l) => (setList(l), setProblem(null)),
      (e) => setProblem(e instanceof MembershipProblem ? e : new MembershipProblem('Your memberships could not be loaded.')),
    )
  }, [])
  useEffect(load, [load])

  if (!list) {
    return (
      <div className="space-y-5">
        {problem?.code === 'reauth' ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState icon={faCrown} title="Sign in again to use memberships" message="Memberships were added after you last signed in." action={<Button onClick={signInForMemberships}>Sign in again</Button>} />
          </div>
        ) : problem ? (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load your memberships" message={problem.message} action={<Button onClick={load}>Try again</Button>} />
          </div>
        ) : (
          <div className="space-y-3" aria-busy="true"><Skeleton className="h-20 rounded-lg" /><Skeleton className="h-28 rounded-lg" /><Skeleton className="h-28 rounded-lg" /></div>
        )}
      </div>
    )
  }

  const monthly = list.data.reduce((sum, m) => sum + (m.status === 'ending' ? 0 : (m.renewalTotal ?? 0)), 0)

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand"><Icon icon={faWallet} size={18} /></span>
          <div><p className="text-xs text-muted">Your Kalam wallet</p><p className="text-lg font-extrabold">{formatKalam(list.balance)}</p></div>
        </div>
        <div><p className="text-xs text-muted">Memberships</p><p className="text-lg font-extrabold">{list.data.length}</p></div>
        <div><p className="text-xs text-muted">Renewing each month</p><p className="text-lg font-extrabold">{formatKalam(monthly)}</p></div>
        <div className="ml-auto flex flex-wrap gap-2">
          <a href={list.topUpUrl} target="_blank" rel="noreferrer"><Button variant="outline" size="sm">Add Kalam</Button></a>
          <a href={list.manageUrl} target="_blank" rel="noreferrer"><Button variant="outline" size="sm">Payments on {PLATFORM_NAME}</Button></a>
        </div>
      </Card>
      {topUp && <p role="alert" className="text-sm">Your wallet does not have enough Kalam. <a href={topUp} target="_blank" rel="noreferrer" className="font-bold text-brand hover:underline">Add Kalam on {PLATFORM_NAME}</a>, then try again.</p>}

      {list.data.length === 0 ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faCrown} title="You are not a member of any channel yet" message="Open a channel to see the membership tiers it offers. Members pay monthly from their Kalam wallet and can cancel any time." action={<Link to="/"><Button variant="gold">Find channels</Button></Link>} />
        </div>
      ) : (
        <ul className="space-y-3">
          {list.data.map((m) => (
            <li key={m.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-line bg-white p-4 shadow-sm transition hover:shadow-md">
              <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand text-lg font-extrabold text-white">{m.channelName.charAt(0).toUpperCase() || '?'}</span>
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="min-w-0 truncate text-base font-bold">
                    {m.channelExists === false ? m.channelName || 'A deleted channel' : <Link to={channelPath(m.channelId)} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-brand hover:underline">{m.channelName}</Link>}
                  </h2>
                  <Badge variant="category"><Icon icon={faCrown} size={10} className="text-gold" />{m.tierName}</Badge>
                  <Badge variant={STATUS[m.status].variant}>{STATUS[m.status].label}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {m.host && <>By {m.host} · </>}<MembershipStatus m={m} />
                  {m.channelExists === false && ' This channel was deleted.'}
                </p>
                {m.channelExists !== false && (
                  <label className="relative z-10 mt-2 inline-flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={m.listed !== false} onChange={(e) => void setListed(m.channelId, e.target.checked)} className="size-4 accent-current" />
                    Show my name on the supporters list
                  </label>
                )}
              </div>
              <div className="relative z-10 flex flex-wrap gap-2">
                {m.channelExists !== false && <Link to={`${channelPath(m.channelId)}#membership`}><Button size="sm" variant="outline">Change tier</Button></Link>}
                <MembershipActions m={m} onChanged={load} onTopUp={setTopUp} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted">Memberships are paid from your Kalam wallet on {PLATFORM_NAME}: the channel's fee plus the platform commission. A dearer tier starts at once, with your unused days taken off; a cheaper one starts at your next renewal. Payments are not refunded.</p>
    </div>
  )
}
