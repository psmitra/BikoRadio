import { useState } from 'react'
import { cancelMembership, MembershipProblem, payMembership, resumeMembership, type Membership, type MembershipChange } from '../../services/memberships'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { useToast } from '../ui/useToast'
import { formatDayMonth } from '../../utils/format'

interface Props {
  m: Membership
  /** called with the platform's answer after cancel, resume or pay */
  onChanged: (change: MembershipChange) => void
  onTopUp?: (url: string) => void
}

/** Cancel, resume, or pay a waiting renewal: the same three things the main platform offers. */
export default function MembershipActions({ m, onChanged, onTopUp }: Props) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)

  const run = async (action: (id: string) => Promise<MembershipChange>, done: string) => {
    setBusy(true)
    try {
      onChanged(await action(m.channelId))
      toast.success({ title: done })
      setConfirm(false)
    } catch (e) {
      const p = e instanceof MembershipProblem ? e : null
      toast.error({ title: 'That did not work', message: p?.message ?? 'Please try again.' })
      if (p?.code === 'insufficient_balance' && p.topUpUrl) onTopUp?.(p.topUpUrl)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {m.status === 'payment_due' && <Button size="sm" disabled={busy} onClick={() => void run(payMembership, 'Membership renewed')}>Pay now</Button>}
      {m.status === 'ending' && m.cancelled && <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(resumeMembership, 'Your membership will renew again')}>Resume</Button>}
      {(m.status === 'active' || m.status === 'payment_due') && <Button size="sm" variant="danger" disabled={busy} onClick={() => setConfirm(true)}>Cancel</Button>}

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Cancel this membership?"
        footer={<><Button variant="outline" onClick={() => setConfirm(false)} disabled={busy}>Keep it</Button><Button variant="red" onClick={() => void run(cancelMembership, 'Membership cancelled')} disabled={busy}>Cancel membership</Button></>}
      >
        <p className="text-sm">
          {m.status === 'payment_due'
            ? <>Your {m.tierName} membership of <strong>{m.channelName}</strong> is waiting for payment, so it ends straight away.</>
            : <>Your {m.tierName} membership of <strong>{m.channelName}</strong> stays on until {m.periodEnd ? formatDayMonth(m.periodEnd) : 'the end of the paid month'} and then stops. Nothing is refunded, and you can resume it before then.</>}
        </p>
      </Modal>
    </>
  )
}
