import { useCallback } from 'react'
import { useToast } from '../components/ui/useToast'
import type { Show } from '../types'
import { formatDayMonth, formatTime } from '../utils/format'
import { shareLink } from '../utils/share'

/**
 * Share an announced show: its title and time, with the link of the channel it is on (where the show is listed
 * and, at its time, played). A show without a channel shares the schedule.
 */
export function useShareShow() {
  const toast = useToast()
  return useCallback(
    async (show: Show) => {
      const url = `${window.location.origin}${show.channelId ? `/channel/${show.channelId}` : '/schedule'}`
      const on = show.channelName || show.host
      try {
        const result = await shareLink({ title: show.title, text: `${show.title}${on ? ` on ${on}` : ''}: ${formatDayMonth(show.startsAt)} at ${formatTime(show.startsAt)}, on Biko Radio`, url })
        if (result === 'copied') toast.success({ title: 'Link copied', message: `The link to “${show.title}” is on your clipboard. Paste it anywhere to share.` })
      } catch {
        toast.error({ title: 'Could not share', message: 'Open the channel and copy the link from the address bar instead.' })
      }
    },
    [toast],
  )
}
