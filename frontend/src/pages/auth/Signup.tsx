import { faEnvelope, faLocationDot, faLock, faUser } from '@fortawesome/free-solid-svg-icons'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import TextField from '../../components/auth/TextField'
import Button from '../../components/ui/Button'
import Icon from '../../components/ui/Icon'
import { useToast } from '../../components/ui/useToast'
import { COUNTRY_GROUPS } from '../../data/countries'
import { signUp } from '../../services/auth'

/** 0 to 4 */
function strength(p: string) {
  return [p.length >= 8, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length
}
const LABELS = ['Too short', 'Weak', 'Okay', 'Good', 'Strong']
const BARS = ['bg-live', 'bg-live', 'bg-gold', 'bg-green', 'bg-green']

export default function Signup() {
  const navigate = useNavigate()
  const toast = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [country, setCountry] = useState('')
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const score = strength(password)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = 'Enter your name.'
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter a valid email address.'
    if (!country) next.country = 'Choose your country.'
    if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (confirm !== password) next.confirm = 'Passwords do not match.'
    if (!agree) next.agree = 'Please accept the terms to continue.'
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await signUp(name, email, password, country)
      toast.success({ title: 'Account created', message: `Welcome to Biko Radio, ${name.trim().split(' ')[0]}!` })
      navigate('/')
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not create the account.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Join Biko Radio. It’s free." footer={<>Already have an account? <Link to="/login" className="font-bold text-brand hover:underline">Log in</Link></>}>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        {errors.form && <p role="alert" className="rounded-md bg-live-soft px-3 py-2 text-sm text-live">{errors.form}</p>}
        <TextField label="Full name" icon={faUser} autoComplete="name" placeholder="Your name" value={name} onChange={setName} error={errors.name} />
        <TextField label="Email" icon={faEnvelope} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={errors.email} />
        <div>
          <label htmlFor="country" className="mb-1 block text-sm font-bold">Country</label>
          <div className={`flex items-center gap-2 rounded-md border bg-white px-3 focus-within:ring-2 ${errors.country ? 'border-live focus-within:ring-live/20' : 'border-line focus-within:border-brand focus-within:ring-brand/20'}`}>
            <Icon icon={faLocationDot} size={15} className="text-subtle" />
            <select id="country" value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country" aria-invalid={errors.country ? true : undefined} className={`min-w-0 flex-1 bg-transparent py-2.5 text-[15px] outline-none ${country ? '' : 'text-faint'}`}>
              <option value="">Select your country</option>
              {COUNTRY_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.countries.map((c) => <option key={c.code} value={c.code} className="text-ink">{c.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          {errors.country && <p className="mt-1 text-[13px] text-live">{errors.country}</p>}
        </div>
        <div>
          <TextField label="Password" icon={faLock} password autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={setPassword} error={errors.password} />
          {password && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? BARS[score] : 'bg-line-soft'}`} />)}
              </div>
              <p className="mt-1 text-xs text-muted">Password strength: <strong className="text-ink">{LABELS[score]}</strong></p>
            </div>
          )}
        </div>
        <TextField label="Confirm password" icon={faLock} password autoComplete="new-password" placeholder="Repeat your password" value={confirm} onChange={setConfirm} error={errors.confirm} />
        <div>
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-brand" />
            <span>I agree to the <a href="#" className="font-bold text-brand hover:underline">Terms</a> and <a href="#" className="font-bold text-brand hover:underline">Privacy Policy</a>.</span>
          </label>
          {errors.agree && <p className="mt-1 text-[13px] text-live">{errors.agree}</p>}
        </div>
        <Button type="submit" className="w-full py-3" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
      </form>
    </AuthLayout>
  )
}
