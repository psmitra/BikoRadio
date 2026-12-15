import { useLayoutEffect, useRef, useState } from 'react'

/** A description that shows three lines, with "Show more" when it is longer (like YouTube). */
export default function ExpandableText({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (el && !open) setOverflows(el.scrollHeight > el.clientHeight + 1)
  }, [text, open])

  return (
    <div className={className}>
      <p ref={ref} className={`whitespace-pre-line break-words text-sm text-muted ${open ? '' : 'line-clamp-3'}`}>{text}</p>
      {(overflows || open) && (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-1 text-sm font-bold text-brand hover:underline">
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  )
}
