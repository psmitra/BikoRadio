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
    if (!inQueue) {
      toast.error({ title: 'Not in the queue', message: 'Join the call queue first.' })
      return
    }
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

  return (
    <Card className="flex flex-col lg:border-brand-border/60 lg:bg-brand-tint">
      <div className="flex items-center gap-2.5">
        <Icon icon={faPhone} className="text-amber lg:text-brand" size={26} />
        <h2 className="text-[22px] font-extrabold lg:text-xl">Call in to the show</h2>
      </div>
      <p className="-mt-0.5 mb-3 ml-9 text-base text-muted lg:ml-0 lg:mt-1 lg:mb-4 lg:text-sm fit:mb-3"><span className="lg:hidden">Share your voice.</span><span className="hidden lg:inline">Be part of the conversation. Share your thoughts, ask a question or add your voice.</span></p>
      <div className="grid grid-cols-2 gap-2.5 lg:flex lg:flex-1 lg:flex-col lg:[&>button]:flex-1">
        <Button className="col-span-2 lg:col-span-1" onClick={join} disabled={busy || inQueue} icon={<Icon icon={faUsers} className="lg:hidden" />}>
          {inQueue ? 'In call queue' : 'Join call queue'}
        </Button>
        <Button variant="outline" className="max-lg:border-brand-border max-lg:gap-1.5 max-lg:whitespace-nowrap max-lg:bg-brand-tint max-lg:px-2 max-lg:text-[13px]" onClick={() => setMicOpen(true)} icon={<Icon icon={faMicrophone} />}>
          Test microphone
        </Button>
        <Button variant="danger" className="max-lg:gap-1.5 max-lg:whitespace-nowrap max-lg:border-live max-lg:px-2 max-lg:text-[13px]" onClick={leave} disabled={busy} icon={<Icon icon={faRightFromBracket} />}>
          Leave queue
        </Button>
      </div>
      <p className="mt-3 text-center text-sm text-muted lg:text-left fit:mt-2" role="status">{status === 'idle' ? <><span className="lg:hidden">Host approval required.</span><span className="hidden lg:inline">{statusText.idle}</span></> : statusText[status]}</p>
      <MicTestModal open={micOpen} onClose={() => setMicOpen(false)} />
    </Card>
  )
}
