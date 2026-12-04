import { faLock } from '@fortawesome/free-solid-svg-icons'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import TextField from '../../components/auth/TextField'
import Button from '../../components/ui/Button'
import { useToast } from '../../components/ui/useToast'
import { resetPassword } from '../../services/auth'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const navigate = useNavigate()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (confirm !== password) next.confirm = 'Passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await resetPassword(email, password)
      toast.success({ title: 'Password changed', message: 'Log in with your new password.' })
      navigate('/login')
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not reset the password.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Set a new password" subtitle={email ? `For ${email}` : undefined} footer={<Link to="/login" className="font-bold text-brand hover:underline">← Back to log in</Link>}>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        {errors.form && <p role="alert" className="rounded-md bg-live-soft px-3 py-2 text-sm text-live">{errors.form}</p>}
        <TextField label="New password" icon={faLock} password autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={setPassword} error={errors.password} />
        <TextField label="Confirm new password" icon={faLock} password autoComplete="new-password" placeholder="Repeat the password" value={confirm} onChange={setConfirm} error={errors.confirm} />
        <Button type="submit" className="w-full py-3" disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</Button>
      </form>
    </AuthLayout>
  )
}
