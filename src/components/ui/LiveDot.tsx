/** The dot in LIVE badges: a solid dot with a ring that keeps expanding and fading. */
export default function LiveDot({ color = 'bg-white', size = 'size-1.5' }: { color?: string; size?: string }) {
  return (
    <span aria-hidden="true" className={`relative inline-flex shrink-0 ${size}`}>
      <span className={`absolute inset-0 rounded-full ${color} opacity-75 animate-[live-ping_1.4s_cubic-bezier(0,0,0.2,1)_infinite] motion-reduce:animate-none`} />
      <span className={`relative size-full rounded-full ${color} animate-[live-beat_1.4s_ease-in-out_infinite] motion-reduce:animate-none`} />
    </span>
  )
}
