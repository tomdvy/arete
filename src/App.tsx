/**
 * Arétè — coquille de l'application.
 *
 * Couches (de bas en haut) :
 * 1. la scène 3D du temple (plein écran) ;
 * 2. un voile dégradé pour la lisibilité ;
 * 3. l'écran de l'onglet actif (panneaux en verre fumé) ;
 * 4. barre d'onglets, feuilles, séance en cours, célébrations, toasts.
 */
import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { startAmbience } from './lib/feedback'
import { startReminderLoop } from './lib/notifications'
import { requestPersistence } from './store/storage'
import { useStore } from './store/useStore'
import { useUI, type Tab } from './store/ui'
import { LivePill, TabBar, Toasts } from './ui/Chrome'
import { SilentBoundary } from './ui/ErrorBoundary'
import { ActiveWorkout } from './screens/ActiveWorkout'
import { Body, WeighSheet } from './screens/Body'
import { Celebration } from './screens/Celebration'
import { Handstand } from './screens/Handstand'
import { BadgeSheet, Pantheon, RanksSheet } from './screens/Pantheon'
import { ReviewSheet, SettingsSheet } from './screens/Settings'
import { Today } from './screens/Today'
import { WeekSheet } from './screens/Week'
import { ExerciseSheet, StartWorkoutSheet, Workouts } from './screens/Workouts'
import { Loader } from './screens/Loader'

const TempleScene = lazy(() => import('./scene/TempleScene'))
// La visite (et ScrollTrigger) n'est chargée que si on la lance.
const Intro = lazy(() => import('./screens/Intro').then((m) => ({ default: m.Intro })))

const SCREENS: Record<Tab, () => React.JSX.Element> = {
  today: Today,
  workouts: Workouts,
  body: Body,
  handstand: Handstand,
  pantheon: Pantheon,
}

export default function App() {
  const hydrated = useStore((s) => s.hydrated)
  const open = useStore((s) => s.open)
  const mode = useUI((s) => s.mode)
  const tab = useUI((s) => s.tab)
  const scroller = useRef<HTMLDivElement>(null)

  // Ouverture : phrase du jour, planning auto, rappels, stockage persistant.
  useEffect(() => {
    if (!hydrated) return
    open()
    void requestPersistence()
    return startReminderLoop(() => useStore.getState().data)
  }, [hydrated, open])

  // L'ambiance sonore ne peut démarrer qu'après un geste de l'utilisateur.
  useEffect(() => {
    const go = () => startAmbience()
    window.addEventListener('pointerdown', go, { once: true })
    return () => window.removeEventListener('pointerdown', go)
  }, [])

  // Raccourcis de l'icône (appui long sur l'écran d'accueil) : ?action=workout|weigh.
  // L'action est exécutée une seule fois, à l'arrivée dans l'application.
  useEffect(() => {
    if (mode !== 'app') return
    const params = new URLSearchParams(location.search)
    const action = params.get('action')
    if (!action) return
    params.delete('action')
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash)
    const ui = useUI.getState()
    if (action === 'workout') {
      if (useStore.getState().data.active) ui.setWorkoutOpen(true)
      else ui.openSheet({ id: 'startWorkout' })
    } else if (action === 'weigh') {
      ui.setTab('body')
      ui.openSheet({ id: 'weigh' })
    }
  }, [mode])

  // Nouvel onglet → retour en haut.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [tab])

  const Screen = SCREENS[tab]
  return (
    <div className="app">
      <div className="scene-layer">
        <SilentBoundary onError={() => useUI.getState().setScene({ sceneReady: true, sceneProgress: 1 })}>
          <Suspense fallback={null}>
            {hydrated && <TempleScene />}
          </Suspense>
        </SilentBoundary>
      </div>
      <div className="scene-veil" style={{ opacity: mode === 'app' ? 1 : 0, transition: 'opacity 1s' }} />

      <AnimatePresence>{mode === 'loading' && <Loader key="loader" />}</AnimatePresence>
      <Suspense fallback={null}>
        <AnimatePresence>{mode === 'intro' && <Intro key="intro" />}</AnimatePresence>
      </Suspense>

      {mode === 'app' && (
        <>
          <div className="screen" ref={scroller}>
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                className="screen-inner"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
              >
                <div className="scene-window" />
                <Screen />
              </motion.div>
            </AnimatePresence>
          </div>
          <TabBar />
          <LivePill />
        </>
      )}

      <ActiveWorkout />
      <StartWorkoutSheet />
      <ExerciseSheet />
      <WeighSheet />
      <WeekSheet />
      <SettingsSheet />
      <ReviewSheet />
      <BadgeSheet />
      <RanksSheet />
      <Celebration />
      <Toasts />
    </div>
  )
}
