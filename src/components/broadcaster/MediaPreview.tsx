import '@vidstack/react/player/styles/default/theme.css'
import '@vidstack/react/player/styles/default/layouts/audio.css'
import { MediaPlayer, MediaProvider } from '@vidstack/react'
import { DefaultAudioLayout, defaultLayoutIcons } from '@vidstack/react/player/layouts/default'
import { useState } from 'react'
import type { MediaFile } from '../../services/media'

/**
 * Plays one of your files here, in this browser only, so you can check it before it goes on air: play, drag, speed.
 * (Loaded only when a preview is opened: the player is a library of its own.)
 */
export default function MediaPreview({ file }: { file: MediaFile }) {
  const [failed, setFailed] = useState(false)
  if (!file.file) return null
  if (failed) return <p className="rounded-md bg-surface px-3 py-2 text-sm text-muted">This browser cannot play this kind of file, so it cannot be previewed here. It can still be broadcast.</p>
  return (
    <MediaPlayer title={file.title} src={{ src: file.file, type: (file.mime.startsWith('video/') ? 'video/mp4' : file.mime || 'audio/mpeg') as 'audio/mpeg' }} viewType="audio" streamType="on-demand" onError={() => setFailed(true)} className="biko-preview">
      <MediaProvider />
      <DefaultAudioLayout icons={defaultLayoutIcons} />
    </MediaPlayer>
  )
}
