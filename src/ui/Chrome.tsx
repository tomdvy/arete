/**
 * Éléments d'interface toujours présents : barre d'onglets, toasts,
 * pastille « séance en cours ».
 */
import { AnimatePresence, motion } from 'motion/react'
import { haptic, sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { useUI, type Tab } from '../store/ui'
import { Icon, type IconName } from './Icon'

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Aujourd’hui', icon: 'today' },
  { id: 'workouts', label: 'Séances', icon: 'dumbbell' },
  { id: 'body', label: 'Corps', icon: 'scale' },
  { id: 'handstand', label: 'Équilibre', icon: 'handstand' },
  { id: 'pantheon', label: 'Panthéon', icon: 'laurel' },
]

export function TabBar() {
  const tab = useUI((s) => s.tab)
  const setTab = useUI((s) => s.setTab)
  return (
    <motion.nav
      className="tabbar"
      aria-label="Navigation principale"
      initial={{ y: 100, x: '-50%' }}
      animate={{ y: 0, x: '-50%' }}
      transition={{ type: 'spring', stiffness: 220, damping: 26, delay: 0.3 }}
    >
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`tab ${tab === t.id ? 'on' : ''}`}
          aria-current={tab === t.id ? 'page' : undefined}
          onClick={() => {
            if (tab === t.id) return
            sound.tick()
            haptic.tap()
            setTab(t.id)
          }}
        >
          {tab === t.id && <motion.span layoutId="tab-glow" className="tab-glow" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          <Icon name={t.icon} size={23} weight={tab === t.id ? 1.9 : 1.5} />
          <span>{t.label}</span>
        </button>
      ))}
    </motion.nav>
  )
}

export function Toasts() {
  const toasts = useUI((s) => s.toasts)
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className="toast"
            layout
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            {t.icon && <Icon name={t.icon as IconName} size={19} style={{ color: 'var(--gold)' }} />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function LivePill() {
  const active = useStore((s) => s.data.active)
  const open = useUI((s) => s.workoutOpen)
  const setOpen = useUI((s) => s.setWorkoutOpen)
  return (
    <AnimatePresence>
      {active && !open && (
        <motion.button
          className="live-pill"
          initial={{ opacity: 0, y: 20, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: 20, x: '-50%' }}
          onClick={() => setOpen(true)}
        >
          <span className="live-dot" /> Séance {active.type} en cours · reprendre
        </motion.button>
      )}
    </AnimatePresence>
  )
}
