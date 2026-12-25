import { useCallback, useEffect, useRef, useState } from 'react'

interface Page<T> {
  items: T[]
  total: number
  hasMore: boolean
}

/**
 * A list that comes from the backend a page at a time: the first page at once, the next when asked ("Show more").
 * `key` says what is listed (search text, filter…): when it changes the list starts again at page 1, and what was
 * on screen stays there until the new first page has arrived.
 */
export function usePagedList<T extends { id: string }>(load: (page: number) => Promise<Page<T>>, key: string) {
  const [state, setState] = useState<{ key: string; items: T[]; total: number; hasMore: boolean; pages: number } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [want, setWant] = useState({ key, page: 1 })
  const [attempt, setAttempt] = useState(0)
  const page = want.key === key ? want.page : 1
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let stale = false
    loadRef
      .current(page)
      .then((res) => {
        if (stale) return
        setFailed(null)
        setState((prev) => {
          const before = prev && prev.key === key && page > 1 ? prev.items : []
          const have = new Set(before.map((x) => x.id))
          return { key, items: [...before, ...res.items.filter((x) => !have.has(x.id))], total: res.total, hasMore: res.hasMore, pages: page }
        })
      })
      .catch(() => {
        if (!stale) setFailed(`${key}|${page}`)
      })
    return () => {
      stale = true
    }
  }, [key, page, attempt])

  const current = state && state.key === key ? state : null
  const isFailed = failed === `${key}|${page}`
  return {
    /** null until a first page has arrived */
    items: state?.items ?? null,
    total: state?.total ?? 0,
    hasMore: current?.hasMore ?? false,
    /** the first page of this `key` is on its way (older items may still be shown) */
    loading: current === null && !isFailed,
    loadingMore: current !== null && page > current.pages && !isFailed,
    /** nothing could be loaded at all */
    failed: isFailed && state === null,
    /** the next page could not be loaded */
    failedMore: isFailed && state !== null,
    loadMore: useCallback(() => setWant((w) => ({ key, page: (w.key === key ? w.page : 1) + 1 })), [key]),
    reload: useCallback(() => {
      setFailed(null)
      setAttempt((a) => a + 1)
    }, []),
  }
}
