import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { PLATFORM_NAME, PLATFORM_URL, forgetAttempts, goToSignIn, here, rememberPlatformAddress, safeNext, sessionResetUrl, setPlatformAddress, signInSucceeded } from '../../services/auth'
import { backendUrl } from '../../services/backend'
import { PlatformUserContext, type PlatformUser } from '../../services/platformUser'
import SignInNotice, { CouldNotSignIn } from './SignInNotice'
import { loadZone, watchZone } from '../../utils/zone'

type State = { is: 'checking' } | { is: 'leaving' } | { is: 'signedIn'; user: PlatformUser } | { is: 'stuck' } | { is: 'unreachable' }

/**
 * A link from the main platform may say who it signed in (`?as=<id>`) and at which of its addresses (`?gw=`).
 * Both are read once and taken out of the address bar.
 */
function takeArrivalHints(): { as: string | null } {
  const url = new URL(window.location.href)
  const as = url.searchParams.get('as')
  const gw = url.searchParams.get('gw')
  if (as === null && gw === null) return { as: null }
  rememberPlatformAddress(gw)
  url.searchParams.delete('as')
  url.searchParams.delete('gw')
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  return { as }
}

/**
 * Finds out who is signed in before anything is drawn, and sends people who are not through sign-in.
 * Until the answer is there the page stays empty (just the background), so nobody sees the app as someone else.
 */
export function PlatformUserProvider({ children }: { children: ReactNode }) {
  const onSignInPage = useLocation().pathname === '/login'
  const [state, setState] = useState<State>({ is: 'checking' })

  const check = useCallback(async () => {
    const { as } = takeArrivalHints()
    let user: PlatformUser | null
    try {
      const res = await fetch(backendUrl('/api/auth/session'), { credentials: 'include', cache: 'no-store' })
      if (!res.ok) throw new Error(`status ${res.status}`)
      const answer = (await res.json()) as { user: PlatformUser | null; gw?: string | null }
      user = answer.user
      setPlatformAddress(answer.gw)
    } catch {
      setState({ is: 'unreachable' })
      return
    }
    // Signed in here as someone else than the platform just sent (two accounts in one browser): sign in again, once.
    const wrongAccount = !!user && !!as && as !== user.id
    if (user && !wrongAccount) {
      signInSucceeded()
      // times follow the flag the member browses on the platform: know the zone before the first screen is drawn
      await loadZone()
      watchZone()
      setState({ is: 'signedIn', user: { id: user.id, name: user.name || 'Member', image: user.image ?? null } })
      return
    }
    setState(goToSignIn(here()) ? { is: 'leaving' } : { is: 'stuck' })
  }, [])

  useEffect(() => {
    // /login decides for itself what to do (see pages/SignIn.tsx)
    if (!onSignInPage) void check() // eslint-disable-line react-hooks/set-state-in-effect -- the answer comes from the backend
  }, [onSignInPage, check])

  if (onSignInPage) return children
  if (state.is === 'signedIn') return <PlatformUserContext.Provider value={state.user}>{children}</PlatformUserContext.Provider>
  if (state.is === 'stuck') {
    return (
      <CouldNotSignIn
        platformName={PLATFORM_NAME}
        platformUrl={PLATFORM_URL}
        onRetry={() => {
          forgetAttempts()
          window.location.assign(sessionResetUrl(safeNext(here())))
        }}
      />
    )
  }
  if (state.is === 'unreachable') {
    return (
      <SignInNotice title="Could not reach Biko Radio’s server">
        <p>Check your connection and try again.</p>
        <p>
          <button
            type="button"
            onClick={() => {
              setState({ is: 'checking' })
              void check()
            }}
            className="btn-blue rounded-md border px-4 py-2 text-sm font-bold"
          >
            Try again
          </button>
        </p>
      </SignInNotice>
    )
  }
  return null // checking, or on the way to sign in
}
