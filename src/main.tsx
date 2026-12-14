import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices (OFL) : gothique pour les grands titres, condensée pour l'interface,
// Inter pour lire, mono pour les chiffres. Latin seulement.
import '@fontsource/grenze-gotisch/latin-600.css'
import '@fontsource/grenze-gotisch/latin-800.css'
import '@fontsource/oswald/latin-500.css'
import '@fontsource/oswald/latin-600.css'
import '@fontsource/oswald/latin-700.css'
import '@fontsource-variable/inter/index.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/screens.css'
import './styles/fx.css'
import './styles/game.css'
import './styles/gothic.css'
import App from './App'
import { AppErrorBoundary } from './ui/ErrorBoundary'

// Outils de développement : __arete.seed() charge des données de démonstration.
if (import.meta.env.DEV) {
  void Promise.all([import('./dev/seed'), import('./store/useStore'), import('./store/ui')]).then(([seed, store, ui]) => {
    Object.assign(window, {
      __arete: {
        seed: (weeks?: number) => store.useStore.getState().importData(seed.seedData(weeks)),
        store: store.useStore,
        ui: ui.useUI,
      },
    })
  })
}

const root = createRoot(document.getElementById('root')!)
if (import.meta.env.DEV && location.search.includes('lab')) {
  void import('./dev/AvatarLab').then(({ AvatarLab }) => root.render(<AvatarLab />))
} else {
  root.render(
    <StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </StrictMode>,
  )
}
