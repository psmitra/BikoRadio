// Recordings of your own live broadcasts. The details live in the store (so they show up in lists straight away)
// and the audio itself is kept in IndexedDB, because it is too big for localStorage.
// NestJS later: the server records the stream and these become POST/GET /channels/:id/recordings.
import { getItem, setItem, useStored } from './store'

export interface Recording {
  id: string
  /** the show title you entered when going live (or the channel name) */
  title: string
  channelId: string
  channelName: string
  category: string
  /** ISO time the broadcast ended */
  date: string
  /** seconds on air */
  duration: number
  /** false when the browser could not record (the recording then plays a demo clip) */
  hasAudio: boolean
  thumbnail?: string
  description?: string
}

const KEY = 'biko-radio:recordings'
const NONE: Recording[] = []

export const useRecordings = () => useStored<Recording[]>(KEY, NONE)
export const getRecordings = () => getItem<Recording[]>(KEY, NONE)
export const addRecording = (r: Recording) => setItem(KEY, [r, ...getRecordings()])

export function removeRecording(id: string) {
  setItem(KEY, getRecordings().filter((r) => r.id !== id))
  void idb((s) => s.delete(id)).catch(() => undefined)
}

// ---- audio files ---------------------------------------------------------------

const DB = 'biko-radio'
const STORE = 'recordings'

function idb<T>(run: (store: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode = 'readwrite'): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const req = run(open.result.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    }
  })
}

export const saveAudio = (id: string, blob: Blob) => idb((s) => s.put(blob, id)).then(() => undefined)

/** A playable address for a saved recording, or undefined when no audio was saved. */
export async function recordingUrl(id: string): Promise<string | undefined> {
  try {
    const blob = await idb<Blob | undefined>((s) => s.get(id), 'readonly')
    return blob ? URL.createObjectURL(blob) : undefined
  } catch {
    return undefined
  }
}
