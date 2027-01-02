import { useEffect, useState } from 'react'
import { getChannelMembership, MembershipProblem, saveChannelPrices, signInForMemberships, type ChannelMembership } from '../../services/memberships'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import Skeleton from '../ui/Skeleton'
import { useToast } from '../ui/useToast'

interface Props {
  channel: { id: string; name: string } | null
  onClose: () => void
  onSaved?: (page: ChannelMembership) => void
}

/**
 * The owner decides what each tier of a channel costs a month. The tiers and what they give come from the admin;
 * a tier without a fee is not sold, and a channel without any fee is free.
 */
export default function PricesModal({ channel, onClose, onSaved }: Props) {
  const toast = useToast()
  const [page, setPage] = useState<ChannelMembership | null>(null)
  const [fees, setFees] = useState<Record<number, string>>({})
  const [problem, setProblem] = useState<MembershipProblem | null>(null)
  const [busy, setBusy] = useState(false)
  const id = channel?.id

  useEffect(() => {
    if (!id) return
    let stale = false
    setPage(null)
    setProblem(null)
    getChannelMembership(id)
      .then((p) => {
        if (stale) return
        setPage(p)
        setFees(Object.fromEntries(p.tiers.map((t) => [t.tier, t.offer ? String(t.offer.price) : ''])))
      })
      .catch((e) => !stale && setProblem(e instanceof MembershipProblem ? e : new MembershipProblem('Could not load the membership tiers.')))
    return () => {
      stale = true
    }
  }, [id])

  const save = async () => {
    if (!channel || !page) return
    const prices: Record<number, number | null> = {}
    let last: number | null = null
    for (const t of page.tiers) {
      const text = (fees[t.tier] ?? '').trim()
      if (!text) {
        prices[t.tier] = null
        continue
      }
      const n = Number(text)
      // 0 is a free tier; never below 0. A higher tier costs more than the one below, but several may be free.
      if (!Number.isFinite(n) || n < 0) return setProblem(new MembershipProblem(`The fee of ${t.name} must be 0 (free) or more, or empty.`))
      if (last !== null && (n < last || (n === last && n !== 0))) return setProblem(new MembershipProblem(`${t.name} must cost more than the tier below it.`))
      last = n
      prices[t.tier] = n
    }
    setBusy(true)
    setProblem(null)
    try {
      const saved = await saveChannelPrices(channel.id, prices)
      onSaved?.(saved)
      const sold = saved.tiers.filter((t) => t.offer).length
      toast.success({ title: 'Membership fees saved', message: sold ? `“${channel.name}” now sells ${sold} tier${sold === 1 ? '' : 's'}.` : `“${channel.name}” is free: it sells no membership.` })
      onClose()
    } catch (e) {
      setProblem(e instanceof MembershipProblem ? e : new MembershipProblem('Could not save. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const members = page?.members?.reduce((a, b) => a + b, 0) ?? 0

  return (
    <Modal
      open={!!channel}
      onClose={onClose}
      size="lg"
      title="Membership fees"
      description={channel ? `What a month of each tier costs on “${channel.name}”. Leave a tier empty to not sell it; leave all empty to keep the channel free.` : undefined}
      footer={page ? <><Button variant="outline" onClick={onClose} disabled={busy}>Close</Button><Button onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save fees'}</Button></> : <Button variant="outline" onClick={onClose}>Close</Button>}
    >
      {problem?.code === 'reauth' ? (
        <div className="space-y-3 text-sm">
          <p>Memberships were added after you last signed in. Sign in again to set them up.</p>
          <Button onClick={signInForMemberships}>Sign in again</Button>
        </div>
      ) : !page ? (
        problem ? <p role="alert" className="text-sm text-live">{problem.message}</p> : <div className="space-y-3" aria-busy="true"><Skeleton className="h-24 rounded-lg" /><Skeleton className="h-24 rounded-lg" /></div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save() }}>
          <ul className="grid gap-3 sm:grid-cols-3">
            {page.tiers.map((t) => (
              <li key={t.tier} className="flex flex-col rounded-lg border border-line p-3">
                <label htmlFor={`fee-${t.tier}`} className="text-base font-extrabold">{t.name}</label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    id={`fee-${t.tier}`}
                    inputMode="decimal"
                    placeholder="Not sold"
                    value={fees[t.tier] ?? ''}
                    onChange={(e) => setFees((f) => ({ ...f, [t.tier]: e.target.value }))}
                    aria-describedby={`fee-unit-${t.tier}`}
                    className="h-10 w-full min-w-0 rounded-md border border-line px-3 text-[15px] outline-none focus:border-brand"
                  />
                  <span className="text-sm font-bold text-muted">{page.priceCurrency ?? 'Kalam'}</span>
                </div>
                <p id={`fee-unit-${t.tier}`} className="mt-1 text-xs text-muted">{page.priceCurrency ?? 'Kalam'} a month{page.members && page.members[t.tier - 1] > 0 && <> · {page.members[t.tier - 1]} member{page.members[t.tier - 1] === 1 ? '' : 's'}</>}</p>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-muted">
                  {t.benefits.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          {problem && <p role="alert" className="text-sm font-bold text-live">{problem.message}</p>}
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
            <li>Enter 0 to make a tier free: members join it without paying.</li>
            <li>You get the whole fee. Members pay it plus a {page.commissionPercent}% platform commission on top{page.priceCurrency && <>, converted from {page.priceCurrency} to the currency of their own wallet</>}.</li>
            <li>What each tier gives is the same on every channel and is written by the platform.</li>
            <li>A changed fee applies from each member's next renewal.{members > 0 && ' Members of a tier you stop selling keep it until the end of the month they paid for.'}</li>
            <li>Your earnings arrive in your Kalam wallet and can be spent after 7 days. See them under Memberships, “My channels’ members”.</li>
          </ul>
        </form>
      )}
    </Modal>
  )
}
