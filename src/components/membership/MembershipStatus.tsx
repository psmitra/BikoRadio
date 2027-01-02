import type { Membership } from '../../services/memberships'
import { formatMoney } from '../../services/memberships'
import { formatDayMonth } from '../../utils/format'

/** One line saying where a membership stands: when it renews and for how much, or when it ends. */
export default function MembershipStatus({ m }: { m: Membership }) {
  if (m.status === 'payment_due') {
    return (
      <span className="text-live">
        Payment due{m.renewalTotal != null && <>: {formatMoney(m.renewalTotal, m.currency)}</>}.{m.graceEndsAt && <> Stays on until {formatDayMonth(m.graceEndsAt)}.</>}
      </span>
    )
  }
  if (m.status === 'ending') return <span>Ends on {m.periodEnd ? formatDayMonth(m.periodEnd) : 'the end of this period'}. It will not renew.</span>
  return (
    <span>
      Renews on {m.periodEnd ? formatDayMonth(m.periodEnd) : 'its next date'}
      {m.renewalTotal != null && <> for {formatMoney(m.renewalTotal, m.currency)}</>}
      {m.nextTierName && <>, as {m.nextTierName}</>}.
    </span>
  )
}
