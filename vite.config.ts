import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The sample recording lives on another website. Browsers only let a page analyse sound from its own site, so the
// dev server relays it under /demo-audio/. That is what lets the waves follow the real audio. It goes when replays
// move to the backend. (Live shows need no relay: their sound comes through Agora.)
const demoAudio = {
  '/demo-audio/replay': { target: 'https://www.soundhelix.com', changeOrigin: true, rewrite: () => '/examples/mp3/SoundHelix-Song-1.mp3' },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: demoAudio },
  preview: { proxy: demoAudio },
})
