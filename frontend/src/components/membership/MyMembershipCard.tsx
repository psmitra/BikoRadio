import { faIdCard, faUser } from '@fortawesome/free-solid-svg-icons'
import type { Membership, Plan } from '../../types'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import Skeleton from '../ui/Skeleton'

interface Props {
  membership: Membership
  /** the plan record for membership.planId; null while plans load */
  plan: Plan | null
  onChoosePlan: () => void
  onCancel: () => void
}

/** "Your membership": shows what you are on now and updates as soon as you join or cancel. */
export default function MyMembershipCard({ membership, plan, onChoosePlan, onCancel }: Props) {
  const paid = membership.planId !== 'listener'
  const since = membership.since ? new Date(membership.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null

  return (
    <Card aria-labelledby="my-membership-title">
      <h2 id="my-membership-title" className="flex items-center gap-2.5 text-xl font-bold">
        <Icon icon={faIdCard} className="text-brand" size={18} />
        Your membership
      </h2>

      {plan === null ? (
        <Skeleton className="mt-4 h-24 w-full" />
      ) : (
        <>
          <div className="mt-4 flex items-center gap-3" aria-live="polite">
            <span aria-hidden="true" className="grid size-[46px] shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
              <Icon icon={faUser} size={18} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold">{paid ? `${plan.name} member` : 'Not a member yet'}</p>
              <p className="text-xs text-muted">
                {plan.name} plan · {paid ? `$${plan.price}/month` : 'Free'}
                {paid && since && <> · since {since}</>}
              </p>
            </div>
          </div>

          {paid ? (
            <div className="mt-4 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={onChoosePlan}>Change plan</Button>
              <Button variant="danger" className="flex-1" onClick={onCancel}>Cancel</Button>
            </div>
          ) : (
            <Button variant="gold" className="mt-4 w-full py-3" onClick={onChoosePlan}>Join membership</Button>
          )}
          <p className="mt-3 text-center text-xs text-muted">Cancel any time. No hidden fees.</p>
        </>
      )}
    </Card>
  )
}
