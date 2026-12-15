// Biko Radio has no login or sign-up of its own: members sign in on the main platform (Lumumba) and arrive
// here already signed in. This file is the one place that knows who they are.
//
// Today it returns a placeholder member so the screens work on their own. When the platform integration
// exists, read the signed-in user from the platform's session or token here and return it instead.
export interface PlatformUser {
  name: string
}

const PLACEHOLDER: PlatformUser = { name: 'Lumumba member' }

export const usePlatformUser = (): PlatformUser => PLACEHOLDER
