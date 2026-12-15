import { useCallback, useEffect, useRef, useState } from 'react'

export type LoadStatus = 'loading' | 'ready' | 'error'

/**
 * Loads data from an api.ts function and exposes loading / ready / error.
 * `refreshKey` reloads it in the background when it changes (old data stays visible meanwhile);
 * `reload()` retries after an error.
 */
export function useAsyncData<T>(load: () => Promise<T>, refreshKey: string | number = 0) {
  const [state, setState] = useState<{ data: T | null; status: LoadStatus }>({ data: null, status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let cancelled = false
    loadRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ data, status: 'ready' })
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ data: s.data, status: 'error' }))
      })
    return () => {
      cancelled = true
    }
  }, [refreshKey, attempt])

  const reload = useCallback(() => {
    setState((s) => ({ data: s.data, status: 'loading' }))
    setAttempt((a) => a + 1)
  }, [])

  return { ...state, reload }
}
