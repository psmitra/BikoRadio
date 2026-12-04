import type { SVGProps } from 'react'

/** Hand-drawn icons matching the mobile concept (outline, rounded caps). All use currentColor. */
type P = SVGProps<SVGSVGElement> & { size?: number }

const base = (size: number, p: SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
  className: `shrink-0 ${p.className ?? ''}`,
})

/** ((•)) broadcast waves: Channels tab and "Create your radio channel". */
export const WavesIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    <path d="M8.6 8.6a4.8 4.8 0 0 0 0 6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8" />
    <path d="M5.8 5.8a8.8 8.8 0 0 0 0 12.4M18.2 5.8a8.8 8.8 0 0 1 0 12.4" />
  </svg>
)

/** Counter-clockwise arrow around a clock: Replays tab. */
export const ReplayIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
    <path d="M3.2 4.2v4.4h4.4" />
    <path d="M12 7.5V12l3 1.8" />
  </svg>
)

export const ProfileIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="12" cy="8" r="3.8" />
    <path d="M4.5 20.5c.6-4 3.6-6.2 7.5-6.2s6.9 2.2 7.5 6.2z" />
  </svg>
)

/** Solid house with a door cut-out: Home tab. */
export const HomeIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, { ...p, fill: 'currentColor', stroke: 'currentColor', strokeWidth: 1.2 })}>
    <path d="M12 3 2.8 11.4a.6.6 0 0 0 .4 1H5v7.6c0 .5.4.9.9.9H9.5v-5.5h5V20h3.6c.5 0 .9-.4.9-.9v-7.7h1.8a.6.6 0 0 0 .4-1z" />
  </svg>
)

export const SearchIcon = ({ size = 20, ...p }: P) => (
  <svg {...base(size, { strokeWidth: 2, ...p })}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m15.5 15.5 5 5" />
  </svg>
)

/** Speech bubble with tail at the bottom-left: Live chat. */
export const ChatBubbleIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, { strokeWidth: 2.4, ...p })}>
    <path d="M12 3.5c-4.7 0-8.5 3.2-8.5 7.2 0 2.2 1.1 4.1 2.9 5.4L5.5 20.5l4.2-2.3c.7.2 1.5.3 2.3.3 4.7 0 8.5-3.2 8.5-7.2S16.700 3.500 12 3.500z" />
  </svg>
)

/** Two overlapping solid bubbles, the front one with a white plus (desktop Live chat). */
export const ChatSolidIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, { ...p, fill: 'currentColor', stroke: 'none' })}>
    <path d="M2 9.200C2 8 3 7 4.200 7H5v8.500c0 1.200.9 2.200 2.100 2.300L9 18v2.500a.5.5 0 0 1-.8.400L4.400 18A2.300 2.300 0 0 1 2 15.800z" opacity="0.85" />
    <path d="M8.500 3h11A2.500 2.500 0 0 1 22 5.500v8A2.500 2.500 0 0 1 19.500 16H15l-3.700 3.200a.5.5 0 0 1-.8-.4V16h-2A2.500 2.500 0 0 1 6 13.500v-8A2.500 2.500 0 0 1 8.500 3z" />
    <path d="M14 6.200v6M11 9.200h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
  </svg>
)

/** Person outline with a plus: Follow. */
export const FollowIcon = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="9.5" cy="8" r="3.6" />
    <path d="M2.8 20c.5-3.700 3.200-5.700 6.700-5.700 1.400 0 2.600.3 3.600.9" />
    <path d="M18 14v6M15 17h6" />
  </svg>
)

/** Arrow leaving an open tray: Share. */
export const ShareIcon = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 15V3.500M7.500 8 12 3.500 16.500 8" />
    <path d="M5 12v7.500h14V12" />
  </svg>
)

/** Studio microphone with yoke, stem and base: "Test microphone". */
export const MicStandIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, { strokeWidth: 2, ...p })}>
    <rect x="9" y="2.200" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
    <path d="M5.500 11.200a6.500 6.500 0 0 0 13 0M12 17.800V21M8 21h8" />
  </svg>
)

/** Calendar with a dot grid: "Schedule show". */
export const CalendarGridIcon = ({ size = 24, ...p }: P) => (
  <svg {...base(size, { strokeWidth: 2, ...p })}>
    <rect x="3.500" y="4.500" width="17" height="16" rx="3" />
    <path d="M3.500 9.500h17M8 2.500v4M16 2.500v4" />
    <g fill="currentColor" stroke="none">
      <rect x="7" y="12.500" width="2.200" height="2.200" rx="0.5" />
      <rect x="11" y="12.500" width="2.200" height="2.200" rx="0.5" />
      <rect x="15" y="12.500" width="2.200" height="2.200" rx="0.5" />
      <rect x="7" y="16.200" width="2.200" height="2.200" rx="0.5" />
      <rect x="11" y="16.200" width="2.200" height="2.200" rx="0.5" />
    </g>
  </svg>
)
