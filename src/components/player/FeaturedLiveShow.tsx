import { ChannelLink } from '../ui/ChannelLink'
import { faHeadphones, faPause, faPlay, faSpinner } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import type { Show } from '../../types'
import { formatNumber } from '../../utils/format'
import AudioWaves from '../ui/AudioWaves'
import MembersMark from '../membership/MembersMark'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Icon from '../ui/Icon'
import VolumeControl from '../ui/VolumeControl'

interface Props {
  show: Show
  playing: boolean
  loading: boolean
  onToggle: () => void
  /** 0 to 1 */
  /** leave out volume/onVolume where the banner only opens the play page */
  volume?: number
  analyser?: AnalyserNode | null
  onVolume?: (v: number) => void
}

/** The big "featured live show" banner with the Listen live button. */
export default function FeaturedLiveShow({ show, playing, loading, onToggle, volume = 1, analyser, onVolume }: Props) {
  const [imgOk, setImgOk] = useState(true) // false -> plain gradient

  return (
    <section aria-label={`Featured live show: ${show.title}`} onClick={(e) => { if (!(e.target as HTMLElement).closest('button, input, a, label, [data-plain]')) onToggle() }} className="cursor-pointer @container relative isolate flex min-h-72 flex-col overflow-hidden rounded-lg bg-linear-to-br from-navy to-brand p-5 text-white @min-[520px]:min-h-[320px]">
      {imgOk && <img src={show.thumbnail ?? '/images/hero.jpg'} alt="" onError={() => setImgOk(false)} className="absolute inset-0 -z-10 size-full object-cover" />}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/35 to-black/45" />

      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-1.5"><Badge variant="live">LIVE</Badge>{show.membersOnly && <MembersMark />}</span>
        <p aria-hidden="true" className="hidden text-right text-2xl font-extrabold leading-tight @min-[520px]:block">
          <span className="text-white/85">Biko Radio</span>
          <br />
          <span className="text-sky">ON AIR</span>
        </p>
      </div>

      <div className="flex flex-1 items-center py-3">
        <AudioWaves playing={playing} analyser={analyser} volume={volume} className="h-16 w-full" />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-white/85">Featured live show</p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight @min-[520px]:text-4xl">{show.title}</h2>
          <p className="mt-1 text-sm italic text-white/85">{show.tagline ?? `with ${show.host}`}</p>
          {show.channelId && <p className="mt-1 text-sm font-bold"><ChannelLink id={show.channelId} className="text-white underline decoration-white/50 underline-offset-2 hover:text-white">{show.channelName || show.host}</ChannelLink></p>}
        </div>
        <div className="flex w-full items-center gap-3 @min-[520px]:w-auto">
          {onVolume && <VolumeControl className="max-md:hidden" tone="dark" buttonClass="size-11" volume={volume} onVolume={onVolume} />}
          {/* a count, not a control: a click on it must not start or pause the sound */}
          <span data-plain className="inline-flex h-11 cursor-default items-center gap-2 whitespace-nowrap rounded-md border border-white/20 bg-white/10 px-3 text-xs font-bold backdrop-blur-sm">
            <Icon icon={faHeadphones} size={12} />
            {formatNumber(show.listeners)} listening
          </span>
          <Button className="ml-auto h-11 shrink-0 py-0 @min-[520px]:ml-0" onClick={onToggle} disabled={loading} icon={<Icon icon={loading ? faSpinner : playing ? faPause : faPlay} size={14} className={loading ? 'animate-spin' : ''} />}>
            {playing ? 'Pause' : 'Listen live'}
          </Button>
        </div>
      </div>
    </section>
  )
}
