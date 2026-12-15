import { faMicrophone, faPhone, faRightFromBracket, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useRef, useState } from 'react'
import { approveCaller, joinQueue, leaveQueue } from '../../services/api'
import { useQueueStatus } from '../../services/store'
import type { QueueStatus } from '../../types'
import MicTestModal from '../broadcaster/MicTestModal'
import Button from '../ui/Button'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import { useToast } from '../ui/useToast'

const statusText: Record<QueueStatus, string> = {
  idle: 'Host approval required before you go on air.',
  queued: "You're in the queue. Waiting for the host to approve you…",
  approved: 'Approved! The host will bring you on air shortly.',
  onAir: "You're on air.",
}

export default function CallInCard() {
  const toast = useToast()
  const [status] = useQueueStatus()
  const [busy, setBusy] = useState(false)
  const [micOpen, setMicOpen] = useState(false)

  // Demo only: a timer stands in for the host's approval until the backend exists.
  useEffect(() => {
    if (status !== 'queued') return
    const t = setTimeout(() => void approveCaller(), 4000)
    return () => clearTimeout(t)
  }, [status])

  // Tell the caller when the (simulated) host approves them.
  const prevStatus = useRef(status)
  useEffect(() => {
    if (prevStatus.current === 'queued' && status === 'approved') {
      toast.success({ title: "You've been approved!", message: 'The host will bring you on air shortly.' })
    }
    prevStatus.current = status
  }, [status, toast])

  const join = async () => {
    setBusy(true)
    try {
      await joinQueue()
      toast.success({ title: "You're in the queue", message: 'Waiting for the host to approve you.' })
    } catch {
      toast.error({ title: 'Could not join the queue', message: 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    setBusy(true)
    try {
      await leaveQueue()
      toast.success({ title: 'Left the queue', message: 'You can rejoin whenever you like.' })
    } catch {
      toast.error({ title: 'Could not leave the queue', message: 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const inQueue = status !== 'idle'
  const tone = status === 'onAir' ? 'bg-live' : status === 'approved' ? 'bg-green' : 'bg-gold'

  return (
    <Card className="flex flex-col border-brand-border/60 bg-brand-tint">
      <div className="flex items-center gap-2.5">
        <Icon icon={faPhone} className="shrink-0 text-brand" size={22} />
        <h2 className="text-lg font-extrabold sm:text-xl">Call in to the show</h2>
      </div>
      <p className="mt-1 text-sm text-muted">Be part of the conversation. Ask a question or add your voice.</p>

      {inQueue ? (
        <div className="mt-3 space-y-3">
          <p role="status" className="flex items-center gap-2.5 rounded-lg border border-line bg-white px-3 py-2.5 text-sm font-bold">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${tone} ${status === 'queued' ? 'animate-pulse' : ''}`} />
            {statusText[status]}
          </p>
          <Button variant="danger" className="w-full" onClick={leave} disabled={busy} icon={<Icon icon={faRightFromBracket} />}>
            Leave queue
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-2.5 min-[480px]:flex-row xl:flex-col">
          <Button className="min-[480px]:flex-1 xl:flex-none" onClick={join} disabled={busy} icon={<Icon icon={faUsers} />}>
            Join call queue
          </Button>
          <Button variant="outline" className="min-[480px]:flex-1 xl:flex-none" onClick={() => setMicOpen(true)} icon={<Icon icon={faMicrophone} />}>
            Test microphone
          </Button>
        </div>
      )}
      {!inQueue && <p className="mt-2.5 text-center text-[13px] text-muted xl:text-left" role="status">{statusText.idle}</p>}
      <MicTestModal open={micOpen} onClose={() => setMicOpen(false)} />
    </Card>
  )
}
