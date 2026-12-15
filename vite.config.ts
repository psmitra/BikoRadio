import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The demo audio lives on other websites. Browsers only let a page analyse sound from its own site, so the dev
// server relays it under /demo-audio/. That is what lets the waves follow the real audio. The NestJS backend
// will serve the audio itself and these two proxies can go.
const demoAudio = {
  '/demo-audio/live': { target: 'https://npr-ice.streamguys1.com', changeOrigin: true, rewrite: () => '/live.mp3' },
  '/demo-audio/replay': { target: 'https://www.soundhelix.com', changeOrigin: true, rewrite: () => '/examples/mp3/SoundHelix-Song-1.mp3' },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: demoAudio },
  preview: { proxy: demoAudio },
})
