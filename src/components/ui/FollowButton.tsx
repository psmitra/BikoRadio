import { faCheck, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { followChannel, useFollowed } from '../../services/notices'
import Button from './Button'
import Icon from './Icon'
import { useToast } from './useToast'

interface Props {
  /** the channel to follow (nothing is shown without one) */
  channelId?: string
  /** its name, for the messages */
  name: string
  /** what the backend said when the page loaded; used until your list of follows has loaded */
  following?: boolean
  className?: string
}

/** Follow / Following toggle for a channel. Followers are told when it schedules a show and when it goes live. */
export default function FollowButton({ channelId, name, following = false, className = '' }: Props) {
  const toast = useToast()
  const followed = useFollowed()
  const [busy, setBusy] = useState(false)
  if (!channelId) return null
  const on = followed ? followed.has(channelId) : following

  const toggle = async () => {
    setBusy(true)
    try {
      await followChannel(channelId, !on)
      toast.success(on ? { title: 'Unfollowed', message: `You no longer follow ${name}.` } : { title: 'Following', message: `You’ll be told when ${name} schedules a show or goes live.` })
    } catch (e) {
      toast.error({ title: 'Could not update', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button size="sm" variant={on ? 'outline' : 'primary'} aria-pressed={on} disabled={busy} onClick={() => void toggle()} className={`shrink-0 ${className}`} icon={<Icon icon={on ? faCheck : faPlus} size={12} />}>
      {on ? 'Following' : 'Follow'}
    </Button>
  )
}
