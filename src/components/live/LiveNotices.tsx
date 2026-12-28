import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useChannels } from '../../services/channels'
import { resumeBroadcast } from '../../services/api'
import { hostedBeforeReload, hostedWithMic, keepOwnBroadcast, onLiveEvent, useLive } from '../../services/live'
import { useToast } from '../ui/useToast'

/** A short two-tone chime: someone asked to join your broadcast. */
function chime() {
  try {
    const ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45)
    for (const [hz, at] of [[660, 0], [880, 0.16]] as const) {
      const osc = ctx.createOscillator()
      osc.frequency.value = hz
      osc.connect(gain)
      osc.start(ctx.currentTime + at)
      osc.stop(ctx.currentTime + at + 0.28)
    }
    setTimeout(() => void ctx.close(), 800)
  } catch {
    /* no sound: the toast and the badge still show it */
  }
}

/**
 * Sits above every page (it shows nothing itself). It tells you what happens in the live broadcast you follow:
 * the host hears and sees each new request to join; a caller learns they were let on air, muted, removed or declined;
 * everyone learns when the broadcast ends. It also keeps your own live broadcast followed on every page.
 */
export default function LiveNotices() {
  const toast = useToast()
  const { pathname } = useLocation()
  const [channels] = useChannels()
  const live = useLive()
  const own = channels.find((c) => c.live)?.broadcastId ?? null
  const inStudio = pathname === '/studio'

  useEffect(() => {
    void keepOwnBroadcast(own)
  }, [own])

  // This tab was sending your voice before it was reloaded: connect the microphone again without asking.
  const [resuming, setResuming] = useState(false)
  useEffect(() => {
    if (!own || live.hosting || hostedBeforeReload() !== own) return
    setResuming(true)
    // a host who was only steering a recorded file comes back without a microphone: the file never stopped
    const withMic = hostedWithMic()
    void resumeBroadcast(own, { mic: withMic })
      .then(() => toast.success(withMic ? { title: 'You are back on air', message: 'Your microphone was reconnected after the page reloaded.' } : { title: 'You are back in your studio', message: 'Your recorded file kept playing while the page reloaded.' }))
      .catch(() => undefined) // the studio offers "Reconnect microphone"
      .finally(() => setResuming(false))
  }, [own]) // eslint-disable-line react-hooks/exhaustive-deps

  // Closing or reloading the tab while on air: the browser asks first.
  const hosting = live.hosting
  useEffect(() => {
    if (!hosting) return
    const ask = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [hosting])

  // Live in another tab, or the reconnect did not work: this tab is not sending your voice.
  const silent = !!own && !live.hosting && !resuming
  useEffect(() => {
    if (!silent || inStudio) return
    const t = setTimeout(() => toast.error({ title: 'You are still on air', message: live.play ? 'Your recorded file is on air. Open the studio to steer it or end the broadcast.' : 'This page is not sending your microphone. Open the studio to reconnect it or end the broadcast.', to: '/studio', linkLabel: 'Open studio' }), 1500)
    return () => clearTimeout(t)
  }, [silent]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () =>
      onLiveEvent((e) => {
        switch (e.type) {
          case 'request':
            chime()
            toast.success({ title: `${e.person.name} wants to join`, message: 'Let them on air from the studio.', ...(inStudio ? {} : { to: '/studio', linkLabel: 'Open studio' }) })
            break
          case 'refused':
            toast.error({ title: 'Not possible right now', message: e.message })
            break
          case 'onAir':
            toast.success({ title: 'You are on air', message: 'Your microphone is muted until the host unmutes you.' })
            break
          case 'offAir':
            if (e.why === 'removed') toast.success({ title: 'You are off air', message: 'The host moved you back to listening.' })
            break
          case 'declined':
            toast.error({ title: 'Request declined', message: 'The host did not take your request this time.' })
            break
          case 'micFailed':
            toast.error({ title: 'Microphone not available', message: 'Allow microphone access in your browser, then ask to join again.' })
            break
          case 'elsewhere':
            toast.error({ title: e.wasHosting ? 'Your broadcast continues in another tab' : 'The sound moved to another tab', message: 'You opened this live show somewhere else with the same account. Only one place can carry the sound.' })
            break
          case 'lost':
            toast.error({ title: 'The live sound was lost', message: 'Check your connection, then press play again.' })
            break
          case 'ended':
            if (!e.mine) toast.success({ title: 'This broadcast has ended', message: 'Thanks for listening.' })
            break
        }
      }),
    [toast, inStudio],
  )

  return null
}
