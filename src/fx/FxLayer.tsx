/**
 * Couche des animations de récompense.
 *
 * Joue la file `fx` du store une animation à la fois, dans l'ordre d'arrivée.
 * - 1er clic / Échap / Espace pendant l'animation → saute à l'état final ;
 * - clic / Échap / Entrée une fois finie → animation suivante.
 * Les petits gains du quotidien passent par MiniPr (non bloquant).
 */
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useUI, type Fx } from '../store/ui'
import { BadgesFx, DemotionFx, EloFx, MatchEndFx, PromotionFx, QuestsFx, StageFx, StreakLostFx, WeightFx } from './FxScreens'
import type { FxProps } from './timing'
import { ChestFx } from '../game/ChestFx'
import { BossFx } from '../game/BossFx'
import { ChapterFx } from '../game/ChapterFx'

/** Identifiant stable par animation (pour les transitions d'entrée / sortie). */
const ids = new WeakMap<Fx, number>()
let nextId = 0
const idOf = (fx: Fx) => {
  if (!ids.has(fx)) ids.set(fx, ++nextId)
  return ids.get(fx)!
}

function Screen({ fx, ...p }: FxProps & { fx: Fx }) {
  switch (fx.kind) {
    case 'elo': return <EloFx {...p} frames={fx.frames} nextHint={fx.nextHint} streak={fx.streak} />
    case 'matchEnd': return <MatchEndFx {...p} result={fx.result} frames={fx.frames} streak={fx.streak} />
    case 'promotion': return <PromotionFx {...p} fromTier={fx.fromTier} toTier={fx.toTier} />
    case 'demotion': return <DemotionFx {...p} fromTier={fx.fromTier} toTier={fx.toTier} />
    case 'badges': return <BadgesFx {...p} ids={fx.ids} />
    case 'streakLost': return <StreakLostFx {...p} best={fx.best} lost={fx.lost} />
    case 'weight': return <WeightFx {...p} milestone={fx.milestone} />
    case 'quests': return <QuestsFx {...p} />
    case 'boss': return <BossFx {...p} boss={fx.boss} from={fx.from} hits={fx.hits} />
    case 'chapter': return <ChapterFx {...p} index={fx.index} />
    case 'chest': return <ChestFx {...p} roll={fx.roll} />
    case 'stage': return <StageFx {...p} stage={fx.stage} />
  }
}

export function FxLayer() {
  const fx = useUI((s) => s.fx[0])
  const next = useUI((s) => s.nextFx)
  const reduced = useReducedMotion()
  const id = fx ? idOf(fx) : 0
  const [state, setState] = useState({ id: 0, skip: false, idle: false })
  // Remise à zéro quand une nouvelle animation arrive.
  const cur = state.id === id ? state : { id, skip: false, idle: false }

  const onIdle = useCallback(() => setState((s) => ({ id, skip: s.id === id && s.skip, idle: true })), [id])
  const onClose = useCallback(() => next(), [next])
  const advance = useCallback(() => {
    if (cur.idle) next()
    else setState({ id, skip: true, idle: false })
  }, [cur.idle, id, next])

  useEffect(() => {
    if (!fx) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || (e.key === 'Enter' && cur.idle)) {
        e.preventDefault()
        e.stopPropagation()
        advance()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [fx, advance, cur.idle])

  return (
    <AnimatePresence mode="wait">
      {fx && (
        <motion.div
          key={id}
          className={`fx-layer fx-${fx.kind}`}
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          transition={{ duration: 0.2 }}
          onClick={advance}
        >
          <div className="speed-lines" aria-hidden="true" />
          <Screen fx={fx} skip={cur.skip} reduced={reduced} onIdle={onIdle} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
