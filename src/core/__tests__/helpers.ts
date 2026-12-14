import { createDefaultData } from '../defaults'
import type { AppData, SessionType, SetLog, WorkoutLog } from '../types'

let n = 0
/** Données vierges avec un programme qui commence le lundi 4 janvier 2027. */
export function fresh(): AppData {
  const d = createDefaultData(new Date(2027, 0, 1))
  d.profile.programStart = '2027-01-04'
  return d
}

export function workout(date: string, type: SessionType = 'A', ex: Record<string, SetLog[]> = {}, busy = false): WorkoutLog {
  n++
  return {
    id: `w${n}`, date, type, busy, startedAt: n * 1000, finishedAt: n * 1000 + 500,
    exercises: Object.entries(ex).map(([exerciseId, sets]) => ({ exerciseId, sets })),
  }
}

export const sets = (weightKg: number, ...reps: number[]): SetLog[] => reps.map((r) => ({ weightKg, reps: r }))

/** Date locale à une heure donnée. */
export const at = (iso: string, hour = 12) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d, hour)
}
