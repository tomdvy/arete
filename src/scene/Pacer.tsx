/**
 * Cadence de rendu : la batterie compte autant que la beauté.
 *
 * Le canvas est en mode « à la demande » ; ce composant décide quand dessiner :
 *  - 60 i/s pendant les travellings, la visite et juste après une interaction ;
 *  - 30 i/s au repos (flammes et poussière restent vivantes) ;
 *  - 0 quand l'onglet est masqué ou que la séance en cours recouvre tout
 *    (le décor est alors flouté derrière : inutile de le recalculer) ;
 *  - « mouvement réduit » : uniquement quand quelque chose change.
 *
 * Il mesure aussi la fluidité pendant les mouvements : si le téléphone peine
 * vraiment (moins de ~40 i/s), il demande un niveau de qualité inférieur.
 */
import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useUI } from '../store/ui'
import { rig } from './rig'

export function Pacer({ onSlow }: { onSlow: () => void }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let raf = 0
    let last = 0
    // Mesure de fluidité (uniquement en mouvement rapide).
    let samples = 0
    let sampleTime = 0
    let lastSlowCheck = performance.now()
    let prevFrame = performance.now()
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = now - prevFrame
      prevFrame = now
      if (document.hidden) return
      const ui = useUI.getState()
      if (ui.workoutOpen) return
      const fast = rig.moving || now < rig.wakeUntil || ui.mode !== 'app'
      if (!fast && reduced?.matches) return
      const interval = fast ? 0 : 1000 / 30
      if (now - last < interval - 2) return
      last = now
      invalidate()

      if (fast && dt < 250) {
        samples++
        sampleTime += dt
        if (sampleTime > 2500) {
          const fps = (samples * 1000) / sampleTime
          if (fps < 38 && now - lastSlowCheck > 6000) {
            lastSlowCheck = now
            onSlow()
          }
          samples = 0
          sampleTime = 0
        }
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [invalidate, onSlow])
  return null
}
