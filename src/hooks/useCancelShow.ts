import { useCallback } from 'react'
import { useToast } from '../components/ui/useToast'
import { cancelScheduledShow } from '../services/notices'
import type { Show } from '../types'

/** Take one of your own scheduled shows off the schedule (after asking). */
export function useCancelShow() {
  const toast = useToast()
  return useCallback(
    async (show: Show) => {
      if (!window.confirm(`Cancel “${show.title}”? It is taken off the schedule and people who set a reminder are told.`)) return
      try {
        await cancelScheduledShow(show.id)
        toast.success({ title: 'Show cancelled', message: `“${show.title}” is off the schedule.` })
      } catch (e) {
        toast.error({ title: 'Could not cancel the show', message: e instanceof Error ? e.message : 'Please try again.' })
      }
    },
    [toast],
  )
}
