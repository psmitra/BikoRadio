import type { HTMLAttributes } from 'react'

export default function Card({ className = '', ...rest }: HTMLAttributes<HTMLElement>) {
  return <section {...rest} className={`rounded-lg border border-line-soft bg-card p-5 shadow-sm max-lg:bg-white ${className}`} />
}
