import { faChevronDown } from '@fortawesome/free-solid-svg-icons'
import { useId, useState } from 'react'
import Card from '../ui/Card'
import Icon from '../ui/Icon'

interface Item {
  question: string
  answer: string
}

/** Accessible accordion: each question is a button with aria-expanded; only one answer is open at a time. */
export default function FaqAccordion({ items }: { items: readonly Item[] }) {
  const base = useId()
  const [open, setOpen] = useState<number | null>(null)

  return (
    <Card aria-labelledby={`${base}-title`}>
      <h2 id={`${base}-title`} className="text-xl font-bold">Questions</h2>
      <div className="mt-3 divide-y divide-line-soft border-t border-line-soft">
        {items.map((item, i) => {
          const isOpen = open === i
          const buttonId = `${base}-q${i}`
          const panelId = `${base}-a${i}`
          return (
            <div key={item.question}>
              <h3>
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-3 rounded py-3.5 text-left text-sm font-bold transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
                >
                  {item.question}
                  <Icon icon={faChevronDown} size={12} className={`shrink-0 text-muted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              </h3>
              {/* grid-rows animates the height; inert keeps closed answers out of the tab order */}
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                inert={!isOpen}
                className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              >
                <div className="overflow-hidden">
                  <p className="pb-4 text-sm leading-relaxed text-muted">{item.answer}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
