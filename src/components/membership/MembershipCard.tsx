import { faBell, faBookmark, faMessage } from '@fortawesome/free-regular-svg-icons'
import { faArrowRight, faCrown } from '@fortawesome/free-solid-svg-icons'
import Icon from '../ui/Icon'
import { Link } from 'react-router-dom'
import Button from '../ui/Button'

const perks = [
  { icon: faMessage, label: 'Member chat' },
  { icon: faBell, label: 'Show reminders' },
  { icon: faBookmark, label: 'Saved replays' },
]

export default function MembershipCard() {
  return (
    <section className="flex flex-col rounded-lg border border-line border-t-[6px] border-t-gold bg-cream p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Icon icon={faCrown} className="text-gold" size={22} />
        <h2 className="text-xl font-extrabold">Become a member</h2>
      </div>
      <p className="mt-1 mb-4 text-sm text-muted"><span className="lg:hidden">Support independent voices.</span><span className="hidden lg:inline">Support independent voices and help keep Biko Radio on air.</span></p>
      <Link to="/membership">
        <Button variant="gold" className="w-full py-3">Join membership</Button>
      </Link>
      <ul className="my-4 hidden lg:flex flex-1 flex-col justify-evenly gap-3 text-sm">
        {perks.map(({ icon, label }) => (
          <li key={label} className="flex items-center gap-3"><Icon icon={icon} size={18} className="text-ink" />{label}</li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between divide-x divide-line text-xs text-brand lg:hidden">
        {[...perks.map((x) => x.label), 'Manage membership'].map((l) => <Link key={l} to="/membership" className="flex-1 px-1 text-center first:pl-0 last:pr-0">{l}</Link>)}
      </div>
      <div className="hidden border-t border-line pt-3 lg:block">
        <Link to="/membership" className="group inline-flex items-center gap-1 text-sm font-bold text-brand transition-colors duration-300 hover:text-black">
          Manage membership <Icon icon={faArrowRight} size={14} className="transition-transform duration-300 ease-out group-hover:translate-x-1.5" />
        </Link>
      </div>
    </section>
  )
}
