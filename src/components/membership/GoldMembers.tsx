import { faStar } from '@fortawesome/free-solid-svg-icons'
import { shoutOut, useLive } from '../../services/live'
import { useTierNames } from '../../services/tierNames'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import TierBadge from './TierBadge'

/** Studio: the members in your show whose tier includes a shout-out. One click thanks them in front of everyone. */
export default function GoldMembers() {
  const { gold } = useLive()
  const names = useTierNames()
  if (gold.length === 0) return null
  return (
    <Card className="space-y-3">
      <section aria-label="Members to thank on air" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <Icon icon={faStar} className="text-gold" size={18} />
          <h2 className="text-lg font-extrabold">{names[2]} members here</h2>
          <span className="ml-auto text-sm font-bold tabular-nums text-muted">{gold.length}</span>
        </div>
        <p className="text-sm text-muted">A shout-out shows a highlighted line with their name to everyone in the show. Once per member per show.</p>
        <ul className="divide-y divide-line-soft">
          {gold.map((g) => (
            <li key={g.id} className="flex items-center gap-3 py-2.5">
              <span className="flex min-w-0 flex-1 items-center gap-1.5"><span className="truncate text-sm font-bold">{g.name}</span><TierBadge tier={g.tier} /></span>
              <Button size="sm" variant={g.shouted ? 'outline' : 'gold'} disabled={g.shouted} aria-label={g.shouted ? `${g.name} had a shout-out` : `Shout-out to ${g.name}`} onClick={() => shoutOut(g.id)} icon={<Icon icon={faStar} size={12} />}>
                {g.shouted ? 'Done' : 'Shout-out'}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  )
}
