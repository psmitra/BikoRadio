import { faVolumeHigh, faVolumeLow, faVolumeXmark } from '@fortawesome/free-solid-svg-icons'
import { useRef } from 'react'
import Icon from './Icon'

interface Props {
  /** 0 to 1 */
  volume: number
  onVolume: (v: number) => void
  /** light: on white cards; dark: on photos / dark banners */
  tone?: 'light' | 'dark'
  /** Size of the mute button, as Tailwind classes. */
  buttonClass?: string
  className?: string
  /** width of the slider, e.g. 'w-16' for tight spaces */
  sliderClass?: string
}

const tones = {
  light: { btn: 'border-line bg-white text-muted hover:bg-surface', range: '' },
  dark: { btn: 'border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20', range: 'biko-range-dark' },
}

/** The one volume control used by every player: a mute button and a slider, same look everywhere. */
export default function VolumeControl({ volume, onVolume, tone = 'light', buttonClass = 'size-10', className = '', sliderClass = 'w-24' }: Props) {
  const last = useRef(0.6)
  const muted = volume === 0
  const toggle = () => {
    if (muted) onVolume(last.current || 0.6)
    else {
      last.current = volume
      onVolume(0)
    }
  }
  const t = tones[tone]
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={toggle}
        aria-label={muted ? 'Unmute' : 'Mute'}
        aria-pressed={muted}
        title={muted ? 'Unmute' : 'Mute'}
        className={`grid shrink-0 place-items-center rounded-md border transition ${buttonClass} ${t.btn}`}
      >
        <Icon icon={muted ? faVolumeXmark : volume < 0.5 ? faVolumeLow : faVolumeHigh} size={16} className={muted ? 'text-live' : ''} />
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => onVolume(Number(e.target.value))}
        aria-label="Volume"
        className={`biko-range min-w-0 ${sliderClass} ${t.range}`}
        style={{ ['--pct' as string]: `${volume * 100}%` }}
      />
    </div>
  )
}
