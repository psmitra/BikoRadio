import { faBan, faBell, faBookmark, faComment, faCrown, faHeart, faPhone, faStar, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { useState } from 'react'
import FaqAccordion from '../components/membership/FaqAccordion'
import MyMembershipCard from '../components/membership/MyMembershipCard'
import PricingCard from '../components/membership/PricingCard'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import Modal from '../components/ui/Modal'
import ProgressBar from '../components/ui/ProgressBar'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { FAQ, MEMBERSHIP_STATS, WHERE_IT_GOES } from '../data/membership'
import { useAsyncData } from '../hooks/useAsyncData'
import { cancelMembership, getMyMembership, getPlans, joinPlan } from '../services/api'
import { useMembership } from '../services/store'
import type { Plan } from '../types'

const BENEFITS: { icon: IconDefinition; title: string; text: string }[] = [
  { icon: faComment, title: 'Member chat', text: 'A private room with hosts and fellow members.' },
  { icon: faBell, title: 'Show reminders', text: 'Get notified before your favourite shows start.' },
  { icon: faBookmark, title: 'Saved replays', text: 'Keep a personal library of episodes to revisit.' },
  { icon: faPhone, title: 'Priority call-in', text: 'Skip ahead in the queue to join the conversation.' },
  { icon: faBan, title: 'Ad-free listening', text: 'Uninterrupted shows, supported by you.' },
  { icon: faStar, title: 'Supporter badge', text: 'Stand out in chat and on the supporters wall.' },
]

export default function Membership() {
  const toast = useToast()
  const plansQ = useAsyncData(getPlans)
  const myQ = useAsyncData(getMyMembership)
  // The store is the live source (so the page updates the moment you join or cancel);
  // getMyMembership() provides the loading and error states.
  const [membership] = useMembership()

  const [joining, setJoining] = useState<Plan | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const plans = plansQ.data
  const current = plans?.find((p) => p.id === membership.planId) ?? null
  const paid = membership.planId !== 'listener'
  const loading = (plansQ.status === 'loading' && !plans) || (myQ.status === 'loading' && !myQ.data)
  const failed = (plansQ.status === 'error' && !plans) || (myQ.status === 'error' && !myQ.data)

  const scrollToPlans = () => document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const selectPlan = (plan: Plan) => {
    if (plan.id === 'listener') setCancelOpen(true) // choosing the free plan means leaving the paid one
    else setJoining(plan)
  }

  const confirmJoin = async () => {
    if (!joining) return
    setBusy(true)
    try {
      await joinPlan(joining.id)
      toast.success({ title: `You’re a ${joining.name}!`, message: 'Thank you for supporting Biko Radio. This is a demo, so no payment was taken.' })
      setJoining(null)
    } catch {
      toast.error({ title: 'Could not join', message: 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const confirmCancel = async () => {
    setBusy(true)
    try {
      await cancelMembership()
      toast.success({ title: 'Membership cancelled', message: 'You’re back on the free Listener plan.' })
      setCancelOpen(false)
    } catch {
      toast.error({ title: 'Could not cancel', message: 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <section aria-labelledby="membership-title" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-lg border border-line border-t-[6px] border-t-gold bg-white px-6 py-7 shadow-sm sm:px-8">
        <div className="max-w-xl">
          <h1 id="membership-title" className="flex items-center gap-3 text-3xl font-extrabold sm:text-4xl">
            <Icon icon={faCrown} className="text-gold" size={30} />
            Become a member
          </h1>
          <p className="mt-3 text-base text-muted">Support independent voices and help keep Biko Radio on air — and unlock extras made for our most loyal listeners.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <dl className="flex gap-8 text-center">
            <div>
              <dd className="text-2xl font-extrabold leading-none">{MEMBERSHIP_STATS.members}</dd>
              <dt className="mt-1 text-xs text-muted">members</dt>
            </div>
            <div>
              <dd className="text-2xl font-extrabold leading-none">{MEMBERSHIP_STATS.channelsFunded}</dd>
              <dt className="mt-1 text-xs text-muted">channels funded</dt>
            </div>
          </dl>
          <Button variant="gold" className="px-6 py-3" onClick={scrollToPlans}>{paid ? 'Change plan' : 'Join membership'}</Button>
        </div>
      </section>

      {failed ? (
        <div className="rounded-lg border border-line bg-white">
          <EmptyState
            tone="error"
            icon={faTriangleExclamation}
            title="We couldn’t load the plans"
            message="Check your connection and try again."
            action={<Button onClick={() => { plansQ.reload(); myQ.reload() }}>Try again</Button>}
          />
        </div>
      ) : (
        <div className="grid items-start gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_23.5rem]">
          <div className="min-w-0 space-y-5">
            <section id="plans" aria-label="Membership plans" className="@container scroll-mt-24 pt-3">
              {loading || !plans ? (
                <div className="grid gap-5 @min-[720px]:grid-cols-3" aria-busy="true">
                  {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[420px] rounded-lg" />)}
                </div>
              ) : (
                <div className="grid items-start gap-5 @min-[720px]:grid-cols-3">
                  {plans.map((p) => (
                    <PricingCard key={p.id} plan={p} currentPlanId={membership.planId} busy={busy} onSelect={selectPlan} />
                  ))}
                </div>
              )}
            </section>

            <Card aria-labelledby="benefits-title" className="@container">
              <h2 id="benefits-title" className="text-xl font-bold">What members get</h2>
              <ul className="mt-5 grid gap-x-6 gap-y-5 @min-[520px]:grid-cols-2 @min-[820px]:grid-cols-3">
                {BENEFITS.map((b) => (
                  <li key={b.title} className="flex items-start gap-3">
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                      <Icon icon={b.icon} size={16} />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold">{b.title}</h3>
                      <p className="text-[13px] text-muted">{b.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <aside aria-label="Your membership and questions" className="space-y-5">
            <MyMembershipCard membership={membership} plan={current} onChoosePlan={scrollToPlans} onCancel={() => setCancelOpen(true)} />

            <Card aria-labelledby="where-title">
              <h2 id="where-title" className="flex items-center gap-2.5 text-xl font-bold">
                <Icon icon={faHeart} className="text-live" size={18} />
                Where it goes
              </h2>
              <ul className="mt-4 space-y-3.5">
                {WHERE_IT_GOES.map((row) => (
                  <li key={row.label}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
                      <span>{row.label}</span>
                      <span className="font-bold">{row.percent}%</span>
                    </div>
                    <ProgressBar value={row.percent} label={`${row.label}: ${row.percent}% of every dollar`} size="sm" />
                  </li>
                ))}
              </ul>
            </Card>

            <FaqAccordion items={FAQ} />
          </aside>
        </div>
      )}

      <Modal
        title={joining ? `Join as ${joining.name}?` : 'Join'}
        description={joining ? `$${joining.price} per month. You can cancel any time.` : undefined}
        size="sm"
        open={joining !== null}
        onClose={() => setJoining(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setJoining(null)}>Not now</Button>
            <Button variant="gold" disabled={busy} onClick={() => void confirmJoin()}>{busy ? 'Joining…' : `Confirm ${joining?.name ?? ''}`}</Button>
          </>
        }
      >
        <ul className="space-y-2 text-sm">
          {joining?.perks.map((perk) => <li key={perk}>• {perk}</li>)}
        </ul>
        <p className="mt-4 rounded-md bg-brand-soft px-3 py-2 text-xs text-muted">Demo only: no payment is taken and nothing is charged.</p>
      </Modal>

      <Modal
        title="Cancel your membership?"
        description="You’ll go back to the free Listener plan right away."
        size="sm"
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Keep my plan</Button>
            <Button variant="red" disabled={busy} onClick={() => void confirmCancel()}>{busy ? 'Cancelling…' : 'Cancel membership'}</Button>
          </>
        }
      >
        <p className="text-sm text-muted">You can rejoin whenever you like.</p>
      </Modal>
    </div>
  )
}
