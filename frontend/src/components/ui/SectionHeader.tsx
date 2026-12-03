import type { ReactNode } from 'react'

const tags = { 1: 'h1', 2: 'h2', 3: 'h3' } as const
const sizes = { 1: 'text-[26px] font-extrabold', 2: 'text-xl font-bold', 3: 'text-base font-bold' }

interface Props {
  title: string
  subtitle?: string
  /** Heading level: 1 for the page title, 2 for sections. */
  level?: 1 | 2 | 3
  /** Shown next to the title (e.g. a "4 ON AIR" badge). */
  badge?: ReactNode
  /** Right-aligned content: a button, link, search box… */
  action?: ReactNode
  className?: string
}

/** Page or section heading with optional subtitle, badge and right-hand action. */
export default function SectionHeader({ title, subtitle, level = 2, badge, action, className = '' }: Props) {
  const Heading = tags[level]
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-4 gap-y-3 ${className}`}>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <Heading className={`${sizes[level]} leading-tight`}>{title}</Heading>
          {badge}
        </div>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex w-full min-w-0 flex-wrap items-center gap-3 sm:w-auto">{action}</div>}
    </div>
  )
}
