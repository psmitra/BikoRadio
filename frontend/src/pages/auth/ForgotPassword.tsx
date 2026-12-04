import { faEnvelope, faEnvelopeCircleCheck } from '@fortawesome/free-solid-svg-icons'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import TextField from '../../components/auth/TextField'
import Button from '../../components/ui/Button'
import Icon from '../../components/ui/Icon'
import { requestPasswordReset } from '../../services/auth'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address.')
    setError('')
    setBusy(true)
    await requestPasswordReset(email)
    setBusy(false)
    setSent(true)
  }

  const back = <Link to="/login" className="font-bold text-brand hover:underline">← Back to log in</Link>

  if (sent) {
    return (
      <AuthLayout title="Check your email" footer={back}>
        <div className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-tint text-brand"><Icon icon={faEnvelopeCircleCheck} size={28} /></span>
          <p className="mt-4 text-sm text-muted">If an account exists for <strong className="text-ink">{email}</strong>, we’ve sent a link to reset your password. It can take a minute to arrive.</p>
          <Button variant="outline" className="mt-5 w-full" onClick={() => setSent(false)}>Use a different email</Button>
          {/* Demo only: with no email backend, this opens the reset page the email link would. */}
          <Link to={`/reset-password?email=${encodeURIComponent(email)}`} className="mt-3 block text-[13px] font-bold text-brand hover:underline">Demo: open the reset link</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we’ll send you a link to reset it." footer={back}>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        <TextField label="Email" icon={faEnvelope} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={error} />
        <Button type="submit" className="w-full py-3" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
      </form>
    </AuthLayout>
  )
}
