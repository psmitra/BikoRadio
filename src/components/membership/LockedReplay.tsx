import { faLock } from '@fortawesome/free-solid-svg-icons'
import { Link } from 'react-router-dom'
import { useTierNames } from '../../services/tierNames'
import Icon from '../ui/Icon'

/** Shown in place of the player for a recording its host keeps for members (or a show on air for members), to someone who is not one. */
export default function LockedReplay({ title, channelId, channelName, image, live }: { title: string; channelId?: string; channelName?: string; image?: string; /** a show on air for members, not a recording */ live?: boolean }) {
  const names = useTierNames()
  return (
    <section aria-label={`Members only: ${title}`} className="relative isolate flex min-h-72 flex-col items-center justify-center overflow-hidden rounded-lg bg-[#0b1f4d] p-6 text-center text-white sm:min-h-[340px]">
      {image && <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-30 blur-sm" />}
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-white/15"><Icon icon={faLock} size={24} /></span>
      <h2 className="mt-4 text-xl font-extrabold">Members only</h2>
      <p className="mt-1 max-w-md text-sm text-white/85">
        {live
          ? `${channelName ? `“${channelName}” is` : 'The channel is'} on air for its members only. This show is open to ${names[2]} members.`
          : `${channelName ? `“${channelName}” keeps` : 'The channel keeps'} this recording for its members. It plays for ${names[1]} and ${names[2]} members.`}
      </p>
      {channelId && (
        <Link to={`/channel/${channelId}#membership`} className="mt-5 inline-flex h-11 items-center rounded-md bg-white px-5 text-sm font-bold text-[#0b1f4d] hover:bg-white/90">
          See the membership tiers
        </Link>
      )}
    </section>
  )
}
