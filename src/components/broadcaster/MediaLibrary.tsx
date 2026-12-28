import { faCircleCheck, faFileAudio, faPlay, faTrash, faUpload, faXmark } from '@fortawesome/free-solid-svg-icons'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { deleteMedia, formatBytes, getMediaLibrary, uploadMedia, type MediaFile, type MediaLibrary as Library } from '../../services/media'
import { formatDuration } from '../../utils/format'
import Button from '../ui/Button'
import Icon from '../ui/Icon'
import ProgressBar from '../ui/ProgressBar'
import { useToast } from '../ui/useToast'

const MediaPreview = lazy(() => import('./MediaPreview'))

interface Props {
  /** the file chosen now (its id) */
  selected?: string
  /** a file was chosen (null: the chosen one was deleted) */
  onSelect: (file: MediaFile | null) => void
  /** the word on the button that chooses a file */
  chooseLabel?: string
  /** a file that is on air now: it cannot be chosen again or deleted */
  onAir?: string
}

/**
 * Your recorded files: upload one, listen to it, choose it for the broadcast, delete it. They are kept on Biko Radio
 * and only you can see them.
 */
export default function MediaLibrary({ selected, onSelect, chooseLabel = 'Choose', onAir }: Props) {
  const toast = useToast()
  const [library, setLibrary] = useState<Library | null>(null)
  const [failed, setFailed] = useState(false)
  const [upload, setUpload] = useState<{ name: string; fraction: number; stop: AbortController } | null>(null)
  const [previewing, setPreviewing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const alive = useRef(true)

  const load = useCallback(async () => {
    try {
      const l = await getMediaLibrary()
      if (alive.current) setLibrary(l)
    } catch {
      if (alive.current) setFailed(true)
    }
  }, [])
  useEffect(() => {
    alive.current = true
    void load()
    return () => {
      alive.current = false
    }
  }, [load])

  const add = async (file: File) => {
    if (!library) return
    if (file.size > library.maxBytes) return toast.error({ title: 'The file is too large', message: `The largest file is ${formatBytes(library.maxBytes)}. This one is ${formatBytes(file.size)}.` })
    if (!/^(audio|video)\//.test(file.type) && !/\.(mp3|m4a|aac|wav|ogg|oga|flac|mp4|mov|mkv|webm)$/i.test(file.name)) return toast.error({ title: 'Not a sound file', message: 'Choose an MP3, M4A, WAV, OGG or FLAC file (or a video: its sound is broadcast).' })
    const stop = new AbortController()
    setUpload({ name: file.name, fraction: 0, stop })
    try {
      const done = await uploadMedia(file, { signal: stop.signal, onProgress: (fraction) => alive.current && setUpload((u) => (u ? { ...u, fraction } : u)) })
      toast.success({ title: 'File uploaded', message: `“${done.title}” is in your files.` })
      onSelect(done)
    } catch (e) {
      if (!stop.signal.aborted) toast.error({ title: 'Could not upload the file', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      if (alive.current) setUpload(null)
      void load()
    }
  }

  const remove = async (file: MediaFile) => {
    setRemoving(file.id)
    try {
      await deleteMedia(file.id)
      if (selected === file.id) onSelect(null)
      if (previewing === file.id) setPreviewing(null)
      await load()
    } catch (e) {
      toast.error({ title: 'Could not delete the file', message: e instanceof Error ? e.message : 'Please try again.' })
    } finally {
      if (alive.current) setRemoving(null)
    }
  }

  if (failed) return <p className="text-sm text-live">Your files could not be loaded. Check your connection and open this again.</p>
  if (!library) return <p className="text-sm text-muted">Loading your files…</p>
  const files = library.data
  const full = files.length >= library.maxFiles

  return (
    <div className="space-y-3" data-media-library>
      {upload ? (
        <div className="rounded-md border border-line bg-surface px-3 py-2.5" role="status">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-bold">Uploading “{upload.name}”</span>
            <span className="shrink-0 tabular-nums text-muted">{Math.round(upload.fraction * 100)}%</span>
          </div>
          <ProgressBar value={upload.fraction * 100} label={`Uploading ${upload.name}`} />
          <button type="button" onClick={() => upload.stop.abort()} className="mt-2 inline-flex items-center gap-1.5 rounded text-sm font-bold text-live hover:underline"><Icon icon={faXmark} size={12} />Cancel upload</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label className={`inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-bold hover:bg-surface focus-within:outline-2 focus-within:outline-brand ${full ? 'pointer-events-none opacity-60' : ''}`}>
            <Icon icon={faUpload} size={13} />
            Upload a file
            <input type="file" accept="audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.mp4,.mov,.mkv,.webm" disabled={full} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void add(f); e.target.value = '' }} />
          </label>
          <span className="text-xs text-muted">{full ? `You have ${library.maxFiles} files. Delete one to upload another.` : `Sound or video, up to ${formatBytes(library.maxBytes)}. Only you can see your files.`}</span>
        </div>
      )}

      {files.length === 0 ? (
        !upload && <p className="rounded-md border border-dashed border-line px-3 py-4 text-center text-sm text-muted">You have no files yet. Upload a recording to broadcast it.</p>
      ) : (
        <ul className="divide-y divide-line-soft rounded-md border border-line">
          {files.map((f) => {
            const chosen = selected === f.id
            const air = onAir === f.id
            return (
              <li key={f.id} className={`px-3 py-2.5 ${chosen ? 'bg-brand-tint' : ''}`} data-media-file={f.title}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Icon icon={faFileAudio} size={18} className="shrink-0 text-brand" />
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate text-sm font-bold">{f.title}</p>
                    <p className="text-xs text-muted">
                      {f.ready ? [f.seconds > 0 ? formatDuration(f.seconds) : null, formatBytes(f.bytes)].filter(Boolean).join(' · ') : 'This upload was not finished'}
                      {air && <strong className="ml-2 text-live">On air</strong>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {f.ready && (
                      <Button size="sm" variant="outline" aria-expanded={previewing === f.id} onClick={() => setPreviewing(previewing === f.id ? null : f.id)} icon={<Icon icon={previewing === f.id ? faXmark : faPlay} size={11} />}>
                        {previewing === f.id ? 'Close' : 'Preview'}
                      </Button>
                    )}
                    {f.ready && !air && (
                      <Button size="sm" variant={chosen ? 'primary' : 'outline'} aria-pressed={chosen} onClick={() => onSelect(f)} icon={chosen ? <Icon icon={faCircleCheck} size={12} /> : undefined}>
                        {chosen ? 'Chosen' : chooseLabel}
                      </Button>
                    )}
                    <Button variant="iconDanger" className="size-8!" disabled={removing === f.id || air} aria-label={`Delete ${f.title}`} title={air ? 'On air now: stop it first' : 'Delete'} onClick={() => void remove(f)} icon={<Icon icon={faTrash} size={12} />} />
                  </div>
                </div>
                {previewing === f.id && (
                  <div className="mt-2.5">
                    <Suspense fallback={<p className="text-sm text-muted">Loading the player…</p>}>
                      <MediaPreview file={f} />
                    </Suspense>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
