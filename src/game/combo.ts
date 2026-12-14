/**
 * Combo du match : chaque série validée dans les temps (repos prévu + marge)
 * et dans la fourchette de répétitions fait monter le combo. Une série plus
 * rapide ne rapporte rien de plus : on récompense la régularité, pas un
 * repos écourté.
 */
import { EXERCISES, restFor } from '../core/program'
import type { SetLog } from '../core/types'

/** Marge après le repos prévu, sur le même exercice puis au changement d'exercice. */
export const COMBO_GRACE_SEC = 120
export const COMBO_SWITCH_SEC = 180

export interface ComboInput {
  busy: boolean
  exercises: { exerciseId: string; sets: (SetLog & { done?: boolean })[] }[]
}

export interface ComboState {
  /** Combo actuel (après la dernière série validée). */
  current: number
  max: number
  /** Combo après chaque série, dans l'ordre chronologique. */
  timeline: { at: number; combo: number; broke: boolean }[]
}

export function combo(w: ComboInput): ComboState {
  const sets: { at: number; exerciseId: string; reps: number }[] = []
  for (const ex of w.exercises) {
    for (const s of ex.sets) {
      if (s.done === false) continue
      if (typeof s.at === 'number' && s.reps > 0) sets.push({ at: s.at, exerciseId: ex.exerciseId, reps: s.reps })
    }
  }
  sets.sort((a, b) => a.at - b.at)
  let current = 0
  let max = 0
  const timeline: ComboState['timeline'] = []
  let prev: (typeof sets)[number] | null = null
  for (const s of sets) {
    const ex = EXERCISES[s.exerciseId]
    const inRange = !ex || s.reps >= ex.reps[0]
    let next: number
    if (!inRange) next = 0
    else if (!prev) next = 1
    else {
      const prevEx = EXERCISES[prev.exerciseId]
      const same = prev.exerciseId === s.exerciseId
      const rest = prevEx ? restFor(prevEx, w.busy) : 120
      const limit = (rest + (same ? COMBO_GRACE_SEC : COMBO_SWITCH_SEC)) * 1000
      next = s.at - prev.at <= limit ? current + 1 : 1
    }
    const broke = current >= 3 && next <= 1
    current = next
    max = Math.max(max, current)
    timeline.push({ at: s.at, combo: current, broke })
    prev = s
  }
  return { current, max, timeline }
}
