/**
 * Caméra : elle glisse le long du parcours du temple.
 *
 * - En mode application, chaque onglet correspond à une station ; changer
 *   d'onglet lance un travelling (GSAP) le long de la courbe, synchronisé
 *   avec la transition de l'interface.
 * - Pendant la visite d'introduction, c'est le défilement qui pilote
 *   `rig.progress` (étape 5).
 * - Un « décentrement optique » (comme un objectif à bascule d'architecte)
 *   remonte le sujet dans le haut de l'écran, là où la 3D reste visible au-
 *   dessus des panneaux, tout en gardant les colonnes bien verticales.
 * - Respiration très lente au repos, et léger parallaxe au doigt/à la souris.
 */
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { useUI } from '../store/ui'
import { rig, wake } from './rig'
import { cameraAt, TAB_STATION } from './stations'

/** Décentrement optique : en mode application, le sujet monte dans la fenêtre du haut. */
const APP_SHIFT = 0.7
/**
 * Pendant la visite, une carte occupe le bas de l'écran : on remonte aussi le
 * sujet, mais moins au parvis (le fronton doit rester entier dans le cadre).
 */
const introShift = (progress: number) => MathUtils.lerp(0.02, 0.46, MathUtils.smoothstep(progress, 0, 1.6))

/** Point de mise au point (lu par la profondeur de champ). */
export const focusPoint = new Vector3()

// Captures automatisées (rendu logiciel très lent) : pas de lissage de latence.
if (import.meta.env.DEV && location.search.includes('capture')) gsap.ticker.lagSmoothing(0)

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Champ vertical adapté au format : large en portrait, plus serré sur ordinateur. */
function fovFor(aspect: number) {
  const horizontal = MathUtils.degToRad(50)
  const v = MathUtils.radToDeg(2 * Math.atan(Math.tan(horizontal / 2) / aspect))
  return MathUtils.clamp(v, 48, 74)
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const pointer = useThree((s) => s.pointer)
  const pos = useRef(new Vector3())
  const target = useRef(new Vector3())
  const parallax = useRef({ x: 0, y: 0 })
  /** 0 = cadrage de la visite, 1 = cadrage de l'application. */
  const shift = useRef({ blend: 0 })

  // Onglet → station ; mode → décentrement.
  useEffect(() => {
    const go = (mode: string, tab: keyof typeof TAB_STATION) => {
      gsap.killTweensOf(rig, 'progress')
      if (mode === 'intro') return // la visite pilote elle-même la caméra
      const to = mode === 'app' ? TAB_STATION[tab] : 0
      const distance = Math.abs(to - rig.progress)
      if (distance < 0.001) return
      if (reducedMotion()) {
        rig.progress = to
        wake(300)
        return
      }
      rig.moving = true
      gsap.to(rig, {
        progress: to,
        duration: Math.min(3.2, 1.25 + distance * 0.4),
        ease: 'power2.inOut',
        onUpdate: () => wake(200),
        onComplete: () => { rig.moving = false; wake(600) },
      })
    }
    const s = useUI.getState()
    // Premier affichage : on se place directement (pas de travelling au chargement).
    rig.progress = s.mode === 'app' ? TAB_STATION[s.tab] : 0
    return useUI.subscribe((st, prev) => {
      if (st.tab !== prev.tab || st.mode !== prev.mode) go(st.mode, st.tab)
      if (st.mode !== prev.mode) {
        gsap.to(shift.current, { blend: st.mode === 'app' ? 1 : 0, duration: 1.6, ease: 'power2.inOut', onUpdate: () => wake(200) })
      }
    })
  }, [])

  useEffect(() => {
    shift.current.blend = useUI.getState().mode === 'app' ? 1 : 0
  }, [])

  useFrame(({ clock, size }, delta) => {
    const t = clock.elapsedTime
    cameraAt(rig.progress, pos.current, target.current)

    // Parallaxe douce (amortie) et respiration.
    const still = reducedMotion()
    const k = 1 - Math.exp(-delta * 2.5)
    parallax.current.x += ((still ? 0 : pointer.x) * 0.18 - parallax.current.x) * k
    parallax.current.y += ((still ? 0 : pointer.y) * 0.1 - parallax.current.y) * k
    const breathe = still ? 0 : 1
    camera.position.set(
      pos.current.x + parallax.current.x + Math.sin(t * 0.37) * 0.035 * breathe,
      pos.current.y + parallax.current.y + Math.sin(t * 0.53) * 0.025 * breathe,
      pos.current.z,
    )
    camera.lookAt(target.current)
    focusPoint.copy(target.current)

    // Champ et décentrement optique.
    camera.fov = fovFor(size.width / size.height)
    camera.updateProjectionMatrix()
    rig.lensShift = MathUtils.lerp(introShift(rig.progress), APP_SHIFT, shift.current.blend)
    camera.projectionMatrix.elements[9] = -rig.lensShift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  })

  return null
}
