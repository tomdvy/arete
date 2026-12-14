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
        name: 'Arétè — muscu classée',
        short_name: 'Arétè',
        description: 'Ta muscu en mode classé : séances, prise de masse, handstand et régularité. Monte de rang, défends ton elo.',
        lang: 'fr',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#070707',
        background_color: '#070707',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Lancer un match', short_name: 'Lancer', url: './?action=workout', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Noter mon poids', short_name: 'Poids', url: './?action=weigh', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // Toute l'application est mise en cache dès l'installation : elle
        // fonctionne ensuite entièrement hors ligne.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        globIgnores: [
          // Alphabets inutiles (cyrillique, vietnamien, grec polytonique) : jamais affichés.
          '**/*-cyrillic*', '**/*-vietnamese*', '**/*-greek-ext*', '**/*-thai*',
          // Grandes icônes : seulement pour l'installation (lues à ce moment-là).
          'icons/icon-512.png', 'icons/icon-maskable-512.png',
        ],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        // Gestion du clic sur une notification (public/sw-extra.js).
        importScripts: ['sw-extra.js'],
      },
    }),
  ],
})
