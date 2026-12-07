// Browser test build: Firebase replaced by in-memory mocks. Not used in production.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const m = (f) => fileURLToPath(new URL(`./test/browser/${f}`, import.meta.url))
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { 'firebase/firestore': m('fsmock.js'), 'firebase/auth': m('authmock.js'), 'firebase/app': m('appmock.js'), 'firebase/storage': m('storagemock.js') } },
  define: { 'import.meta.env.VITE_FIREBASE_API_KEY': '"x"', 'import.meta.env.VITE_FIREBASE_PROJECT_ID': '"x"' },
  build: { outDir: 'dist-mock', emptyOutDir: true },
  preview: { port: 4173 },
})
