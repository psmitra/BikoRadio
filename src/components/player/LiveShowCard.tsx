import { ChannelLink } from '../ui/ChannelLink'
import { faHeadphones, faPause, faPlay } from '@fortawesome/free-solid-svg-icons'
import type { Show } from '../../types'
import { formatNumber } from '../../utils/format'
import MembersMark from '../membership/MembersMark'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import SaveButton from '../ui/SaveButton'
import AudioWaves from '../ui/AudioWaves'
import GradientThumb from '../ui/GradientThumb'
import { MicStandIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import type { Tone } from '../ui/tone'

interface Props {
  show: Show
  tone: Tone
  /** this show is the one currently playing */
  playing: boolean
  onListen: () => void
}

/** One of the smaller "live now" cards. */
export default function LiveShowCard({ show, tone, playing, onListen }: Props) {
  return (
    <article onClick={onListen} className="cursor-pointer overflow-hidden rounded-lg border border-line bg-white shadow-sm transition hover:border-brand-border hover:shadow-md">
      <GradientThumb
        tone={tone}
        seed={show.title}
        className="h-[130px]"
        topLeft={<span className="flex items-center gap-1.5"><Badge variant="live">LIVE</Badge>{show.membersOnly && <MembersMark />}</span>}
        topRight={
          <span className="inline-flex items-center gap-1.5 rounded-[5px] bg-black/35 px-2 py-[3px] text-xs font-bold leading-none">
            <Icon icon={faHeadphones} size={11} />
            <span className="sr-only">Listeners: </span>
            {formatNumber(show.listeners)}
          </span>
        }
      >
        <MicStandIcon size={46} className="opacity-90" />
        {playing && <AudioWaves playing className="absolute bottom-2 left-3 h-6 w-16" />}
      </GradientThumb>
      <div className="p-4">
        <h3 className="truncate text-base font-bold">
          <button type="button" onClick={(e) => { e.stopPropagation(); onListen() }} className="max-w-full truncate rounded text-left hover:text-brand hover:underline">{show.title}</button>
        </h3>
        <p className="truncate text-[13px] text-muted"><ChannelLink id={show.channelId}>{show.channelName || show.host}</ChannelLink></p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Badge>{show.category}</Badge>
          <SaveButton id={show.id} title={show.title} className="ml-auto" />
          <Button
            size="sm"
            onClick={(e) => { e.stopPropagation(); onListen() }}
            aria-label={`${playing ? 'Pause' : 'Listen to'} ${show.title}`}
            icon={<Icon icon={playing ? faPause : faPlay} size={12} />}
          >
            {playing ? 'Pause' : 'Listen'}
          </Button>
        </div>
      </div>
    </article>
  )
}
