import { useState } from 'react'
import { hashIndex } from '../../utils/channels'
import { thumbGradient, type Tone } from './tone'

// Different crops of the studio photo so covers sit next to each other without looking identical.
const CROPS = ['object-[20%_30%]', 'object-[80%_40%]', 'object-[50%_70%]', 'object-[10%_80%]', 'object-[90%_15%]', 'object-center']

/**
 * The cover image used on every audio thumbnail: a photo (the studio photo, or `image` when there is one)
 * under a colour wash for the tone. Fill a `relative isolate overflow-hidden` parent with it.
 */
export default function CoverPhoto({ tone, seed, image, zoom = true }: { tone: Tone; seed: string; image?: string; zoom?: boolean }) {
  const [ok, setOk] = useState(true)
  return (
    <>
      {ok && (
        <img
          src={image ?? '/images/hero.jpg'}
          alt=""
          loading="lazy"
          onError={() => setOk(false)}
          className={`absolute inset-0 -z-20 size-full object-cover ${zoom ? (image ? 'transition duration-300 group-hover:scale-105' : 'scale-125 transition duration-300 group-hover:scale-[1.32]') : ''} ${image ? '' : CROPS[hashIndex(seed, CROPS.length)]}`}
        />
      )}
      {/* the colour wash is for the stock photo; a cover the host uploaded is shown as it is */}
      {!(image && ok) && <div aria-hidden="true" className={`absolute inset-0 -z-10 opacity-60 mix-blend-multiply ${thumbGradient[tone]}`} />}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/60 via-black/10 to-black/10" />
    </>
  )
}
