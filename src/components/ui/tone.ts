/** Colour tones shared by GradientThumb, StatCard and ProgressBar (values come from design/*.html). */
export type Tone = 'navy' | 'blue' | 'green' | 'purple' | 'red' | 'gold'

/** 135deg gradients used on channel / show / replay thumbnails. Full class names so Tailwind can see them. */
export const thumbGradient: Record<Tone, string> = {
  navy: 'bg-linear-to-br from-navy to-brand',
  blue: 'bg-linear-to-br from-blue-deep to-sky',
  green: 'bg-linear-to-br from-green to-green-light',
  purple: 'bg-linear-to-br from-purple to-purple-light',
  red: 'bg-linear-to-br from-live to-orange',
  gold: 'bg-linear-to-br from-gold-deep to-gold',
}

/** Icon colour for a tone (used on the soft tinted icon boxes). */
export const toneText: Record<Tone, string> = {
  navy: 'text-navy',
  blue: 'text-brand',
  green: 'text-green',
  purple: 'text-purple',
  red: 'text-live',
  gold: 'text-gold-deep',
}
