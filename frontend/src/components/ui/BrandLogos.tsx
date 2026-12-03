import { faCirclePlay } from '@fortawesome/free-solid-svg-icons'
import { useId } from 'react'
import Icon from './Icon'

/** Logos shown in the header and sidebar (inline SVG so they stay crisp). */

/**
 * SVG gradient ids must be unique per instance. The sidebar is rendered twice (desktop + mobile drawer),
 * and a shared id made the hidden copy's gradient win, so the logo painted nothing.
 */
const useSvgId = (name: string) => `${name}-${useId().replace(/:/g, '')}`

/** Biko Radio mark: studio microphone in a yoke with signal waves on both sides. */
export function BikoMark({ size = 44 }: { size?: number }) {
  const gradient = useSvgId('biko-blue')
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2ab8ff" />
          <stop offset="1" stopColor="#0a63e6" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${gradient})`} strokeWidth="2.6" strokeLinecap="round">
        <path d="M11 15a11 11 0 0 0 0 12" />
        <path d="M5.5 11a18 18 0 0 0 0 20" />
        <path d="M37 15a11 11 0 0 1 0 12" />
        <path d="M42.5 11a18 18 0 0 1 0 20" />
        <path d="M15 22v1.5a9 9 0 0 0 18 0V22" />
        <path d="M24 33v8M16.5 43h15" />
      </g>
      <rect x="18" y="4" width="12" height="23" rx="6" fill={`url(#${gradient})`} />
      <g stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.75">
        <path d="M18.5 10h11M18.5 14h11M18.5 18h11M18.5 22h11" />
        <path d="M24 4.5v22" />
      </g>
    </svg>
  )
}

/** Lumumba: the blue circle-play icon used in the design. */
export function LumumbaLogo({ size = 20 }: { size?: number }) {
  return <Icon icon={faCirclePlay} size={size} className="text-brand" />
}

export function SankaraLogo({ size = 22 }: { size?: number }) {
  const gradient = useSvgId('africa')
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d5fe0" />
          <stop offset="0.55" stopColor="#1ea05a" />
          <stop offset="1" stopColor="#f5a623" />
        </linearGradient>
      </defs>
      <path
        d="M28 14 L42 8 L56 11 L70 12 L80 22 L93 38 L88 52 L79 56 L75 70 L67 85 L57 93 L49 88 L45 70 L36 60 L24 58 L12 50 L9 38 L17 30 L22 20 Z"
        fill={`url(#${gradient})`}
      />
    </svg>
  )
}
