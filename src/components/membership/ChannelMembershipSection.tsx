import { faCheck, faCrown } from '@fortawesome/free-solid-svg-icons'
import { useCallback, useEffect, useState } from 'react'
import { formatKalam, formatMoney, getChannelMembership, joinTier, MembershipProblem, signInForMemberships, type ChannelMembership, type Tier } from '../../services/memberships'
import { formatDayMonth } from '../../utils/format'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Icon from '../ui/Icon'
import Modal from '../ui/Modal'
import SectionHeader from '../ui/SectionHeader'
import Skeleton from '../ui/Skeleton'
import { useToast } from '../ui/useToast'
import MembershipActions from './MembershipActions'
import MembershipStatus from './MembershipStatus'
import PricesModal from './PricesModal'
import SupportersList from './SupportersList'

const ACTION: Record<string, string> = { new: 'Join', upgrade: 'Upgrade', scheduled: 'Switch at renewal', keep: 'Keep this tier' }

interface Props {
  channel: { id: string; name: string; mine?: boolean; memberFrom?: number | null }
}

/**
 * The membership part of a channel's page: the tiers it sells with what each gives and costs, joining and changing
 * tier, and your membership there. A free channel shows nothing to visitors; its owner sees how to set fees.
 */
export default function ChannelMembershipSection({ channel }: Props) {
  const toast = useToast()
  const [page, setPage] = useState<ChannelMembership | null>(null)
  const [problem, setProblem] = useState<MembershipProblem | null>(null)
  const [picked, setPicked] = useState<Tier | null>(null)
  const [busy, setBusy] = useState(false)
  const [pricing, setPricing] = useState(false)
  const [topUp, setTopUp] = useState<string | null>(null)
  const paid = channel.memberFrom != null
  // a free channel has nothing to ask the platform about, unless it is yours
  const wanted = paid || !!channel.mine

  const load = useCallback(() => {
    if (!wanted) return
    getChannelMembership(channel.id).then(
      (p) => (setPage(p), setProblem(null)),
      (e) => setProblem(e instanceof MembershipProblem ? e : new MembershipProblem('Memberships could not be loaded.')),
    )
  }, [channel.id, wanted])
  useEffect(load, [load])

  if (!wanted) return null
  const heading = <SectionHeader title="Membership" badge={<Icon icon={faCrown} size={16} className="text-gold" />} action={channel.mine && page ? <Button size="sm" variant="outline" onClick={() => setPricing(true)}>Set fees</Button> : undefined} />

  if (!page) {
    return (
      <section id="membership" aria-label="Membership" className="space-y-3">
        {heading}
        {problem?.code === 'reauth' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4 text-sm">
            <span>Memberships were added after you last signed in. Sign in again to see this channel's tiers.</span>
            <Button size="sm" onClick={signInForMemberships}>Sign in again</Button>
          </div>
        ) : problem ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4 text-sm"><span>{problem.message}</span><Button size="sm" variant="outline" onClick={load}>Try again</Button></div>
        ) : (
          <Skeleton className="h-40 rounded-lg" />
        )}
      </section>
    )
  }

  const sold = page.tiers.filter((t) => t.offer)
  const m = page.membership
  if (!channel.mine && !sold.length && !m) return null

  const join = async () => {
    if (!picked) return
    setBusy(true)
    try {
      const res = await joinTier(channel.id, picked.tier)
      const when = res.membership?.periodEnd ? formatDayMonth(res.membership.periodEnd) : ''
      toast.success(
        res.mode === 'scheduled'
          ? { title: `Changing to ${picked.name}`, message: `It starts at your next renewal${when ? ` on ${when}` : ''}.` }
          : res.mode === 'keep'
            ? { title: `Staying on ${picked.name}` }
            : { title: `You are a ${picked.name} member`, message: `Thank you for supporting “${channel.name}”.${when ? ` It renews on ${when}.` : ''}` },
      )
      setPicked(null)
      setTopUp(null)
      load()
    } catch (e) {
      const p = e instanceof MembershipProblem ? e : null
      if (p?.code === 'reauth') return signInForMemberships()
      if (p?.code === 'insufficient_balance') setTopUp(p.topUpUrl ?? page.topUpUrl)
      toast.error({ title: 'Could not join', message: p?.message ?? 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const offer = picked?.offer
  // the channel's fee is in its currency, what you pay in your wallet's
  const converted = !!offer && !!offer.currency && !!offer.totalCurrency && offer.currency !== offer.totalCurrency
  const short = !!offer && offer.mode !== 'scheduled' && offer.mode !== 'keep' && page.balance < offer.total

  return (
    <section id="membership" aria-label="Membership" className="space-y-3">
      {heading}

      {m && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/60 bg-cream p-4">
          <p className="min-w-0 text-sm">
            <strong>You are a {m.tierName} member.</strong> <MembershipStatus m={m} />
          </p>
          <div className="flex flex-wrap gap-2">
            <MembershipActions m={m} onChanged={load} onTopUp={setTopUp} />
          </div>
        </div>
      )}
      {topUp && !picked && (
        <p className="text-sm">Your wallet has {formatKalam(page.balance, page.currency)}. <a href={topUp} target="_blank" rel="noreferrer" className="font-bold text-brand hover:underline">Add Kalam on the main platform</a>, then try again.</p>
      )}

      {channel.mine && !sold.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4 text-sm">
          <span>This channel is free. Set a monthly fee for up to three tiers to let listeners support it.</span>
          <Button size="sm" variant="gold" onClick={() => setPricing(true)}>Set fees</Button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(channel.mine ? page.tiers : sold).map((t) => {
            const o = t.offer
            const current = o?.mode === 'current' || (m?.tier === t.tier && o?.mode === 'keep')
            return (
              <li key={t.tier} className={`flex flex-col rounded-lg border bg-white p-5 shadow-sm ${current ? 'border-gold ring-1 ring-gold' : 'border-line'} ${o ? '' : 'opacity-60'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold">{t.name}</h3>
                  {current && <Badge variant="category">Your tier</Badge>}
                  {m?.nextTier === t.tier && <Badge variant="category">From next renewal</Badge>}
                </div>
                {o ? (
                  <p className="mt-1"><span className="text-2xl font-extrabold">{o.price === 0 ? 'Free' : formatMoney(o.price, o.currency)}</span>{o.price > 0 && <span className="text-sm text-muted"> / month</span>}</p>
                ) : (
                  <p className="mt-1 text-sm text-muted">Not sold on this channel</p>
                )}
                {o && o.price > 0 && !channel.mine && <p className="text-xs text-muted">You pay {o.credit > 0 ? formatMoney(o.price * (1 + page.commissionPercent / 100), o.currency) : formatMoney(o.total, o.totalCurrency)} a month, with the {page.commissionPercent}% commission</p>}
                {channel.mine && page.members && o && <p className="text-xs text-muted">{page.members[t.tier - 1]} member{page.members[t.tier - 1] === 1 ? '' : 's'}</p>}
                <ul className="my-4 flex-1 space-y-2 text-sm">
                  {t.benefits.map((b) => <li key={b} className="flex gap-2"><Icon icon={faCheck} size={12} className="mt-1 shrink-0 text-brand" />{b}</li>)}
                </ul>
                {o && !channel.mine && (
                  o.mode === 'current'
                    ? <Button variant="outline" disabled>Your tier</Button>
                    : <Button variant={o.mode === 'new' || o.mode === 'upgrade' ? 'gold' : 'outline'} onClick={() => (setTopUp(null), setPicked(t))}>{ACTION[o.mode] ?? 'Join'}</Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Modal
        open={!!picked}
        onClose={() => setPicked(null)}
        size="sm"
        title={picked ? `${ACTION[offer?.mode ?? 'new'] ?? 'Join'}: ${picked.name}` : ''}
        footer={<><Button variant="outline" onClick={() => setPicked(null)} disabled={busy}>Not now</Button><Button variant="gold" onClick={() => void join()} disabled={busy}>{busy ? 'Working…' : offer?.mode === 'scheduled' || offer?.mode === 'keep' ? 'Confirm' : `Pay ${formatMoney(offer?.total ?? 0, offer?.totalCurrency)}`}</Button></>}
      >
        {picked && offer && (
          <div className="space-y-3 text-sm">
            {offer.mode === 'scheduled' ? (
              <p>You stay on your current tier until {m?.periodEnd ? formatDayMonth(m.periodEnd) : 'your next renewal'}. From then on you are a <strong>{picked.name}</strong> member of “{channel.name}” for {formatMoney(offer.total, offer.totalCurrency)} a month. Nothing is charged now.</p>
            ) : offer.mode === 'keep' ? (
              <p>Your planned change is dropped and you stay a <strong>{picked.name}</strong> member. Nothing is charged now.</p>
            ) : (
              <>
                <p>{offer.mode === 'upgrade' ? <>Your membership of “{channel.name}” becomes <strong>{picked.name}</strong> right now, for a new month.</> : <>You become a <strong>{picked.name}</strong> member of “{channel.name}”. It renews every month until you cancel.</>}</p>
                <dl className="space-y-1 rounded-md bg-surface p-3">
                  <div className="flex justify-between"><dt>{picked.name}, one month</dt><dd>{formatMoney(offer.price, offer.currency)}</dd></div>
                  {offer.credit > 0 && <div className="flex justify-between"><dt>Unused days of your current tier</dt><dd>− {formatMoney(offer.credit, offer.currency)}</dd></div>}
                  {converted && <div className="flex justify-between"><dt>In your currency, at today's rate</dt><dd>{formatMoney(offer.total - offer.commission, offer.totalCurrency)}</dd></div>}
                  <div className="flex justify-between"><dt>Platform commission ({page.commissionPercent}%)</dt><dd>{formatMoney(offer.commission, offer.totalCurrency)}</dd></div>
                  <div className="flex justify-between border-t border-line pt-1 font-extrabold"><dt>You pay now</dt><dd>{formatMoney(offer.total, offer.totalCurrency)}</dd></div>
                </dl>
                <p className={short ? 'font-bold text-live' : 'text-muted'}>Your wallet: {formatKalam(page.balance, page.currency)}.{short && ' That is not enough.'}</p>
                {(short || topUp) && (topUp ?? page.topUpUrl) && <p><a href={topUp ?? page.topUpUrl ?? '#'} target="_blank" rel="noreferrer" className="font-bold text-brand hover:underline">Add Kalam on the main platform</a>, then come back and pay.</p>}
                <p className="text-xs text-muted">Paid from your Kalam wallet. Payments are not refunded; cancel any time and it stays on until the end of the paid month.{converted && ' Each renewal is converted at the rate of that day.'}</p>
              </>
            )}
          </div>
        )}
      </Modal>

      {paid && <SupportersList key={`${page.membership?.tier ?? 0}-${page.membership?.listed !== false}`} channelId={channel.id} />}

      <PricesModal channel={pricing ? channel : null} onClose={() => setPricing(false)} onSaved={setPage} />
    </section>
  )
}
