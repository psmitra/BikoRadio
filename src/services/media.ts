// Your recorded files: the sound (or video) files you upload to broadcast in place of your microphone.
// They are kept in Biko Radio's own storage and are yours alone. Real: GET/POST /api/radio/media,
// PUT /api/radio/media/:id/pieces/:n, POST /api/radio/media/:id/done, DELETE /api/radio/media/:id.
import { BackendProblem, backendJson, backendUrl, send } from './backend'

export interface MediaFile {
  id: string
  title: string
  kind: 'audio' | 'video'
  mime: string
  bytes: number
  /** how long it plays (0: not known) */
  seconds: number
  /** false: an upload that was not finished */
  ready: boolean
  at: string
  /** where this browser plays it from, to check it before it goes on air */
  file?: string
}

export interface MediaLibrary {
  data: MediaFile[]
  /** this server can put a file on air */
  enabled: boolean
  /** where a file on air is played from: Biko Radio's server, or (when it has no player) the host's own page */
  from?: 'server' | 'browser'
  maxBytes: number
  maxFiles: number
  pieceBytes: number
}

export const getMediaLibrary = () => backendJson<MediaLibrary>('/api/radio/media')

export async function deleteMedia(id: string): Promise<void> {
  await backendJson(`/api/radio/media/${encodeURIComponent(id)}`, send('DELETE'))
}

/** How long a file plays, as this browser reads it (0 when it cannot: the server measures it when it is played). */
export function measureSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const el = document.createElement('audio')
    const done = (s: number) => {
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(s) && s > 0 ? s : 0)
    }
    el.preload = 'metadata'
    el.onloadedmetadata = () => done(el.duration)
    el.onerror = () => done(0)
    setTimeout(() => done(0), 8000)
    el.src = url
  })
}

/** One piece of the file. Progress is told while it goes; a network or server hiccup is tried again. */
function sendPiece(id: string, n: number, piece: Blob, onBytes: (sent: number) => void, signal: AbortSignal): Promise<void> {
  const once = () =>
    new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('PUT', backendUrl(`/api/radio/media/${encodeURIComponent(id)}/pieces/${n}`))
      xhr.withCredentials = true
      xhr.upload.onprogress = (e) => onBytes(e.loaded)
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) return resolve()
        let message = 'The upload failed. Please try again.'
        try {
          message = (JSON.parse(xhr.responseText) as { message?: string }).message || message
        } catch {
          /* not JSON */
        }
        reject(new BackendProblem(message, {}, xhr.status))
      }
      xhr.onerror = () => reject(new BackendProblem('The connection was lost.', {}, 0))
      xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'))
      signal.addEventListener('abort', () => xhr.abort(), { once: true })
      const form = new FormData()
      form.append('file', piece, 'piece')
      xhr.send(form)
    })
  const attempt = async (tries: number): Promise<void> => {
    try {
      await once()
    } catch (e) {
      const status = e instanceof BackendProblem ? e.status : -1
      // what the server refuses for good is not tried again
      if (signal.aborted || status === -1 || (status >= 400 && status < 500) || tries >= 3) throw e
      onBytes(0)
      await new Promise((r) => setTimeout(r, 1000 * 2 ** tries))
      await attempt(tries + 1)
    }
  }
  return attempt(0)
}

/**
 * Upload a file to your library. It goes in pieces, so a large file is fine and `onProgress` (0 to 1) moves all the
 * way. Cancelling (`signal`) removes what was sent.
 */
export async function uploadMedia(file: File, opts: { title?: string; onProgress?: (fraction: number) => void; signal?: AbortSignal } = {}): Promise<MediaFile> {
  const signal = opts.signal ?? new AbortController().signal
  const title = (opts.title ?? file.name.replace(/\.[A-Za-z0-9]{1,5}$/, '')).trim() || 'Untitled'
  const seconds = await measureSeconds(file)
  const begun = await backendJson<{ media: MediaFile & { pieces: number }; pieceBytes: number }>('/api/radio/media', send('POST', { title, bytes: file.size, seconds }))
  const { id, pieces } = begun.media
  try {
    for (let n = 1; n <= pieces; n++) {
      const from = (n - 1) * begun.pieceBytes
      await sendPiece(id, n, file.slice(from, from + begun.pieceBytes), (sent) => opts.onProgress?.(Math.min(1, (from + sent) / file.size)), signal)
    }
    const done = await backendJson<MediaFile>(`/api/radio/media/${encodeURIComponent(id)}/done`, send('POST'))
    opts.onProgress?.(1)
    return done
  } catch (e) {
    // nothing half-sent is left behind (a file that was refused is already gone)
    await deleteMedia(id).catch(() => undefined)
    throw e
  }
}

/** "4.2 MB" */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
