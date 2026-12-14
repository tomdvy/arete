/**
 * Outils communs aux écrans d'animation : propriétés, minuterie, phases.
 */
import { useEffect, useRef, useState } from 'react'

export interface FxProps {
  skip: boolean
  reduced: boolean
  onIdle: () => void
  onClose: () => void
}

export /** Lance `fn` après `ms`, sauf si on passe (alors tout de suite). */
function useAfter(ms: number, skip: boolean, fn: () => void) {
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  useEffect(() => {
    if (skip) {
      ref.current()
      return
    }
    const id = setTimeout(() => ref.current(), ms)
    return () => clearTimeout(id)
  }, [ms, skip])
}

/** Phases successives d'une animation (0, 1, 2…) selon un calendrier en ms. */
export function usePhases(times: number[], skip: boolean, reduced: boolean): number {
  const [phase, setPhase] = useState(reduced ? times.length : 0)
  useEffect(() => {
    if (skip || reduced) {
      setPhase(times.length)
      return
    }
    const ids = times.map((t, i) => setTimeout(() => setPhase((p) => Math.max(p, i + 1)), t))
    return () => ids.forEach(clearTimeout)
    // Le calendrier est constant pour un écran donné.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, reduced])
  return phase
}

