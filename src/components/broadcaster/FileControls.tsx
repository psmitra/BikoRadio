import { faBackward, faCirclePause, faCirclePlay, faFileAudio, faForward, faRotateLeft, faStop } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { pauseFile, playPosition, resumeFile, seekFile, setFileRate, setGuestVolume, stopFile, useLive } from '../../services/live'
import { formatDuration } from '../../utils/format'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import VolumeControl from '../ui/VolumeControl'
import { useToast } from '../ui/useToast'

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2]
const JUMP = 10

/**
 * The host's controls for the recorded file that is on air. What it shows is what your listeners hear.
 * Where Biko Radio's server plays the file this is its remote control, and closing or reloading this page changes
 * nothing for listeners. Where this page plays it itself (`play.local`), the file stops when the page goes, and
 * "Continue" starts it again from where it was.
 */
export default function FileControls({ onAnother }: { onAnother: () => void }) {
  const toast = useToast()
  const on = useLive()
  const play = on.play
  const [, tick] = useState(0)
  // while you drag the bar it shows where you are pointing; the file jumps when you let go
  const [drag, setDrag] = useState<number | null>(null)

  const moving = !!play?.playing && !play.waiting
  useEffect(() => {
    if (!moving) return
    const t = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(t)
  }, [moving])

  if (!play) return null
  const at = playPosition(play)
  const length = play.seconds
  const shown = drag ?? at
  const sent = (ok: boolean) => {
    if (!ok) toast.error({ title: 'Not connected', message: 'Check your connection and try again in a moment.' })
  }
  const jump = (to: number) => sent(seekFile(length > 0 ? Math.min(Math.max(0, to), length) : Math.max(0, to)))
  const commit = () => {
    if (drag === null) return
    jump(drag)
    setDrag(null)
  }
  const monitor = on.guestVolumes[String(play.uid)] ?? 1
  const status = play.error || play.interrupted ? 'Stopped' : play.finished ? 'Finished' : play.playing ? (play.waiting ? 'Loading…' : 'Playing') : 'Paused'

  return (
    <Card className="space-y-4" data-file-controls>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Icon icon={faFileAudio} size={22} className="shrink-0 text-brand" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">Recorded file on air</p>
            <h3 className="truncate text-lg font-extrabold leading-tight">{play.title}</h3>
          </div>
        </div>
        <span data-file-status className={`rounded-full px-2.5 py-1 text-xs font-bold ${play.playing && !play.waiting ? 'bg-green/10 text-green' : play.error ? 'bg-live-soft text-live' : 'bg-surface text-muted'}`}>{status}</span>
      </div>

      {play.error && <p role="alert" className="rounded-md border border-live/40 bg-live-soft px-3 py-2 text-sm">{play.error} {play.local ? 'Choose another file, or use your microphone.' : 'Press play to try again, or choose another file.'}</p>}
      {!play.error && play.interrupted && <p role="alert" data-file-interrupted className="rounded-md border border-live/40 bg-live-soft px-3 py-2 text-sm">The file stopped at {formatDuration(at)} because this page was closed or reloaded. Your listeners hear nothing from it until you continue.</p>}

      <div>
        <input
          type="range"
          min={0}
          max={length > 0 ? length : Math.max(1, at)}
          step={1}
          value={Math.min(shown, length > 0 ? length : shown)}
          disabled={length <= 0}
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          aria-label="Position in the file"
          aria-valuetext={`${formatDuration(shown)} of ${formatDuration(length)}`}
          className="biko-range w-full"
          style={{ ['--pct' as string]: `${length > 0 ? (shown / length) * 100 : 0}%` }}
        />
        <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-muted">
          <span data-file-position>{formatDuration(shown)}</span>
          <span>{length > 0 ? formatDuration(length) : '--:--'}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="icon" aria-label={`Back ${JUMP} seconds`} title={`Back ${JUMP} seconds`} onClick={() => jump(at - JUMP)} icon={<Icon icon={faBackward} size={14} />} />
        {play.playing ? (
          <Button onClick={() => sent(pauseFile())} icon={<Icon icon={faCirclePause} size={16} />}>Pause</Button>
        ) : (
          <Button onClick={() => sent(resumeFile())} icon={<Icon icon={play.finished ? faRotateLeft : faCirclePlay} size={16} />}>{play.finished ? 'Play again' : play.interrupted ? `Continue from ${formatDuration(at)}` : 'Play'}</Button>
        )}
        <Button variant="icon" aria-label={`Forward ${JUMP} seconds`} title={`Forward ${JUMP} seconds`} onClick={() => jump(at + JUMP)} icon={<Icon icon={faForward} size={14} />} />
        <label className="ml-1 flex items-center gap-2 text-sm font-bold">
          Speed
          <select value={play.rate} onChange={(e) => sent(setFileRate(Number(e.target.value)))} className="rounded-md border border-line bg-white px-2 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
            {(RATES.includes(play.rate) ? RATES : [...RATES, play.rate].sort((a, b) => a - b)).map((r) => <option key={r} value={r}>{r}x</option>)}
          </select>
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" onClick={onAnother}>Play another file</Button>
          <Button variant="danger" onClick={() => sent(stopFile())} icon={<Icon icon={faStop} size={13} />}>Stop the file</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
        <p className="text-xs text-muted">{play.local ? 'The file plays from this page: keep it open. If you close or reload it, the file stops until you come back and continue.' : 'The file plays on Biko Radio, not on this device: you can close or reload this page and your listeners keep hearing it.'}</p>
        <div className="flex items-center gap-2 text-xs font-bold text-muted">
          What you hear
          <VolumeControl volume={monitor} onVolume={(v) => setGuestVolume(String(play.uid), v)} buttonClass="size-8" sliderClass="w-20" />
        </div>
      </div>
    </Card>
  )
}
