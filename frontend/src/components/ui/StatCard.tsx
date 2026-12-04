import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import type { ReactNode } from 'react'
import Card from './Card'
import Icon from './Icon'
import { toneText, type Tone } from './tone'

interface Props {
  /** a FontAwesome icon, or any ready-made icon element */
  icon: IconDefinition | ReactNode
  tone?: Tone
  value: ReactNode
  label: string
}

/** Number with a caption and a soft tinted icon box (My channels summary row). */
export default function StatCard({ icon, tone = 'blue', value, label }: Props) {
  return (
    <Card className="flex items-center gap-3.5">
      <span aria-hidden="true" className={`grid size-[46px] shrink-0 place-items-center rounded-lg bg-brand-tint ${toneText[tone]}`}>
        {icon && typeof icon === 'object' && 'iconName' in icon ? <Icon icon={icon as IconDefinition} size={20} /> : (icon as ReactNode)}
      </span>
      <div>
        <p className="text-2xl font-extrabold leading-7">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </Card>
  )
}
