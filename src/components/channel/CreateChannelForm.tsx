import { faCirclePlus, faFloppyDisk } from '@fortawesome/free-solid-svg-icons'
import { WavesIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import { useState, type FormEvent } from 'react'
import { useRadioOptions } from '../../hooks/useRadioOptions'
import { createChannel, updateChannel } from '../../services/api'
import { BackendProblem } from '../../services/channels'
import { useChannels } from '../../services/store'
import type { Channel, ChannelInput } from '../../types'
import Button from '../ui/Button'
import Card from '../ui/Card'
import { useToast } from '../ui/useToast'

const empty: ChannelInput = { name: '', description: '', category: '', language: '' }
const field = 'w-full rounded-md border border-line bg-white px-3 py-2 fit:py-1.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20'

interface Props {
  /** Render without the card and heading (used inside a modal). */
  embedded?: boolean
  /** Edit this channel instead of creating a new one. */
  editing?: Channel
  /** Called after a channel was created or saved. */
  onDone?: () => void
}

export default function CreateChannelForm({ embedded = false, editing, onDone }: Props) {
  const [channels] = useChannels()
  const [form, setForm] = useState<ChannelInput>(
    editing ? { name: editing.name, description: editing.description, category: editing.category, language: editing.language } : empty,
  )
  const [errors, setErrors] = useState<Partial<Record<keyof ChannelInput, string>>>({})
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  // The lists are managed in the main platform's admin. A channel being edited keeps its own values on offer,
  // even when the admin has since taken them off the list.
  const options = useRadioOptions()
  const choices = (all: string[] | undefined, mine: string | undefined) => (mine && all && !all.includes(mine) ? [mine, ...all] : (all ?? (mine ? [mine] : [])))
  const categories = choices(options.data?.categories, editing?.category)
  const languages = choices(options.data?.languages, editing?.language)
  const placeholder = (what: string) => (options.status === 'loading' ? 'Loading…' : options.status === 'error' && !options.data ? 'Could not load the list' : `Select a ${what}`)

  const set = (k: keyof ChannelInput) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    const name = form.name.trim().toLowerCase()
    if (form.name.trim().length < 3) errs.name = 'Channel name must be at least 3 characters.'
    else if (channels.some((c) => c.id !== editing?.id && c.name.toLowerCase() === name)) errs.name = 'You already have a channel with this name.'
    if (!form.category) errs.category = 'Select a category.'
    if (!form.language) errs.language = 'Select a language.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      if (editing) {
        const channel = await updateChannel(editing.id, form)
        toast.success({ title: 'Channel updated', message: `“${channel.name}” has been saved.` })
      } else {
        const channel = await createChannel(form)
        setForm(empty)
        toast.success({
          title: 'Channel created',
          message: `“${channel.name}” is ready. You can go live anytime.`,
          ...(embedded ? {} : { to: '/channels', linkLabel: 'View in My channels' }),
        })
      }
      onDone?.()
    } catch (e) {
      // the backend says which field it refused (a name you already use, a category taken off the list, ...)
      const fields = e instanceof BackendProblem ? e.fields : {}
      const shown = { name: fields.name, description: fields.description, category: fields.category, language: fields.language }
      if (Object.values(shown).some(Boolean)) setErrors(shown)
      else {
        toast.error({
          title: editing ? 'Could not save channel' : 'Could not create channel',
          message: e instanceof BackendProblem ? e.message : 'Something went wrong. Please try again.',
        })
      }
    } finally {
      setBusy(false)
    }
  }

  const err = (k: keyof ChannelInput) =>
    errors[k] ? (
      <p id={`ch-${k}-error`} role="alert" className="mt-1 text-xs text-live">
        {errors[k]}
      </p>
    ) : null

  const Wrapper = embedded ? 'div' : Card
  // In the page card the form fills the card, so the description box absorbs spare height.
  const fill = !embedded

  return (
    <Wrapper className={fill ? 'flex flex-col' : undefined}>
      {!embedded && (
        <div className="flex items-center gap-2">
          <WavesIcon className="text-brand" size={34} strokeWidth={2.4} />
          <h2 className="text-lg font-bold">Create your radio channel</h2>
        </div>
      )}
      <p className="mb-4 mt-1 text-sm text-muted fit:mb-3">
        {editing ? 'Update the details listeners see on your channel.' : 'Start your own channel. Share your voice with the Biko Radio community.'}
      </p>
      <form onSubmit={submit} className={fill ? 'flex flex-1 flex-col gap-3 fit:gap-2' : 'space-y-3'} noValidate>
        <div className={fill ? 'md:grid md:grid-cols-[6.5rem_1fr] md:items-center md:gap-x-2' : undefined}>
          <label htmlFor="ch-name" className="mb-1 block text-sm font-bold md:mb-0">Channel name</label>
          <input id="ch-name" className={field} placeholder="e.g. The People's Hour" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'ch-name-error' : undefined} />
          {err('name')}
        </div>
        <div className={fill ? 'flex flex-1 flex-col md:grid md:grid-cols-[6.5rem_1fr] md:gap-x-2' : undefined}>
          <label htmlFor="ch-desc" className="mb-1 block text-sm font-bold md:mb-0">Description</label>
          <textarea id="ch-desc" rows={3} className={`${field} ${fill ? 'min-h-20 flex-1 resize-none fit:min-h-10' : ''}`} placeholder="Tell listeners what your channel is about..." value={form.description} onChange={set('description')} />
        </div>
        <div className={fill ? 'grid gap-3' : 'grid gap-3 sm:grid-cols-2'}>
          <div className={fill ? 'md:grid md:grid-cols-[6.5rem_1fr] md:items-center md:gap-x-2' : undefined}>
            <label htmlFor="ch-cat" className="mb-1 block text-sm font-bold md:mb-0">Category</label>
            <select id="ch-cat" className={field} value={form.category} onChange={set('category')} aria-invalid={!!errors.category} aria-describedby={errors.category ? 'ch-category-error' : undefined}>
              <option value="">{placeholder('category')}</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            {err('category')}
          </div>
          <div className={fill ? 'md:grid md:grid-cols-[6.5rem_1fr] md:items-center md:gap-x-2' : undefined}>
            <label htmlFor="ch-lang" className="mb-1 block text-sm font-bold md:mb-0">Language</label>
            <select id="ch-lang" className={field} value={form.language} onChange={set('language')} aria-invalid={!!errors.language} aria-describedby={errors.language ? 'ch-language-error' : undefined}>
              <option value="">{placeholder('language')}</option>
              {languages.map((c) => <option key={c}>{c}</option>)}
            </select>
            {err('language')}
          </div>
        </div>
        {options.status === 'error' && !options.data && (
          <p role="alert" className="text-xs text-live">
            The categories and languages could not be loaded.{' '}
            <button type="button" onClick={options.reload} className="font-bold underline">Try again</button>
          </p>
        )}
        <Button type="submit" variant="gold" className="mt-2 w-full py-3" disabled={busy} icon={<Icon icon={editing ? faFloppyDisk : faCirclePlus} size={18} />}>
          {busy ? (editing ? 'Saving…' : 'Creating…') : editing ? 'Save changes' : 'Create channel'}
        </Button>
      </form>
    </Wrapper>
  )
}
