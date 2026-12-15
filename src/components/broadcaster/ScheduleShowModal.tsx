import { useState, type FormEvent } from 'react'
import { scheduleShow } from '../../services/api'
import { formatWhen, isFuture, todayISO } from '../../utils/dates'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { useToast } from '../ui/useToast'

const input = 'w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20'
const empty = { title: '', date: '', time: '' }

interface Props {
  open: boolean
  onClose: () => void
}

/** "Schedule show" dialog, shared by Broadcaster tools and the Live shows page. */
export default function ScheduleShowModal({ open, onClose }: Props) {
  const toast = useToast()
  const [form, setForm] = useState(empty)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isFuture(form)) {
      toast.error({ title: 'Invalid date or time', message: 'Pick a date and time in the future.' })
      return
    }
    try {
      const show = await scheduleShow(form)
      setForm(empty)
      onClose()
      toast.success({ title: 'Show scheduled', message: `“${show.title}” · ${formatWhen(show)}`, to: '/live', linkLabel: 'View schedule' })
    } catch {
      toast.error({ title: 'Could not schedule show', message: 'Something went wrong. Please try again.' })
    }
  }

  return (
    <Modal title="Schedule show" open={open} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input required maxLength={80} className={input} placeholder="Show title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Show title" />
        <div className="grid grid-cols-2 gap-3">
          <input required type="date" min={todayISO()} className={input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} aria-label="Date" />
          <input required type="time" className={input} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} aria-label="Time" />
        </div>
        <Button type="submit" className="w-full">Schedule</Button>
      </form>
    </Modal>
  )
}
