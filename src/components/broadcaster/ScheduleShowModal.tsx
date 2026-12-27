import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { scheduleShow, SCHEDULE_WAIT_MIN, updateScheduledShow } from '../../services/notices'
import type { Show } from '../../types'
import { useChannels } from '../../services/store'
import { useTierNames } from '../../services/tierNames'
import { formatWhen, isFuture, todayISO } from '../../utils/dates'
import { clockKey, dayKey, useZone } from '../../utils/zone'
import { readThumbnail, type Cover } from '../../utils/thumbnail'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { useToast } from '../ui/useToast'

const input = 'w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20'
const empty = { title: '', date: '', time: '', membersOnly: false }
/** A show's title and its time, as the date and time fields want them (the member's zone). */
function formOf(show: Show) {
  return { membersOnly: !!show.membersOnly, title: show.title, date: dayKey(show.startsAt), time: clockKey(show.startsAt) }
}

interface Props {
  open: boolean
  onClose: () => void
  /** one of your scheduled shows: the dialog changes it instead of scheduling a new one (give the dialog `key={show.id}`) */
  edit?: Show | null
}

/**
 * "Schedule show" dialog, shared by Broadcaster tools and the Live shows page. A scheduled show is an announcement
 * (its thumbnail and its time): it does not start by itself, the host goes live from the studio.
 */
export default function ScheduleShowModal({ open, onClose, edit }: Props) {
  const zone = useZone()
  const toast = useToast()
  const [channels] = useChannels()
  const [form, setForm] = useState(() => (edit ? formOf(edit) : empty))
  const [pick, setPick] = useState('')
  const [cover, setCover] = useState<Cover | undefined>()
  const [busy, setBusy] = useState(false)
  const names = useTierNames()
  const channelId = channels.some((c) => c.id === pick) ? pick : (channels[0]?.id ?? '')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isFuture(form)) {
      toast.error({ title: 'Invalid date or time', message: 'Pick a date and time in the future.' })
      return
    }
    setBusy(true)
    try {
      if (edit) {
        const { coverSaved } = await updateScheduledShow(edit.id, { ...form, cover: cover?.file })
        onClose()
        toast.success({ title: 'Show updated', message: `“${form.title.trim()}” · ${formatWhen(form)}` })
        if (!coverSaved) toast.error({ title: 'The image was not saved', message: 'The show keeps its earlier thumbnail.' })
        return
      }
      const { show, coverSaved } = await scheduleShow({ ...form, channelId, cover: cover?.file })
      setForm(empty)
      setCover(undefined)
      onClose()
      toast.success({ title: 'Show scheduled', message: `“${show.title}” · ${formatWhen(form)}. Go live from the studio at that time.`, to: '/schedule', linkLabel: 'View schedule' })
      if (!coverSaved) toast.error({ title: 'The image was not saved', message: 'Your show is scheduled without a thumbnail.' })
    } catch (err) {
      toast.error({ title: edit ? 'Could not update the show' : 'Could not schedule show', message: err instanceof Error ? err.message : 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={edit ? 'Edit scheduled show' : 'Schedule show'} open={open} onClose={onClose}>
      {channels.length === 0 && !edit ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">You need a channel before you can schedule a show.</p>
          <Link to="/channels" onClick={onClose}><Button variant="gold">Create a channel</Button></Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {channels.length > 1 && !edit && (
            <select className={input} value={channelId} onChange={(e) => setPick(e.target.value)} aria-label="Channel">
              {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <input required maxLength={80} className={input} placeholder="Show title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Show title" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="date" min={todayISO()} className={input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} aria-label="Date" />
            <input required type="time" className={input} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} aria-label="Time" />
          </div>
          <p className="-mt-1 text-xs text-muted">The time is in {zone.label}.</p>
          <label className="flex items-start gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-sm font-normal">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={form.membersOnly} onChange={(e) => setForm({ ...form, membersOnly: e.target.checked })} />
            <span><strong className="font-bold">Members only</strong><span className="block text-xs text-muted">Only {names[2]} members of the channel can come in. Its recording is kept for {names[1]} and {names[2]} members.</span></span>
          </label>
          <div className="flex items-center gap-3">
            <div className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-surface text-xs text-muted">
              {cover || edit?.thumbnail ? <img src={cover?.preview ?? edit?.thumbnail} alt="Thumbnail preview" className="size-full object-cover" /> : 'No image'}
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="cursor-pointer rounded-md border border-line px-3 py-2 text-sm font-bold hover:bg-surface">
                {cover || edit?.thumbnail ? 'Change thumbnail' : 'Add thumbnail'}
                <input type="file" accept="image/*" className="sr-only" aria-label="Thumbnail" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readThumbnail(f).then(setCover).catch(() => toast.error({ title: 'Could not use this image', message: 'Try a JPEG or PNG picture.' })); e.target.value = '' }} />
              </label>
              {cover && <button type="button" onClick={() => setCover(undefined)} className="rounded-md px-3 py-2 text-sm font-bold text-live hover:bg-surface">Remove</button>}
            </div>
          </div>
          <p className="text-xs text-muted">The show does not start by itself. Go live from the studio at that time; if you have not started {SCHEDULE_WAIT_MIN} minutes after it, the show is taken off the schedule.</p>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Schedule'}</Button>
        </form>
      )}
    </Modal>
  )
}
