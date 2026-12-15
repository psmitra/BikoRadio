import { faCheck, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useFollowedHosts } from '../../services/store'
import Button from './Button'
import Icon from './Icon'
import { useToast } from './useToast'

/** Follow / Following toggle for a host. */
export default function FollowButton({ host, className = '' }: { host: string; className?: string }) {
  const toast = useToast()
  const [followed, setFollowed] = useFollowedHosts()
  const on = followed.includes(host)

  const toggle = () => {
    setFollowed(on ? followed.filter((h) => h !== host) : [...followed, host])
    toast.success(on ? { title: 'Unfollowed', message: `You no longer follow ${host}.` } : { title: 'Following', message: `You follow ${host}. Their shows are easy to find now.` })
  }

  return (
    <Button size="sm" variant={on ? 'outline' : 'primary'} aria-pressed={on} onClick={toggle} className={`shrink-0 ${className}`} icon={<Icon icon={on ? faCheck : faPlus} size={12} />}>
      {on ? 'Following' : 'Follow'}
    </Button>
  )
}
