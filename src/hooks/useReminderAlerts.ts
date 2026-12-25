import { useCallback, useEffect } from 'react'
import { useToast } from '../components/ui/useToast'
import { REMIND_BEFORE_MIN, noticeLink, noticeText, onNotice, setReminder } from '../services/notices'
import type { Show } from '../types'

export { REMIND_BEFORE_MIN }

/** Ask for browser notification permission (call this from a click, e.g. when a reminder is set). */
export async function enableNotifications(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

/**
 * While the site is open, every notification the backend sends (a channel you follow scheduled a show or is live,
 * a show you set a reminder for starts soon or did not start) appears as a toast, and as a browser notification
 * when permission was granted. The same notifications wait on the notifications page for when the site was closed.
 */
export function useReminderAlerts() {
  const toast = useToast()
  useEffect(
    () =>
      onNotice((n) => {
        const input = { title: n.title, message: noticeText(n), to: noticeLink(n), linkLabel: n.kind === 'live' ? 'Listen' : 'View' }
        if (n.kind === 'missed') toast.error(input)
        else toast.success(input)
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(n.title, { body: `${noticeText(n)} · Biko Radio`, icon: '/favicon.png' })
        }
      }),
    [toast],
  )
}

/** "Remind me" / "Reminder set": switch a show's reminder and say what will happen. */
export function useReminderToggle() {
  const toast = useToast()
  return useCallback(
    async (show: Show, on: boolean) => {
      try {
        await setReminder(show.id, on)
        if (!on) return toast.success({ title: 'Reminder removed', message: `You won’t be reminded about “${show.title}”.` })
        const allowed = await enableNotifications()
        toast.success({
          title: 'Reminder set',
          message: `We’ll tell you ${REMIND_BEFORE_MIN} minutes before “${show.title}” and when it goes live.${allowed ? '' : ' Allow browser notifications to get alerts outside this tab too.'}`,
          to: '/notifications',
          linkLabel: 'Your reminders',
        })
      } catch (e) {
        toast.error({ title: 'Could not update the reminder', message: e instanceof Error ? e.message : 'Something went wrong. Please try again.' })
      }
    },
    [toast],
  )
}
