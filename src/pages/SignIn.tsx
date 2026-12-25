import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import SignInNotice, { CouldNotSignIn } from '../components/auth/SignInNotice'
import { PLATFORM_NAME, PLATFORM_URL, forgetAttempts, goToSignIn, safeNext, sessionResetUrl, signInNow, signInUrl } from '../services/auth'

/**
 * /login: where the backend sends the browser when signing in did not work (`?error=signin`) or after the session
 * was wiped (`?reset=1`). It starts the sign-in again by itself; when that keeps failing it says so instead of looping.
 */
export default function SignIn() {
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const afterReset = params.get('reset') === '1'
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    // Straight after a reset: one clean sign-in (the reset was already counted). Otherwise this is another attempt.
    if (afterReset) signInNow(next)
    else if (!goToSignIn(next)) setTimeout(() => setStuck(true), 0)
  }, [afterReset, next])

  if (stuck) {
    return (
      <CouldNotSignIn
        platformName={PLATFORM_NAME}
        platformUrl={PLATFORM_URL}
        onRetry={() => {
          forgetAttempts()
          window.location.assign(sessionResetUrl(next))
        }}
      />
    )
  }

  return (
    <SignInNotice title={`Signing you in with ${PLATFORM_NAME}…`} busy>
      <p>
        <a href={signInUrl(next)} className="font-bold text-brand hover:underline">Click here if nothing happens</a>
      </p>
    </SignInNotice>
  )
}
