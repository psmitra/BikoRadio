import type { ButtonHTMLAttributes, ReactNode } from 'react'

/**
 * primary  blue gradient          gold   yellow call-to-action
 * outline  white with border      danger white with red text/border
 * red      solid red              icon / iconDanger  square icon-only buttons (give them an aria-label)
 */
export type ButtonVariant = 'primary' | 'gold' | 'danger' | 'outline' | 'red' | 'icon' | 'iconDanger'

const styles: Record<ButtonVariant, string> = {
  primary: 'btn-blue',
  gold: 'bg-gold text-ink hover:bg-gold-dark border-gold',
  outline: 'bg-white text-ink hover:bg-surface border-line',
  danger: 'bg-white text-live hover:bg-live-soft border-live/60',
  red: 'bg-live text-white border-live hover:bg-live-dark hover:border-live-dark',
  icon: 'size-10 p-0 bg-white text-ink hover:bg-surface border-line',
  iconDanger: 'size-10 p-0 bg-white text-live hover:bg-live-soft border-live/60',
}

const isIconOnly = (v: ButtonVariant) => v === 'icon' || v === 'iconDanger'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** sm is the compact button used inside cards and list rows. */
  size?: 'md' | 'sm'
  /** Icon shown before the label (or the only content for the icon variants). */
  icon?: ReactNode
}

export default function Button({ variant = 'primary', size = 'md', icon, className = '', type = 'button', children, ...rest }: Props) {
  const sizing = isIconOnly(variant) ? 'text-[15px]' : size === 'sm' ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2.5 text-[15px]'
  return (
    <button
      type={type}
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-md border font-bold transition disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${sizing} ${styles[variant]} ${className}`}
    >
      {icon}
      {children}
    </button>
  )
}
