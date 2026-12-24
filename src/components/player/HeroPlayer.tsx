import { faCheck, faPause, faPlay, faSpinner, faUserCheck } from '@fortawesome/free-solid-svg-icons'
import { FollowIcon, ShareIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import { useEffect, useState } from 'react'
import { getLiveShow } from '../../services/api'
import { followChannel, useFollowed } from '../../services/notices'
import { useChannels } from '../../services/store'
import type { Show } from '../../types'
import { liveTrack } from '../../utils/tracks'
import { useTrackControls } from './playerContext'
import Button from '../ui/Button'
import LiveDot from '../ui/LiveDot'
import VolumeControl from '../ui/VolumeControl'
import { useToast } from '../ui/useToast'

export default function HeroPlayer() {
  // undefined: still loading; null: nobody is live
  const [show, setShow] = useState<Show | null | undefined>(undefined)
  const followed = useFollowed()
  const following = show?.channelId ? (followed ? followed.has(show.channelId) : !!show.following) : false
  const [channels] = useChannels()
  const liveChannel = channels.find((c) => c.live)
  const toast = useToast()
  const [copied, setCopied] = useState(false) // Share button briefly says "Copied"
  const [imgOk, setImgOk] = useState(true) // false -> fall back to the gradient look
  const player = useTrackControls(show ? liveTrack(show) : null)
  const idle = show === undefined ? 'Loading…' : 'Nobody is live right now'

  useEffect(() => {
    void getLiveShow().then(setShow, () => setShow(null))
  }, [])

  const toggleFollow = () => {
    if (!show?.channelId) return toast.error({ title: 'Nothing to follow', message: 'Nobody is live right now. Follow a channel from its show.' })
    const next = !following
    const name = show.channelName || show.title
    followChannel(show.channelId, next).then(
      () => toast.success(next ? { title: 'Following', message: `You’ll be told when ${name} schedules a show or goes live.` } : { title: 'Unfollowed', message: `You stopped following ${name}.` }),
      (e: unknown) => toast.error({ title: 'Could not update', message: e instanceof Error ? e.message : 'Please try again.' }),
    )
  }

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Biko Radio', url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
        toast.success({ title: 'Link copied', message: 'The page link is on your clipboard. Paste it anywhere to share.' })
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // user closed the share sheet
      toast.error({ title: 'Could not share', message: 'Copy the link from the address bar instead.' })
    }
  }

  return (
    <div className="flex flex-col">
      <div className="relative min-h-52 flex-1 overflow-hidden rounded-lg max-lg:rounded-none bg-gradient-to-br from-ink via-navy-mid to-navy-dark sm:min-h-72 fit:min-h-40">
        {imgOk ? (
          <>
            <img src={liveChannel?.thumbnail ?? show?.thumbnail ?? '/images/hero.jpg'} alt="" onError={() => setImgOk(false)} className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-black/55 max-lg:bg-hero-tint/60 max-lg:mix-blend-multiply" />
          </>
        ) : (
          <div className="absolute inset-0 opacity-30 [background:radial-gradient(circle_at_70%_40%,#4f8cff_0,transparent_55%)]" />
        )}
        {(show || liveChannel) && (
          <span className="absolute left-4 top-4 inline-flex max-lg:hidden items-center gap-1.5 rounded-md bg-live px-3 py-1 text-xs font-bold tracking-wide text-white">
            <LiveDot size="size-2" /> LIVE
          </span>
        )}
        <div className="absolute right-6 top-8 hidden text-right text-3xl font-bold leading-tight text-white/80 sm:block">
          Biko Radio
          <br />
          <span className="text-periwinkle">ON AIR</span>
        </div>
        <div className="absolute right-4 top-1/2 w-[52%] -translate-y-1/2 text-white lg:hidden">
          {(show || liveChannel) && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2.5 py-1 text-sm font-bold text-ink">
              <LiveDot color="bg-live" size="size-2" /> LIVE
            </span>
          )}
          <h1 className="mt-1 text-[22px] font-bold leading-tight">
            {(liveChannel?.name ?? show?.title ?? idle).split(' ')[0]}{' '}
            <span className="text-periwinkle">{(liveChannel?.name ?? show?.title ?? idle).split(' ').slice(1).join(' ')}</span>
          </h1>
          <div aria-hidden="true" className="mt-2 flex h-5 items-center gap-[3px]">
            {[6, 12, 18, 10, 16, 8, 14, 18, 9, 13, 6, 11, 16, 8, 12].map((h, i) => <span key={i} className="w-[2px] rounded bg-white/80" style={{ height: h }} />)}
          </div>
          <p className="mt-2 text-[10px] font-semibold uppercase leading-snug tracking-[0.2em] text-white/80">Real people<br />Brighter together</p>
        </div>
        <div className="absolute bottom-5 left-5 right-5 text-white max-lg:hidden">
          <p className="text-xs font-bold tracking-widest text-white/80">LIVE SHOW</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{liveChannel?.name ?? show?.title ?? idle}</h1>
          <p className="text-sm italic text-white/80">{liveChannel ? liveChannel.description || 'You are broadcasting now.' : show ? (show.tagline ?? show.host) : show === null ? 'Live shows appear here as soon as a host goes on air.' : ''}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[2fr_1fr_1fr] items-center gap-2 max-lg:[&_button]:min-w-0 max-lg:[&_button]:gap-1.5 max-lg:mt-0 max-lg:bg-navy max-lg:p-3 sm:flex sm:flex-wrap sm:gap-3">
        <Button
          className="whitespace-nowrap px-3 py-3 text-base max-lg:py-2.5 max-lg:text-[15px] sm:px-6"
          onClick={() => void player.toggle()}
          disabled={!show || player.loading}
          icon={<Icon icon={player.loading ? faSpinner : player.playing ? faPause : faPlay} size={16} className={player.loading ? 'animate-spin' : ''} />}
        >
          {player.playing ? 'Pause' : 'Listen live'}
        </Button>

        <VolumeControl className="hidden sm:flex" volume={player.volume} onVolume={player.setVolume} />

        <div className="contents sm:ml-auto sm:flex sm:w-auto sm:gap-2">
          <Button variant="outline" className="px-1.5 max-lg:border-gold max-lg:bg-transparent max-lg:text-sm max-lg:text-white max-lg:hover:bg-white/10 sm:px-4" onClick={toggleFollow} icon={following ? <Icon icon={faUserCheck} className="text-brand max-lg:text-white" /> : <FollowIcon className="text-brand max-lg:text-white" />}>
            {following ? 'Following' : 'Follow'}
          </Button>
          <Button variant="outline" className="px-1.5 max-lg:border-gold max-lg:bg-transparent max-lg:text-sm max-lg:text-white max-lg:hover:bg-white/10 sm:px-4" onClick={share} icon={copied ? <Icon icon={faCheck} className="text-success" /> : <ShareIcon className="text-brand max-lg:text-white" />}>
            {copied ? 'Copied' : 'Share'}
          </Button>
        </div>
      </div>
    </div>
  )
}
