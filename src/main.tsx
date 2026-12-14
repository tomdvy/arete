import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cinzel/500.css'
import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/cormorant-garamond/500-italic.css'
// Capitales grecques (ΑΡΕΤΗ…) : Cinzel ne contient pas l'alphabet grec.
import '@fontsource/eb-garamond/greek-500.css'
import '@fontsource/eb-garamond/greek-600.css'
import '@fontsource-variable/inter/index.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import App from './App'
import { AppErrorBoundary } from './ui/ErrorBoundary'

// Outils de développement : __arete.seed() charge des données de démonstration.
if (import.meta.env.DEV) {
  void Promise.all([import('./dev/seed'), import('./store/useStore'), import('./store/ui'), import('./scene/rig')]).then(([seed, store, ui, rig]) => {
    Object.assign(window, {
      __arete: {
        seed: (weeks?: number) => store.useStore.getState().importData(seed.seedData(weeks)),
        store: store.useStore,
        ui: ui.useUI,
        rig: rig.rig,
      },
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* « Mouvement réduit » du téléphone : animations de transformation coupées, fondus conservés. */}
    <MotionConfig reducedMotion="user">
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </MotionConfig>
  </StrictMode>,
)
