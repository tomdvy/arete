/**
 * Régularité : une semaine est « complète » avec 3 séances (les séances
 * raccourcies de semaine chargée comptent).
 *
 * La « Trêve olympique » (ἐκεχειρία) : pendant les Jeux, les cités grecques
 * suspendaient les guerres. Ici, une trêve protège le streak pendant une
 * semaine impossible (maladie, partiels, vacances sans salle) : la semaine
 * ne casse pas la série, mais ne l'allonge pas non plus.
 * On commence avec 1 trêve, on en gagne 1 toutes les 6 semaines complètes,
 * et on ne peut pas en garder plus de 2.
 */
import { addDays, weekStart } from './dates'
import { allRecords } from './progression'
import type { AppData, ISODate } from './types'

export const SESSIONS_PER_WEEK = 3
export const TRUCE_START = 1
export const TRUCE_EVERY = 6
export const TRUCE_MAX = 2

export type WeekStatus = 'complete' | 'truce' | 'missed' | 'ongoing'

export interface WeekRecord {
  weekStart: ISODate
  sessions: number
  status: WeekStatus
}

/** Nombre de séances par semaine (clé = lundi). */
export function sessionsByWeek(data: Pick<AppData, 'workouts'>): Map<ISODate, number> {
  const map = new Map<ISODate, number>()
  for (const w of data.workouts) {
    const k = weekStart(w.date)
    map.set(k, (map.get(k) ?? 0) + 1)
  }
  return map
}

export interface RegularityState {
  weeks: WeekRecord[]
  /** Série actuelle de semaines complètes. */
  current: number
  /** Meilleure série de tous les temps. */
  best: number
  /** Nombre total de semaines complètes. */
  totalComplete: number
  /** Trêves disponibles. */
  trucesAvailable: number
  /** Trêves réellement appliquées (une trêve sans jeton est ignorée). */
  trucesApplied: ISODate[]
}

/**
 * Parcourt toutes les semaines depuis la première séance jusqu'à aujourd'hui.
 * Calcul déterministe : on peut toujours le refaire à partir des faits.
 */
export function regularity(data: Pick<AppData, 'workouts' | 'truces'>, date: ISODate): RegularityState {
  const counts = sessionsByWeek(data)
  const thisWeek = weekStart(date)
  const first = [...counts.keys(), ...data.truces].sort()[0]
  const empty: RegularityState = { weeks: [], current: 0, best: 0, totalComplete: 0, trucesAvailable: TRUCE_START, trucesApplied: [] }
  if (!first) return empty

  const truceSet = new Set(data.truces)
  const weeks: WeekRecord[] = []
  let tokens = TRUCE_START
  let run = 0
  let best = 0
  let totalComplete = 0
  const applied: ISODate[] = []

  for (let ws = weekStart(first); ws <= thisWeek; ws = addDays(ws, 7)) {
    const sessions = counts.get(ws) ?? 0
    let status: WeekStatus
    if (sessions >= SESSIONS_PER_WEEK) {
      status = 'complete'
      run++
      totalComplete++
      if (totalComplete % TRUCE_EVERY === 0) tokens = Math.min(tokens + 1, TRUCE_MAX)
    } else if (truceSet.has(ws) && tokens > 0) {
      status = 'truce'
      tokens--
      applied.push(ws)
    } else if (ws === thisWeek) {
      // Semaine en cours pas encore complète : elle ne casse rien (encore).
      status = 'ongoing'
    } else {
      status = 'missed'
      run = 0
    }
    best = Math.max(best, run)
    weeks.push({ weekStart: ws, sessions, status })
  }
  return { weeks, current: run, best, totalComplete, trucesAvailable: tokens, trucesApplied: applied }
}

// ---------------------------------------------------------------------------
// Heatmap annuelle
// ---------------------------------------------------------------------------

export interface HeatDay {
  date: ISODate
  /** 0 = rien, 1 = petite action, 2 = handstand, 3 = séance, 4 = séance + record. */
  level: 0 | 1 | 2 | 3 | 4
  workout: boolean
  handstand: boolean
  record: boolean
}

/** Les jours de `from` à `to` inclus, avec l'intensité de chaque jour. */
export function heatmap(
  data: Pick<AppData, 'workouts' | 'handstand' | 'weights' | 'checklist' | 'profile'>,
  from: ISODate,
  to: ISODate,
): HeatDay[] {
  const workoutDays = new Set(data.workouts.map((w) => w.date))
  const hsDays = new Set(data.handstand.map((h) => h.date))
  const weighDays = new Set(data.weights.map((w) => w.date))
  const recordDays = new Set(allRecords(data).map((r) => r.date))
  const days: HeatDay[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const workout = workoutDays.has(d)
    const handstand = hsDays.has(d)
    const record = recordDays.has(d)
    const small = weighDays.has(d) || Object.values(data.checklist[d] ?? {}).some(Boolean)
    const level = workout ? (record ? 4 : 3) : handstand ? 2 : small ? 1 : 0
    days.push({ date: d, level, workout, handstand, record })
  }
  return days
}
