import { faCrown, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PLATFORM_NAME } from '../../services/auth'
import { EARNINGS_PAGE_SIZE, formatKalam, formatMoney, getEarningMembers, getEarningPayments, getHostEarnings, MembershipProblem, signInForMemberships, type EarningMember, type EarningPayment, type EarningsPage, type HostEarnings } from '../../services/memberships'
import Avatar from '../ui/Avatar'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Card from '../ui/Card'
import { channelPath } from '../ui/ChannelLink'
import EmptyState from '../ui/EmptyState'
import FilterPills from '../ui/FilterPills'
import Skeleton from '../ui/Skeleton'
import { inZone } from '../../utils/zone'

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', inZone({ day: 'numeric', month: 'short', year: 'numeric' })) : '')

const STATUS: Record<EarningMember['status'], { label: string; variant: 'live' | 'category' | 'offline' }> = {
  active: { label: 'Active', variant: 'category' },
  ending: { label: 'Ending', variant: 'offline' },
  payment_due: { label: 'Payment due', variant: 'live' },
  ended: { label: 'Ended', variant: 'offline' },
}
const KIND: Record<string, string> = { new: 'Joined', renewal: 'Renewal', upgrade: 'Upgrade' }
const VIEWS = [
  { value: 'members', label: 'Members' },
  { value: 'payments', label: 'Payments' },
] as const
type View = (typeof VIEWS)[number]['value']

const th = 'px-3 py-2 text-left text-xs font-bold text-muted whitespace-nowrap'
const td = 'px-3 py-3 align-top text-sm'
const right = 'text-right tabular-nums whitespace-nowrap'

/**
 * For a host: everyone who is a member of their channels, what each renewal brings, and every payment received
 * with when it can be spent. Read only; the money itself lives in the Kalam wallet on the main platform.
 */
export default function HostEarningsPanel() {
  const [data, setData] = useState<HostEarnings | null>(null)
  const [problem, setProblem] = useState<MembershipProblem | null>(null)
  const [view, setView] = useState<View>('members')
  const [channel, setChannel] = useState('')

  const load = useCallback(() => {
    getHostEarnings().then(
      (d) => (setData(d), setProblem(null)),
      (e) => setProblem(e instanceof MembershipProblem ? e : new MembershipProblem('Your members could not be loaded.')),
    )
  }, [])
  useEffect(load, [load])

  // The tables come from the backend a page at a time; changing the table or the channel starts at page 1.
  const listKey = `${view}|${channel}`
  const [at, setAt] = useState({ key: listKey, page: 1 })
  const page = at.key === listKey ? at.page : 1
  const [rows, setRows] = useState<{ key: string; members?: EarningsPage<EarningMember>; payments?: EarningsPage<EarningPayment> } | null>(null)
  const [rowsFailed, setRowsFailed] = useState<string | null>(null)
  const [again, setAgain] = useState(0)
  const pageKey = `${listKey}|${page}`
  useEffect(() => {
    let stale = false
    const got = view === 'members' ? getEarningMembers(page, channel).then((members) => ({ key: pageKey, members })) : getEarningPayments(page, channel).then((payments) => ({ key: pageKey, payments }))
    got.then(
      (r) => !stale && (setRows(r), setRowsFailed(null)),
      () => !stale && setRowsFailed(pageKey),
    )
    return () => {
      stale = true
    }
  }, [pageKey, view, page, channel, again])
  const shown = rows?.members ?? rows?.payments ?? null
  const loadingRows = rows?.key !== pageKey && rowsFailed !== pageKey

  if (!data) {
    if (problem?.code === 'reauth') {
      return (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState icon={faCrown} title="Sign in again to use memberships" message="Memberships were added after you last signed in." action={<Button onClick={signInForMemberships}>Sign in again</Button>} />
        </div>
      )
    }
    if (problem) {
      return (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState tone="error" icon={faTriangleExclamation} title="We couldn’t load your members" message={problem.message} action={<Button onClick={load}>Try again</Button>} />
        </div>
      )
    }
    return <div className="space-y-3" aria-busy="true"><Skeleton className="h-20 rounded-lg" /><Skeleton className="h-28 rounded-lg" /><Skeleton className="h-40 rounded-lg" /></div>
  }

  if (data.channels.length === 0) {
    return (
      <div className="rounded-lg border border-line bg-white">
        <EmptyState icon={faCrown} title="No members yet" message="Set a monthly fee for the tiers of a channel (the crown button on the channel, under My channels). Listeners can then join, and they will show up here with every payment." action={<Link to="/channels"><Button variant="gold">My channels</Button></Link>} />
      </div>
    )
  }

  const s = data.summary
  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div><p className="text-xs text-muted">Members now</p><p className="text-lg font-extrabold">{s.members}</p></div>
        <div><p className="text-xs text-muted">Renewals each month</p><p className="text-lg font-extrabold">{formatMoney(s.monthly, s.currency)}</p></div>
        <div><p className="text-xs text-muted">Earned so far</p><p className="text-lg font-extrabold">{formatMoney(s.earned, s.currency)}</p></div>
        <div><p className="text-xs text-muted">Held for 7 days</p><p className="text-lg font-extrabold">{formatMoney(s.held, s.currency)}</p></div>
        <div><p className="text-xs text-muted">Wallet you can spend</p><p className="text-lg font-extrabold">{formatKalam(data.balance, data.currency)}</p></div>
        <a href={data.walletUrl} target="_blank" rel="noreferrer" className="ml-auto"><Button variant="outline" size="sm">Wallet on {PLATFORM_NAME}</Button></a>
      </Card>

      <section aria-labelledby="by-channel">
        <h2 id="by-channel" className="mb-2 text-base font-extrabold">By channel</h2>
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[560px]">
            <thead className="border-b border-line bg-surface">
              <tr><th className={th}>Channel</th><th className={`${th} text-right`}>Members</th><th className={th}>Per tier</th><th className={`${th} text-right`}>Renewals each month</th><th className={`${th} text-right`}>Earned so far</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.channels.map((c) => (
                <tr key={c.channelId}>
                  <td className={`${td} font-bold`}>
                    {c.deleted ? <>{c.channelName} <span className="font-normal text-muted">(deleted)</span></> : <Link to={channelPath(c.channelId)} className="hover:text-brand hover:underline">{c.channelName}</Link>}
                  </td>
                  <td className={`${td} ${right}`}>{c.members}</td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{c.tiers.join(' · ')}</td>
                  <td className={`${td} ${right}`}>{formatMoney(c.monthly, c.currency)}</td>
                  <td className={`${td} ${right}`}>{formatMoney(c.earned, c.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-muted">Per tier: members of the first, second and third tier.</p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <FilterPills options={VIEWS} value={view} onChange={setView} label="Members or payments" />
        {data.channels.length > 1 && (
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="text-muted">Channel</span>
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="h-9 rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-brand">
              <option value="">All channels</option>
              {data.channels.map((c) => <option key={c.channelId} value={c.channelId}>{c.channelName}</option>)}
            </select>
          </label>
        )}
      </div>

      {rowsFailed === pageKey ? (
        <p role="alert" className="rounded-lg border border-line bg-white p-6 text-center text-sm">This list could not be loaded. <button type="button" onClick={() => setAgain((n) => n + 1)} className="font-bold text-brand hover:underline">Try again</button></p>
      ) : !rows || (loadingRows && (view === 'members' ? !rows.members : !rows.payments)) ? (
        <Skeleton className="h-40 rounded-lg" />
      ) : (
        <div aria-busy={loadingRows} className={loadingRows ? 'opacity-60' : ''}>
          {rows.members ? <MembersTable rows={rows.members.data} /> : <PaymentsTable rows={rows.payments?.data ?? []} />}
        </div>
      )}

      {shown && shown.total > EARNINGS_PAGE_SIZE && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted">
            {(shown.page - 1) * shown.size + 1} to {Math.min(shown.page * shown.size, shown.total)} of {shown.total} {view === 'members' ? 'members' : 'payments'}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1 || loadingRows} onClick={() => setAt({ key: listKey, page: page - 1 })}>Previous</Button>
            <Button variant="outline" size="sm" disabled={!shown.hasMore || loadingRows} onClick={() => setAt({ key: listKey, page: page + 1 })}>Next</Button>
          </div>
        </nav>
      )}

      <p className="text-xs text-muted">
        The totals are in your wallet's currency at today's rate, each channel in the currency of its fees, and what a member paid in theirs. You get the whole fee; the {s.commissionPercent}% platform commission is paid by the member on top. A payment arrives in your wallet at once and can be spent after 7 days. Payments are not refunded.
      </p>
    </div>
  )
}

function MembersTable({ rows }: { rows: EarningMember[] }) {
  if (rows.length === 0) return <p className="rounded-lg border border-line bg-white p-6 text-center text-sm text-muted">No members here yet.</p>
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full min-w-[760px]">
        <thead className="border-b border-line bg-surface">
          <tr><th className={th}>Member</th><th className={th}>Channel</th><th className={th}>Tier</th><th className={th}>Status</th><th className={th}>Member since</th><th className={th}>Next renewal</th><th className={`${th} text-right`}>Paid you so far</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((m) => (
            <tr key={m.id}>
              <td className={td}><span className="flex items-center gap-2"><Avatar name={m.name || '?'} image={m.photo} className="size-8 text-xs" /><span className="font-bold">{m.name || 'A member'}</span></span></td>
              <td className={td}>{m.channelName}</td>
              <td className={`${td} whitespace-nowrap`}>{m.tierName}{m.nextTierName && <span className="block text-xs text-muted">{m.nextTierName} from next renewal</span>}</td>
              <td className={td}><Badge variant={STATUS[m.status].variant}>{STATUS[m.status].label}</Badge></td>
              <td className={`${td} whitespace-nowrap`}>{day(m.startedAt)}</td>
              <td className={`${td} whitespace-nowrap`}>
                {m.status === 'ended' ? <span className="text-muted">Ended {day(m.endedAt ?? m.periodEnd)}</span>
                  : m.renewalAmount != null ? <>{day(m.periodEnd)}<span className="block text-xs text-muted">{m.status === 'payment_due' ? 'waiting for ' : 'brings '}{formatMoney(m.renewalAmount, m.currency)}</span></>
                  : <span className="text-muted">Ends {day(m.periodEnd)}, will not renew</span>}
              </td>
              <td className={`${td} ${right}`}>{formatMoney(m.earned, m.currency)}<span className="block text-xs text-muted">{m.payments} payment{m.payments === 1 ? '' : 's'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PaymentsTable({ rows }: { rows: EarningPayment[] }) {
  if (rows.length === 0) return <p className="rounded-lg border border-line bg-white p-6 text-center text-sm text-muted">No payments here yet.</p>
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full min-w-[820px]">
        <thead className="border-b border-line bg-surface">
          <tr><th className={th}>Date</th><th className={th}>Member</th><th className={th}>Channel</th><th className={th}>For</th><th className={`${th} text-right`}>You got</th><th className={`${th} text-right`}>Member paid</th><th className={th}>Payout</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((p) => (
            <tr key={p.id}>
              <td className={`${td} whitespace-nowrap`}>{day(p.at)}<span className="block text-xs text-muted">{p.orderNo}</span></td>
              <td className={`${td} font-bold`}>{p.name || 'A member'}</td>
              <td className={td}>{p.channelName}</td>
              <td className={`${td} whitespace-nowrap`}>{KIND[p.kind] ?? p.kind} · {p.tierName}<span className="block text-xs text-muted">{day(p.periodStart)} to {day(p.periodEnd)}</span></td>
              <td className={`${td} ${right} font-bold`}>{formatMoney(p.amount, p.currency)}{p.credit > 0 && <span className="block text-xs font-normal text-muted">fee {formatMoney(p.fee, p.currency)} − {formatMoney(p.credit, p.currency)} unused days</span>}</td>
              <td className={`${td} ${right}`}>{formatMoney(p.memberPaid, p.memberCurrency)}<span className="block text-xs text-muted">incl. {formatMoney(p.commission, p.memberCurrency)} commission</span></td>
              <td className={`${td} whitespace-nowrap`}>
                {p.payout === 'held' ? <>Held<span className="block text-xs text-muted">{p.availableAt ? `spendable from ${day(p.availableAt)}` : 'for 7 days'}</span></> : p.payout === 'refunded' ? 'Refunded' : 'In your wallet'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
