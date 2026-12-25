import type { ReactNode } from 'react'

/** The plain centred screen used while signing in and when signing in is not possible. */
export default function SignInNotice({ title, children, busy = false }: { title: string; children?: ReactNode; busy?: boolean }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-sm text-center">
        {busy && <div aria-hidden="true" className="mx-auto mb-4 size-9 animate-spin rounded-full border-4 border-line border-t-brand" />}
        <h1 className="text-lg font-extrabold text-navy">{title}</h1>
        {children && <div className="mt-2 space-y-4 text-sm text-muted">{children}</div>}
      </div>
    </main>
  )
}

/** What to tell someone we could not sign in, with the two things they can do. */
export function CouldNotSignIn({ onRetry, platformName, platformUrl }: { onRetry: () => void; platformName: string; platformUrl: string }) {
  return (
    <SignInNotice title="We couldn’t sign you in">
      <p>
        Biko Radio signs you in with your {platformName} account. Make sure you are signed in on {platformName}, then try again.
      </p>
      <p className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={onRetry} className="btn-blue rounded-md border px-4 py-2 text-sm font-bold">Try again</button>
        <a href={platformUrl} className="font-bold text-brand hover:underline">Go to {platformName}</a>
      </p>
    </SignInNotice>
  )
}
