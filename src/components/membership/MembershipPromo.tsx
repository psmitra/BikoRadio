import { faCrown } from '@fortawesome/free-solid-svg-icons'
import { Link } from 'react-router-dom'
import Button from '../ui/Button'
import Icon from '../ui/Icon'

interface Props {
  title: string
  text: string
}

/** Small gold-topped card that sends people to the Membership page. */
export default function MembershipPromo({ title, text }: Props) {
  return (
    <section className="rounded-lg border border-line border-t-4 border-t-gold bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Icon icon={faCrown} className="text-gold" size={20} />
        {title}
      </h2>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <Link to="/membership" className="mt-4 block rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <Button variant="gold" className="w-full" tabIndex={-1}>Join membership</Button>
      </Link>
    </section>
  )
}
