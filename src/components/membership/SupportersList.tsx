import { faHeart } from '@fortawesome/free-solid-svg-icons'
import { useEffect, useState } from 'react'
import { getSupporters, type Supporter } from '../../services/memberships'
import Icon from '../ui/Icon'
import TierBadge from './TierBadge'

/**
 * A channel's supporters: its members who let themselves be named, the highest tier first. Shown to everyone.
 * Nothing is shown while there are none (or when the list cannot be loaded): it is a thank-you, not a feature to explain.
 */
export default function SupportersList({ channelId }: { channelId: string }) {
  const [rows, setRows] = useState<Supporter[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    getSupporters(channelId, 1).then(
      (res) => live && (setRows(res.data), setTotal(res.total), setMore(res.hasMore), setPage(1)),
      () => undefined,
    )
    return () => void (live = false)
  }, [channelId])

  const next = async () => {
    setBusy(true)
    try {
      const res = await getSupporters(channelId, page + 1)
      setRows((r) => [...r, ...res.data])
      setMore(res.hasMore)
      setPage(res.page)
    } catch {
      /* the button stays: try again */
    } finally {
      setBusy(false)
    }
  }

  if (rows.length === 0) return null
  return (
    <div aria-label="Supporters" role="group" className="rounded-lg border border-line bg-white p-5">
      <h3 className="flex items-center gap-2 text-base font-extrabold">
        <Icon icon={faHeart} size={14} className="text-live" /> Supporters <span className="text-sm font-normal text-muted">{total}</span>
      </h3>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-3">
        {rows.map((s, i) => (
          <li key={`${s.name}-${s.since}-${i}`} className="flex min-w-0 items-center gap-2">
            {s.image ? (
              <img src={s.image} alt="" loading="lazy" className="size-8 shrink-0 rounded-full object-cover" />
            ) : (
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{s.name.charAt(0).toUpperCase() || '?'}</span>
            )}
            <span className="min-w-0 truncate text-sm font-bold">{s.name || 'A member'}</span>
            <TierBadge tier={s.tier} />
          </li>
        ))}
      </ul>
      {more && (
        <button type="button" disabled={busy} onClick={() => void next()} className="mt-3 text-sm font-bold text-brand hover:underline disabled:opacity-60">
          {busy ? 'Loading…' : 'Show more'}
        </button>
      )}
    </div>
  )
}
