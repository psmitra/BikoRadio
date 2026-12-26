import { useEffect, useState } from 'react'
import { backendJson } from './backend'

// The admin names the three membership tiers. Until the names are loaded (or when they cannot be), the usual ones.
let names = ['Bronze', 'Silver', 'Gold']
let asked: Promise<void> | null = null
const listeners = new Set<() => void>()
const load = () =>
  (asked ??= backendJson<{ tiers: Array<{ tier: number; name: string }> }>('/api/radio/membership/tiers')
    .then((res) => {
      names = [1, 2, 3].map((t, i) => res.tiers.find((x) => x.tier === t)?.name || names[i])
      listeners.forEach((l) => l())
    })
    .catch(() => {
      asked = null // asked again the next time a name is shown
    }))

/** The names of tiers 1, 2 and 3, in that order. Loaded once, when something first shows one (`wanted`). */
export function useTierNames(wanted = true): string[] {
  const [, redraw] = useState(0)
  useEffect(() => {
    if (!wanted) return
    const l = () => redraw((n) => n + 1)
    listeners.add(l)
    void load()
    return () => void listeners.delete(l)
  }, [wanted])
  return names
}
