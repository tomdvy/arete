import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Chemin de publication : « / » par défaut (Vercel, Netlify), « /arete/ » sur
 * GitHub Pages (variable BASE_PATH fixée par .github/workflows/pages.yml).
 */
const base = process.env.BASE_PATH ?? '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    // Application installable et utilisable hors ligne (service worker Workbox).
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Arétè — le temple de l’effort',
        short_name: 'Arétè',
        description: 'Séances, prise de masse, équilibre et régularité, dans un temple grec.',
        lang: 'fr',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0b0a09',
        background_color: '#0b0a09',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Commencer la séance', short_name: 'Séance', url: './?action=workout', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Noter mon poids', short_name: 'Poids', url: './?action=weigh', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // Tout ce qui sert à l'application est mis en cache dès l'installation :
        // interface, scène 3D, workers, polices, liste des modèles 3D
        // (models.json, mise à jour à chaque déploiement).
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}', 'models/models.json'],
        globIgnores: [
          // Alphabets inutiles (cyrillique, vietnamien, grec polytonique) : jamais affichés.
          '**/*-cyrillic*', '**/*-vietnamese*', '**/*-greek-ext*',
          // Décodeurs Draco/KTX2 : utiles seulement avec des modèles .glb (cache à la demande).
          'draco/**', 'basis/**',
          // Grandes icônes : seulement pour l'écran d'accueil (lues à l'installation).
          'icons/icon-512.png', 'icons/icon-maskable-512.png',
        ],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        // Gestion du toucher sur une notification (public/sw-extra.js).
        importScripts: ['sw-extra.js'],
        runtimeCaching: [
          {
            // Modèles 3D facultatifs (public/models) : mis en cache au premier chargement.
            urlPattern: ({ url }) => url.pathname.includes('/models/') && url.pathname.endsWith('.glb'),
            handler: 'CacheFirst',
            options: { cacheName: 'arete-models', expiration: { maxEntries: 12 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/draco/') || url.pathname.includes('/basis/'),
            handler: 'CacheFirst',
            options: { cacheName: 'arete-decoders', expiration: { maxEntries: 8 } },
          },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  build: {
    // La scène 3D (three.js + React Three Fiber + post-traitement) forme un
    // bloc d'environ 400 ko compressés, chargé APRÈS l'interface (React.lazy)
    // puis mis en cache hors ligne : on relève simplement le seuil d'alerte.
    chunkSizeWarningLimit: 1500,
  },
})
