import { useEffect } from 'react'
import { useToast } from '../components/ui/useToast'
import { getReminders } from '../services/api'
import { useReminders, useSchedule } from '../services/store'

/** Alert this many minutes before a reminded show starts. */
export const REMIND_BEFORE_MIN = 10
const CHECK_EVERY_MS = 30_000
const NOTIFIED_KEY = 'biko-radio:notified'

const readNotified = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(NOTIFIED_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}

/** Ask for browser notification permission (call this from a click, e.g. when a reminder is set). */
export async function enableNotifications(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

/**
 * While the site is open, checks reminded shows and alerts shortly before they start:
 * an in-app toast plus a browser notification when permission was granted.
 * (Alerts when the site is closed need the backend: push or email.)
 */
export function useReminderAlerts() {
  const toast = useToast()
  const [ids] = useReminders()
  const [mySchedule] = useSchedule()

  useEffect(() => {
    let cancelled = false

    const check = async () => {
      const shows = await getReminders()
      if (cancelled) return
      const notified = readNotified()
      const now = Date.now()
      for (const s of shows) {
        const minutes = (new Date(s.startsAt).getTime() - now) / 60_000
        if (minutes <= 0 || minutes > REMIND_BEFORE_MIN || notified.includes(s.id)) continue
        notified.push(s.id)
        localStorage.setItem(NOTIFIED_KEY, JSON.stringify(notified))
        const when = `starts in ${Math.max(1, Math.round(minutes))} min`
        toast.success({ title: `${s.title} ${when}`, message: `Hosted by ${s.host}`, to: '/live', linkLabel: 'Open Live shows' })
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(`${s.title} ${when}`, { body: `Hosted by ${s.host} · Biko Radio`, icon: '/favicon.png' })
        }
      }
    }

    void check()
    const timer = setInterval(() => void check(), CHECK_EVERY_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [ids, mySchedule, toast])
}
