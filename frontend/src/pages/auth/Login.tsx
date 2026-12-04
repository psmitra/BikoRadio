import { faEnvelope, faLock } from '@fortawesome/free-solid-svg-icons'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import SocialButtons from '../../components/auth/SocialButtons'
import TextField from '../../components/auth/TextField'
import Button from '../../components/ui/Button'
import { useToast } from '../../components/ui/useToast'
import { logIn } from '../../services/auth'

export default function Login() {
  const navigate = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    if (next.email || next.password) return
    setBusy(true)
    try {
      await logIn(email, password)
      toast.success({ title: 'Welcome back!', message: 'You are logged in.' })
      navigate('/')
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not log in.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to follow channels, set reminders and save replays." footer={<>New to Biko Radio? <Link to="/signup" className="font-bold text-brand hover:underline">Create an account</Link></>}>
      <SocialButtons verb="Log in" />
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        {errors.form && <p role="alert" className="rounded-md bg-live-soft px-3 py-2 text-sm text-live">{errors.form}</p>}
        <TextField label="Email" icon={faEnvelope} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={errors.email} />
        <TextField
          label="Password"
          icon={faLock}
          password
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          aside={<Link to="/forgot-password" className="text-[13px] font-bold text-brand hover:underline">Forgot password?</Link>}
        />
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" defaultChecked className="size-4 accent-brand" /> Keep me logged in
        </label>
        <Button type="submit" className="w-full py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
      </form>
    </AuthLayout>
  )
}
