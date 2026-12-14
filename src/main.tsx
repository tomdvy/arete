import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices (OFL) : titres HUD, interface, chiffres tabulaires. Latin seulement.
import '@fontsource/chakra-petch/latin-500.css'
import '@fontsource/chakra-petch/latin-600.css'
import '@fontsource/chakra-petch/latin-700.css'
import '@fontsource-variable/inter/index.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/screens.css'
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
)
