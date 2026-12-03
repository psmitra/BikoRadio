import type { Plan } from '../types'

export const PLANS: Plan[] = [
  {
    id: 'listener',
    name: 'Listener',
    tagline: 'Free for everyone',
    price: 0,
    perks: ['Listen live to all shows', 'Join the live chat', 'Call-in queue access', 'Browse replays'],
  },
  {
    id: 'member',
    name: 'Member',
    tagline: 'For regular listeners',
    price: 5,
    popular: true,
    perks: ['Everything in Listener', 'Member-only chat room', 'Show reminders', 'Saved replays & downloads', 'Supporter badge'],
  },
  {
    id: 'champion',
    name: 'Champion',
    tagline: 'Power the community',
    price: 12,
    perks: ['Everything in Member', 'Priority call-in queue', 'Ad-free listening', 'Vote on new shows', 'Name on supporters wall'],
  },
]

export const MEMBERSHIP_STATS = { members: '4,200+', channelsFunded: '38' }

/** Where the money goes (percentages add up to 100). */
export const WHERE_IT_GOES: { label: string; percent: number }[] = [
  { label: 'Equipment & studios', percent: 45 },
  { label: 'Host & producer support', percent: 35 },
  { label: 'Community programmes', percent: 20 },
]

export const FAQ: { question: string; answer: string }[] = [
  {
    question: 'Can I cancel any time?',
    answer:
      'Yes. Open “Your membership” on this page and choose Cancel membership. There are no contracts or cancellation fees, and you go back to the free Listener plan straight away.',
  },
  {
    question: 'How do I pay?',
    answer:
      'Memberships are billed monthly in US dollars. We plan to accept cards and mobile money, and you will be shown the exact amount before anything is charged. In this demo no payment is taken.',
  },
  {
    question: 'Can I gift a membership?',
    answer:
      'Gifting is on our roadmap. For now, a membership belongs to the account that joins, but you can share Biko Radio with friends so they can start on the free Listener plan.',
  },
  {
    question: 'Where does my money go?',
    answer:
      'Every dollar goes back into the station: 45% to equipment and studios, 35% to supporting hosts and producers, and 20% to community programmes such as youth training and local-language shows.',
  },
]
