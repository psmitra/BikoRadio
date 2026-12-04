import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BikoLogo } from '../ui/BrandLogos'

/** Shared frame for login, sign up and password pages: brand panel on the left (desktop), form card on the right. */
export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-linear-to-br from-navy-dark via-navy-mid to-blue-deep p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/" aria-label="Biko Radio home" className="inline-flex w-fit rounded-xl bg-white px-4 py-2"><BikoLogo className="h-14" /></Link>
        <div className="relative z-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-periwinkle">Radio · People · Community · Change</p>
          <h2 className="mt-4 max-w-md text-4xl font-extrabold leading-tight">Different voices. A stronger tomorrow.</h2>
          <p className="mt-4 max-w-md text-white/80">Follow your favourite channels, get reminders before shows start, save replays and join the live chat.</p>
        </div>
        <img src="/images/africa-map.svg" alt="" aria-hidden="true" onError={(e) => (e.currentTarget.style.display = 'none')} className="pointer-events-none absolute -bottom-10 -right-10 w-96 opacity-15 invert" />
        <p className="relative z-10 text-sm text-white/60">Radio for a more connected world.</p>
      </aside>

      <main className="flex flex-col items-center justify-center bg-card px-4 py-8 sm:px-8">
        <Link to="/" aria-label="Biko Radio home" className="mb-6 lg:hidden"><BikoLogo className="h-14" /></Link>
        <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-[26px] font-extrabold leading-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-5 text-center text-sm text-muted">{footer}</p>}
      </main>
    </div>
  )
}
