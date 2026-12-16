// The sumduma logo of the visitor's country, shown in the sidebar (same behaviour as on Lumumba).
import { useEffect, useState } from 'react'

const API_URL = (import.meta.env.VITE_API_URL || 'https://api.lumumba.sumduma.com/api/v1').replace(/\/+$/, '')
const KEY = 'biko-radio:country' // only the country code is kept, never the coordinates

interface Country {
  name: string
  isoCode: string
  logoUrl?: string
}

/** The visitor's country code (e.g. "GH") from the browser location; null if not allowed or unknown. */
function detectCountry(): Promise<string | null> {
  const saved = localStorage.getItem(KEY)
  if (saved) return Promise.resolve(saved)
  if (!navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const q = `latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`
          const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${q}`)
          const code: string | null = (await r.json()).countryCode || null
          if (code) localStorage.setItem(KEY, code)
          resolve(code)
        } catch {
          resolve(null)
        }
      },
      () => resolve(null),
      { timeout: 8000, maximumAge: 86400000 },
    )
  })
}

/** The logo of the visitor's country, or the first country's when the location is unknown. Null until loaded. */
export function useCountryLogo() {
  const [logo, setLogo] = useState<{ name: string; src: string } | null>(null)
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const res = await fetch(`${API_URL}/countries`)
        const list = ((await res.json()).data as Country[]).filter((c) => c.logoUrl)
        if (!alive || !list.length) return
        setLogo({ name: list[0].name, src: list[0].logoUrl! }) // default first, so there is no gap while we look
        const code = await detectCountry()
        const hit = list.find((c) => c.isoCode === code)
        if (alive && hit) setLogo({ name: hit.name, src: hit.logoUrl! })
      } catch {
        /* no logo then; the other two logos still show */
      }
    })()
    return () => {
      alive = false
    }
  }, [])
  return logo
}
