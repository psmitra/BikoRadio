/** Brand logos (full wordmark + icon images from /public/images). */

export function BikoLogo({ className = 'h-14' }: { className?: string }) {
  return <img src="/images/biko-radio.png" alt="Biko Radio" className={`${className} w-auto select-none`} draggable={false} />
}

export function LumumbaLogo({ className = 'h-12' }: { className?: string }) {
  return <img src="/images/lumumba.png" alt="Lumumba" className={`${className} w-auto select-none`} draggable={false} />
}

export function SankaraLogo({ className = 'h-12' }: { className?: string }) {
  return <img src="/images/sankara-television.png" alt="Sankara Television" className={`${className} w-auto select-none`} draggable={false} />
}
