// Biko Radio has no login or sign-up of its own: members sign in on the main platform and arrive here already
// signed in. This file is the one place that knows who they are: the backend's session says so, and
// PlatformUserProvider (components/auth) puts the answer here before any screen is drawn.
import { createContext, useContext } from 'react'

export interface PlatformUser {
  /** the member's id on the main platform */
  id: string
  name: string
  /** address of their photo, when they have one */
  image: string | null
}

export const PlatformUserContext = createContext<PlatformUser | null>(null)

/** The signed-in member. Screens are only drawn once there is one, so this never returns nothing. */
export function usePlatformUser(): PlatformUser {
  const user = useContext(PlatformUserContext)
  if (!user) throw new Error('usePlatformUser must be used inside <PlatformUserProvider>')
  return user
}
