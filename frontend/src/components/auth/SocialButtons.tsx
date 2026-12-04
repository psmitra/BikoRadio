import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { socialLogIn } from '../../services/auth'
import { useToast } from '../ui/useToast'

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
    <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h5.9a5.04 5.04 0 0 1-2.19 3.3v2.74h3.54c2.07-1.9 3.25-4.72 3.25-8.07z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.54-2.74c-.98.66-2.24 1.06-3.74 1.06-2.87 0-5.3-1.94-6.17-4.55H2.17v2.83A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.83 14.11a6.6 6.6 0 0 1 0-4.22V7.06H2.17a11 11 0 0 0 0 9.88l3.66-2.83z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.17 7.06l3.66 2.83C6.7 7.32 9.13 5.38 12 5.38z" />
  </svg>
)
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.79-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.95h-1.52c-1.49 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12z" /></svg>
)
const AppleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="currentColor" d="M16.37 1.43c0 1.14-.46 2.22-1.2 3-.8.84-2.1 1.5-3.14 1.42-.13-1.1.43-2.27 1.15-3 .8-.84 2.18-1.46 3.19-1.42zM20.5 17.3c-.55 1.27-.82 1.84-1.53 2.96-.99 1.57-2.39 3.52-4.12 3.54-1.54.02-1.94-1-4.03-.99-2.09.01-2.53 1.01-4.07.99-1.73-.02-3.05-1.78-4.04-3.35C.01 16.1-.28 10.9 1.43 8.27 2.64 6.4 4.55 5.3 6.35 5.3c1.83 0 2.98 1 4.49 1 1.46 0 2.35-1 4.47-1 1.6 0 3.3.87 4.5 2.38-3.95 2.16-3.31 7.8.69 9.62z" /></svg>
)

const PROVIDERS = [
  { name: 'Google', icon: <GoogleIcon /> },
  { name: 'Facebook', icon: <FacebookIcon /> },
  { name: 'Apple', icon: <AppleIcon /> },
]

/** "Continue with …" buttons plus the "or" divider that goes under them. */
export default function SocialButtons({ verb }: { verb: 'Log in' | 'Sign up' }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const go = async (name: string) => {
    setBusy(name)
    await socialLogIn(name)
    toast.success({ title: `Signed in with ${name}`, message: 'Demo sign-in: no real account was contacted.' })
    navigate('/')
  }

  return (
    <div>
      <div className="grid gap-2.5">
        {PROVIDERS.map((p) => (
          <button
            key={p.name}
            type="button"
            disabled={busy !== null}
            onClick={() => void go(p.name)}
            className="flex items-center justify-center gap-3 rounded-md border border-line bg-white px-4 py-2.5 text-[15px] font-bold transition hover:bg-surface disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {p.icon}
            {busy === p.name ? 'Connecting…' : `${verb} with ${p.name}`}
          </button>
        ))}
      </div>
      <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-faint">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  )
}
