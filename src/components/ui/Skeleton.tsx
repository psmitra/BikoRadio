/** Grey pulsing placeholder shown while data loads. Size it with className, e.g. "h-4 w-32". */
export default function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-line-soft ${className}`} />
}
