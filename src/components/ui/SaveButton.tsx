import { faBookmark as faBookmarkOutline } from '@fortawesome/free-regular-svg-icons'
import { faBookmark } from '@fortawesome/free-solid-svg-icons'
import { toggleSaved, useSavedReplays } from '../../services/library'
import Icon from './Icon'
import { useToast } from './useToast'

/**
 * The bookmark on a card or a play page: saves a live show or a recording to "Watch later", or takes it off.
 * A show saved while live stays saved as its recording.
 */
export default function SaveButton({ id, title, className = '' }: { id: string; title: string; className?: string }) {
  const toast = useToast()
  const [savedIds] = useSavedReplays()
  const saved = savedIds.includes(id)
  const press = async (e: { stopPropagation: () => void; preventDefault: () => void }) => {
    e.stopPropagation() // the card around it is a link
    e.preventDefault()
    try {
      const now = await toggleSaved(id)
      toast.success(now ? { title: 'Saved to Watch later', message: `“${title}”` } : { title: 'Removed from Watch later', message: `“${title}”` })
    } catch (err) {
      toast.error({ title: 'Could not update', message: err instanceof Error ? err.message : 'Please try again.' })
    }
  }
  return (
    <button
      type="button"
      onClick={(e) => void press(e)}
      aria-pressed={saved}
      aria-label={`${saved ? 'Remove from Watch later' : 'Save to Watch later'}: ${title}`}
      title={saved ? 'Saved' : 'Watch later'}
      className={`relative z-10 grid size-7 shrink-0 place-items-center rounded transition hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${saved ? 'text-brand' : 'text-faint hover:text-ink'} ${className}`}
    >
      <Icon icon={saved ? faBookmark : faBookmarkOutline} size={15} />
    </button>
  )
}
