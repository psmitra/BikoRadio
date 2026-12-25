// Pure logic for "signing in keeps failing" (the same rules as the calls app). No browser APIs, so it is easy to check.

/** Timestamps within the last `windowMs`, plus `now`. */
export function recordEvent(previous: number[], now: number, windowMs: number): number[] {
  return [...previous.filter((t) => now - t < windowMs), now]
}

export type SignInAction = 'soft' | 'reset' | 'give-up'

/**
 * What to do on the n-th sign-in attempt inside the window:
 *  1st: a normal trip through sign-in;
 *  2nd: it did not help, so wipe the session completely and sign in from scratch;
 *  3rd+: even that did not help, stop and tell the user.
 */
export function nextSignInAction(attemptsInWindow: number): SignInAction {
  if (attemptsInWindow <= 1) return 'soft'
  if (attemptsInWindow === 2) return 'reset'
  return 'give-up'
}
