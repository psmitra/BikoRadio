import { faArrowRight, faCrown } from '@fortawesome/free-solid-svg-icons'
import { Link } from 'react-router-dom'
import Button from '../ui/Button'
import Icon from '../ui/Icon'

/** Gold-topped card that explains channel memberships and leads to yours. */
export default function MembershipCard() {
  return (
    <section className="flex flex-col rounded-lg border border-line border-t-[6px] border-t-gold bg-cream p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Icon icon={faCrown} className="text-gold" size={22} />
        <h2 className="text-xl font-extrabold">Channel memberships</h2>
      </div>
      <p className="mt-1 mb-4 flex-1 text-sm text-muted">Support the channels you love. Open a channel to see the membership tiers it offers and join one; you pay monthly from your Kalam wallet.</p>
      <Link to="/membership">
        <Button variant="gold" className="w-full py-3">My memberships</Button>
      </Link>
      <div className="mt-4 border-t border-line pt-3">
        <Link to="/channels" className="group inline-flex items-center gap-1 text-sm font-bold text-brand transition-colors duration-300 hover:text-black">
          Set fees on your channels <Icon icon={faArrowRight} size={14} className="transition-transform duration-300 ease-out group-hover:translate-x-1.5" />
        </Link>
      </div>
    </section>
  )
}
