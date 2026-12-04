import { faHeadphones, faPause, faPlay, faSpinner } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import type { Show } from '../../types'
import { formatNumber } from '../../utils/format'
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
  volume: number
  onVolume: (v: number) => void
}

/** The big "featured live show" banner with the Listen live button. */
export default function FeaturedLiveShow({ show, playing, loading, onToggle, volume, onVolume }: Props) {
  const [imgOk, setImgOk] = useState(true) // false -> plain gradient

  return (
    <section aria-label={`Featured live show: ${show.title}`} className="relative isolate min-h-64 overflow-hidden rounded-lg bg-linear-to-br from-navy to-brand text-white sm:min-h-[300px]">
      {imgOk && <img src="/images/hero.jpg" alt="" onError={() => setImgOk(false)} className="absolute inset-0 -z-10 size-full object-cover" />}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/35 to-black/45" />

      <div className="absolute left-4 top-4">
        <Badge variant="live">LIVE</Badge>
      </div>
      <p aria-hidden="true" className="absolute right-6 top-6 hidden text-right text-3xl font-extrabold leading-tight sm:block">
        <span className="text-white/85">Biko Radio</span>
        <br />
        <span className="text-sky">ON AIR</span>
      </p>

      <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-white/85">Featured live show</p>
          <h2 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">{show.title}</h2>
          <p className="mt-1 text-sm italic text-white/85">{show.tagline ?? `with ${show.host}`}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <VolumeControl tone="dark" buttonClass="size-11" volume={volume} onVolume={onVolume} />
          <span className="inline-flex h-11 items-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 text-xs font-bold backdrop-blur-sm">
            <Icon icon={faHeadphones} size={12} />
            {formatNumber(show.listeners)} listening
          </span>
          <Button className="h-11 py-0" onClick={onToggle} disabled={loading} icon={<Icon icon={loading ? faSpinner : playing ? faPause : faPlay} size={14} className={loading ? 'animate-spin' : ''} />}>
            {playing ? 'Pause' : 'Listen live'}
          </Button>
        </div>
      </div>
    </section>
  )
}
