import { faCircleInfo } from '@fortawesome/free-solid-svg-icons'
import Icon from '../components/ui/Icon'
import BroadcasterTools from '../components/broadcaster/BroadcasterTools'
import CallInCard from '../components/call/CallInCard'
import CreateChannelForm from '../components/channel/CreateChannelForm'
import LiveChat from '../components/chat/LiveChat'
import MembershipCard from '../components/membership/MembershipCard'
import HeroPlayer from '../components/player/HeroPlayer'
import { useZone } from '../utils/zone'

// When the window is wide and tall enough (the "fit" variant in index.css) the page is at least one
// screen tall and the two rows share that height. A row never gets shorter than its tallest card
// (minmax(auto, …)), so cards never scroll inside: if a card gains content the row grows instead,
// taking space from the other row and, only if needed, making the page itself scroll a little.
const cell = 'flex flex-col [&>*]:flex-1 fit:[&_button]:py-2 max-lg:[&>section]:rounded-none max-lg:[&>section]:border-0 max-lg:[&>section]:border-b max-lg:[&>section]:shadow-none'

export default function Home() {
  useZone() // times follow the flag: draw again when it is switched
  return (
    <div className="grid grid-cols-1 gap-0 lg:gap-5 lg:grid-cols-2 xl:grid-cols-12 fit:min-h-[max(calc(100dvh-8rem),46rem)] fit:grid-rows-[minmax(auto,0.9fr)_minmax(auto,1fr)_auto] fit:gap-4">
      {/* Below xl the order is: player, create channel, then the side cards (xl restores the 3-column design). */}
      <div className={`${cell} order-1 lg:col-span-2 xl:order-none xl:col-span-6`}><HeroPlayer /></div>
      <div className={`${cell} max-lg:order-2 order-3 xl:order-none xl:col-span-3`}><CallInCard /></div>
      <div className={`${cell} max-lg:order-6 order-3 xl:order-none xl:col-span-3`}><MembershipCard /></div>

      <div className={`${cell} max-lg:order-4 order-2 lg:col-span-2 xl:order-none xl:col-span-6`}><CreateChannelForm /></div>
      <div className={`${cell} max-lg:order-5 order-3 xl:order-none xl:col-span-3`}><BroadcasterTools /></div>
      <div className={`${cell} max-lg:order-3 order-3 xl:order-none xl:col-span-3`}><LiveChat /></div>

      <div className="max-lg:order-7 order-4 flex items-center gap-3 rounded-md border border-brand-border bg-brand-soft px-4 py-3 text-sm fit:py-2 lg:col-span-2 xl:order-none xl:col-span-12">
        <Icon icon={faCircleInfo} className="shrink-0 text-brand" size={20} />
        <p><strong>Screen callers before going on air.</strong> <span className="text-muted">Keep the conversation safe, respectful and on topic.</span></p>
        <span className="ml-auto hidden text-xs text-muted sm:block">
          <span className="font-bold text-navy">Biko</span> <span className="font-bold text-brand">Radio</span>{' '}
          <span className="font-extrabold text-gold">—</span> Radio for a more connected world.
        </span>
      </div>
    </div>
  )
}

