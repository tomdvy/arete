import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  build: {
    // La scène 3D (three.js + React Three Fiber + post-traitement) forme un
    // bloc d'environ 400 ko compressés, chargé APRÈS l'interface (React.lazy)
    // puis mis en cache hors ligne : on relève simplement le seuil d'alerte.
    chunkSizeWarningLimit: 1500,
  },
})
