/**
 * Simulateur de profils d'utilisateur, utilisé pour calibrer les rangs
 * et dans les tests. Génère des données réalistes sur N semaines.
 */
import { addDays } from '../dates'
import { createDefaultData } from '../defaults'
import type { AppData } from '../types'

/** Générateur pseudo-aléatoire reproductible. */
export function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

export interface Profile {
  /** Probabilité qu'une semaine soit complète (3 séances). */
  weekRate: number
  /** Nombre de jours de handstand par semaine. */
  handstandDays: number
  weighIns: number
  /** Cases de check-list cochées par jour en moyenne (0–3). */
  checkItems: number
  /** Utilise ses trêves les semaines ratées. */
  useTruces: boolean
  /** Semaines de validation des étapes de handstand. */
  stageWeeks: number[]
}

export function simulate(p: Profile, weeks: number, seed = 1): AppData {
  const r = rng(seed)
  const start = '2027-01-04' // un lundi
  const data = createDefaultData(new Date(2027, 0, 1))
  data.profile.programStart = start
  let n = 0
  let truceTokens = 1
  let complete = 0
  for (let w = 0; w < weeks; w++) {
    const monday = addDays(start, w * 7)
    const full = r() < p.weekRate
    const sessions = full ? 3 : Math.floor(r() * 3)
    if (full) { complete++; if (complete % 6 === 0) truceTokens = Math.min(truceTokens + 1, 2) }
    else if (p.useTruces && truceTokens > 0) { data.truces.push(monday); truceTokens-- }
    ;[0, 2, 4].slice(0, sessions).forEach((d) => {
      const date = addDays(monday, d)
      const type = n % 2 === 0 ? 'A' : 'B'
      // La progression ralentit avec le temps → de moins en moins de records.
      const step = Math.floor(Math.sqrt(n) * 1.6)
      const id = type === 'A' ? 'squat' : 'bench'
      data.workouts.push({
        id: `w${n}`, date, type, busy: false, startedAt: n * 1e6, finishedAt: n * 1e6 + 1,
        exercises: [{ exerciseId: id, sets: [{ weightKg: 40 + step * 2.5, reps: 8 }] }],
      })
      n++
    })
    for (let d = 0; d < 7; d++) {
      const date = addDays(monday, d)
      if (d < p.handstandDays) data.handstand.push({ id: `h${w}-${d}`, date: addDays(monday, [1, 3, 5, 6, 0, 2, 4][d]), stage: 1, holds: [20], minutes: 12 })
      if (d < p.weighIns) data.weights.push({ date: addDays(monday, d * 2), kg: 55 + w * 0.08 })
      const items = Math.round(p.checkItems + (r() - 0.5))
      if (items > 0) data.checklist[date] = { protein: items >= 1, shake: items >= 2, sleep: items >= 3 }
    }
    p.stageWeeks.forEach((sw, i) => { if (sw === w) data.stages.push({ stage: i + 1, date: addDays(monday, 3) }) })
  }
  return data
}

export const PROFILES: Record<string, Profile> = {
  exemplaire: { weekRate: 0.96, handstandDays: 4, weighIns: 3, checkItems: 2.6, useTruces: true, stageWeeks: [3, 8, 16, 30, 70] },
  regulier: { weekRate: 0.85, handstandDays: 3, weighIns: 3, checkItems: 2, useTruces: true, stageWeeks: [4, 12, 26, 52, 110] },
  irregulier: { weekRate: 0.6, handstandDays: 2, weighIns: 2, checkItems: 1, useTruces: false, stageWeeks: [6, 20, 50] },
}
