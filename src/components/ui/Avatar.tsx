import { useState } from 'react'

/** A member's photo, or the first letter of their name when they have none (or it does not load). */
export default function Avatar({ name, image, className = '' }: { name: string; image?: string | null; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null)
  if (image && image !== broken) return <img src={image} alt="" onError={() => setBroken(image)} className={`shrink-0 rounded-full object-cover ${className}`} />
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-brand font-extrabold text-white ${className}`}>{name.charAt(0).toUpperCase()}</span>
}
