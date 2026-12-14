/**
 * Arétè — cadre de l'application Mac.
 *
 * Barre latérale (onglets 1 à 7) | barre du haut (saison, série, LANCER)
 * + écran de l'onglet actif. Par-dessus : match en cours (plein écran),
 * fenêtres (⌘K, pesée, réglages…), animations de récompense, notifications.
 */
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { FxLayer } from './fx/FxLayer'
import { BeforeAfterModal } from './game/BeforeAfter'
import { MiniPr } from './fx/MiniPr'
import { useFxWatcher } from './fx/useFxWatcher'
import { useDerived } from './hooks/useDerived'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useShortcuts } from './hooks/useShortcuts'
import { startReminderLoop } from './lib/notifications'
import { requestPersistence } from './store/storage'
import { useStore } from './store/useStore'
import { useUI, type Tab } from './store/ui'
import { CommandPalette, ShortcutsModal, Sidebar, Toasts, TopBar } from './ui/Chrome'
import { ActiveWorkout } from './screens/ActiveWorkout'
import { Balance } from './screens/Balance'
import { Body, WeighModal } from './screens/Body'
import { Career } from './screens/Career'
import { Home } from './screens/Home'
import { Planning } from './screens/Planning'
import { ExerciseModal, LobbyModal, Play } from './screens/Play'
import { ReviewModal, SettingsModal } from './screens/Settings'
import { BadgeModal, Trophies } from './screens/Trophies'

const SCREENS: Record<Tab, () => React.JSX.Element> = {
  home: Home,
  play: Play,
  planning: Planning,
  body: Body,
  balance: Balance,
  career: Career,
  trophies: Trophies,
}

export default function App() {
  const hydrated = useStore((s) => s.hydrated)
  const open = useStore((s) => s.open)
  const tab = useUI((s) => s.tab)
  const scroller = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const derived = useDerived()
  useShortcuts()
  // Gains, pertes, promotions, séries, paliers : mis en file d'animations.
  useFxWatcher(derived)

  // Ouverture : phrase du jour, planning auto, rappels, stockage persistant.
  useEffect(() => {
    if (!hydrated) return
    open()
    void requestPersistence()
    return startReminderLoop(() => useStore.getState().data)
  }, [hydrated, open])

  // Raccourcis de l'icône (menu du Dock) : ?action=workout|weigh, exécutés une fois.
  useEffect(() => {
    if (!hydrated) return
    const params = new URLSearchParams(location.search)
    const action = params.get('action')
    if (!action) return
    params.delete('action')
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash)
    const ui = useUI.getState()
    if (action === 'workout') {
      if (useStore.getState().data.active) ui.setWorkoutOpen(true)
      else ui.openModal({ id: 'lobby' })
    } else if (action === 'weigh') {
      ui.setTab('body')
      ui.openModal({ id: 'weigh' })
    }
  }, [hydrated])

  // Nouvel onglet → retour en haut.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [tab])

  const Screen = SCREENS[tab]
  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <div className={`shell ${reduced ? 'reduced' : ''}`}>
        <Sidebar />
        <div className="main">
          <TopBar />
          <div className="content" ref={scroller}>
            {hydrated ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <Screen />
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="booting"><span className="boot-bar" /></div>
            )}
          </div>
        </div>

        <ActiveWorkout />
        <LobbyModal />
        <ExerciseModal />
        <WeighModal />
        <SettingsModal />
        <ReviewModal />
        <BadgeModal />
        <CommandPalette />
        <ShortcutsModal />
        <BeforeAfterModal />
        <MiniPr />
        <FxLayer />
        <Toasts />
      </div>
    </MotionConfig>
  )
}
