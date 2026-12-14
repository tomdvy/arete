/**
 * Couche des animations de récompense (version provisoire : un écran simple
 * par événement, remplacé par la séquence animée complète à l'étape suivante).
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { STAGES } from '../core/handstand'
import { useUI } from '../store/ui'
import { Button } from '../ui/kit'

export function FxLayer() {
  const fx = useUI((s) => s.fx[0])
  const next = useUI((s) => s.nextFx)
  useEffect(() => {
    if (!fx) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); next() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fx, next])
  return (
    <AnimatePresence>
      {fx && (
        <motion.div key={JSON.stringify(fx).slice(0, 80)} className="fx-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={next}>
          <div className="fx-center">
            <div className="eyebrow">{fx.kind === 'matchEnd' ? 'Victoire' : fx.kind === 'stage' ? 'Niveau débloqué' : 'Récompense'}</div>
            <h1 className="fx-title">{fx.kind === 'matchEnd' ? `Match ${fx.result.workout.type} gagné` : fx.kind === 'stage' ? STAGES[fx.stage - 1].name : 'Bien joué'}</h1>
            <Button variant="primary" size="lg" onClick={next}>Continuer</Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
