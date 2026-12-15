import { faCheck } from '@fortawesome/free-solid-svg-icons'
import type { Plan, PlanId } from '../../types'
import Badge from '../ui/Badge'
import Button, { type ButtonVariant } from '../ui/Button'
import Icon from '../ui/Icon'

const ORDER: Record<PlanId, number> = { listener: 0, member: 1, champion: 2 }

interface Props {
  plan: Plan
  /** the plan you are on now */
  currentPlanId: PlanId
  busy?: boolean
  onSelect: (plan: Plan) => void
}

function actionFor(plan: Plan, currentPlanId: PlanId): { label: string; variant: ButtonVariant } {
  if (plan.id === 'listener') return { label: currentPlanId === 'listener' ? 'Current plan' : 'Switch to free', variant: 'outline' }
  if (plan.id === 'member') return { label: currentPlanId === 'listener' ? 'Join as Member' : ORDER[currentPlanId] > ORDER.member ? 'Switch to Member' : 'Join as Member', variant: 'gold' }
  return { label: currentPlanId === 'listener' ? 'Join as Champion' : 'Switch to Champion', variant: 'primary' }
}

export default function PricingCard({ plan, currentPlanId, busy = false, onSelect }: Props) {
  const isCurrent = plan.id === currentPlanId
  const action = actionFor(plan, currentPlanId)

  return (
    <article
      aria-labelledby={`plan-${plan.id}-name`}
      className={`relative flex flex-col rounded-lg bg-white p-6 shadow-sm ${plan.popular ? 'border-2 border-gold shadow-lg shadow-gold/20' : 'border border-line'}`}
    >
      {plan.popular && (
        <Badge variant="popular" className="absolute -top-3 right-5 px-3 py-1.5">MOST POPULAR</Badge>
      )}
      <h3 id={`plan-${plan.id}-name`} className="text-lg font-extrabold">{plan.name}</h3>
      <p className="text-[13px] text-muted">{plan.tagline}</p>

      <p className="mt-4 flex items-baseline gap-1.5 border-b border-line-soft pb-5">
        <span className="text-4xl font-extrabold leading-none">${plan.price}</span>
        <span className="text-[13px] text-muted">/month</span>
      </p>

      <ul className="mt-5 flex-1 space-y-3 text-sm">
        {plan.perks.map((perk) => (
          <li key={perk} className="flex items-start gap-3">
            <Icon icon={faCheck} size={13} className="mt-1 shrink-0 text-green" />
            <span>{perk}</span>
          </li>
        ))}
      </ul>

      <Button
        variant={isCurrent ? 'outline' : action.variant}
        className="mt-6 w-full py-3"
        disabled={isCurrent || busy}
        aria-label={isCurrent ? `${plan.name} is your current plan` : `${action.label} for $${plan.price} a month`}
        onClick={() => onSelect(plan)}
      >
        {isCurrent ? 'Current plan' : action.label}
      </Button>
    </article>
  )
}
