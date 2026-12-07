import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

// Gives the service worker a new version on every build, so old cached files are cleared.
const stampServiceWorker = () => ({
  name: 'stamp-sw',
  apply: 'build',
  closeBundle() {
    const file = 'dist/sw.js'
    if (existsSync(file)) writeFileSync(file, readFileSync(file, 'utf8').replace('__BUILD__', Date.now().toString(36)))
  },
})

export default defineConfig({
  plugins: [react(), stampServiceWorker()],
  build: { chunkSizeWarningLimit: 600 },
})
