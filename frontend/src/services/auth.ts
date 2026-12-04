// Demo-only sign-in. Accounts live in this browser's localStorage so the pages work without a backend.
// When the NestJS API exists, these functions call it instead (and the password never leaves the server).
import { getItem, setItem, useStored } from './store'

export interface Account { name: string; email: string; hash: string; country?: string }
export interface Session { name: string; email: string; country?: string }

const ACCOUNTS = 'biko-radio:accounts'
const SESSION = 'biko-radio:session'
const NO_ACCOUNTS: Account[] = []

const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms))
const norm = (email: string) => email.trim().toLowerCase()

async function hash(email: string, password: string): Promise<string> {
  const data = new TextEncoder().encode(`${norm(email)}:${password}`)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const accounts = () => getItem<Account[]>(ACCOUNTS, NO_ACCOUNTS)

export const useSession = () => useStored<Session | null>(SESSION, null)

export async function signUp(name: string, email: string, password: string, country: string): Promise<void> {
  await delay()
  if (accounts().some((a) => a.email === norm(email))) throw new Error('An account with this email already exists. Try logging in.')
  const account = { name: name.trim(), email: norm(email), hash: await hash(email, password), country }
  setItem(ACCOUNTS, [...accounts(), account])
  setItem<Session>(SESSION, { name: account.name, email: account.email, country })
}

export async function logIn(email: string, password: string): Promise<void> {
  await delay()
  const found = accounts().find((a) => a.email === norm(email))
  if (!found || found.hash !== (await hash(email, password))) throw new Error('Wrong email or password.')
  setItem<Session>(SESSION, { name: found.name, email: found.email, country: found.country })
}

/** Demo sign-in with a social provider: creates a local profile for it. */
export async function socialLogIn(provider: string): Promise<void> {
  await delay(400)
  setItem<Session>(SESSION, { name: `${provider} listener`, email: `${provider.toLowerCase()}@demo.local` })
}

export function logOut() {
  setItem<Session | null>(SESSION, null)
}

/** Always answers the same way so nobody can tell which emails have an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  void email
  await delay()
}

export async function resetPassword(email: string, password: string): Promise<void> {
  await delay()
  const list = accounts()
  if (!list.some((a) => a.email === norm(email))) throw new Error('This reset link is no longer valid. Ask for a new one.')
  const newHash = await hash(email, password)
  setItem(ACCOUNTS, list.map((a) => (a.email === norm(email) ? { ...a, hash: newHash } : a)))
}
