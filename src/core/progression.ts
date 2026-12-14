/**
 * Progression : semaine du cycle, alternance A/B, performance à battre,
 * suggestion de charge (double progression) et records personnels.
 */
import { diffDays, weekStart } from './dates'
import { CYCLE_WEEKS, EXERCISES, weekPlan } from './program'
import type { AppData, Exercise, ISODate, SessionType, SetLog, WeightEntry, WorkoutLog } from './types'

// ---------------------------------------------------------------------------
// Où en est-on dans le cycle ?
// ---------------------------------------------------------------------------

export interface CyclePosition {
  /** Numéro du cycle de 12 semaines (1, 2, 3…). */
  cycle: number
  /** Semaine dans le cycle (1 à 12). 0 si le programme n'a pas commencé. */
  week: number
  started: boolean
  /** Jours restants avant le début si pas encore commencé. */
  daysUntilStart: number
}

export function cyclePosition(programStart: ISODate, date: ISODate): CyclePosition {
  const days = diffDays(weekStart(programStart), weekStart(date))
  if (days < 0) {
    return { cycle: 1, week: 0, started: false, daysUntilStart: diffDays(date, programStart) }
  }
  const weekIndex = Math.floor(days / 7)
  return {
    cycle: Math.floor(weekIndex / CYCLE_WEEKS) + 1,
    week: (weekIndex % CYCLE_WEEKS) + 1,
    started: true,
    daysUntilStart: 0,
  }
}

/** Semaine à utiliser pour composer une séance (semaine 1 avant le début officiel). */
export function effectiveWeek(programStart: ISODate, date: ISODate): number {
  return Math.max(cyclePosition(programStart, date).week, 1)
}

/** Alternance stricte : la prochaine séance est l'inverse de la dernière faite. */
export function nextSessionType(workouts: WorkoutLog[]): SessionType {
  const last = latest(workouts)
  return last?.type === 'A' ? 'B' : 'A'
}

function latest(workouts: WorkoutLog[]): WorkoutLog | undefined {
  return workouts.reduce<WorkoutLog | undefined>(
    (best, w) => (!best || w.finishedAt > best.finishedAt ? w : best),
    undefined,
  )
}

// ---------------------------------------------------------------------------
// Charges
// ---------------------------------------------------------------------------

/** Poids du corps connu à une date (dernière pesée avant ou à cette date). */
export function bodyweightAt(weights: WeightEntry[], date: ISODate, fallback: number): number {
  let best: WeightEntry | undefined
  for (const w of weights) if (w.date <= date && (!best || w.date > best.date)) best = w
  return best?.kg ?? fallback
}

/**
 * Charge réellement déplacée :
 * - exercices au poids du corps → poids du corps + lest ;
 * - haltères → la charge saisie est par main, on garde la valeur saisie
 *   (comparer des haltères à des haltères suffit pour la progression).
 */
export function effectiveLoad(ex: Exercise, set: SetLog, bodyweight: number): number {
  return ex.bodyweight ? bodyweight + set.weightKg : set.weightKg
}

/**
 * 1RM estimé (formule d'Epley). Au-delà de 12 répétitions la formule
 * surestime : on plafonne pour ne pas fabriquer de faux records.
 */
export function estimate1RM(load: number, reps: number): number {
  if (reps <= 0 || load <= 0) return 0
  if (reps === 1) return load
  return load * (1 + Math.min(reps, 12) / 30)
}

// ---------------------------------------------------------------------------
// Historique d'un exercice
// ---------------------------------------------------------------------------

export interface ExerciseSession {
  date: ISODate
  workoutId: string
  sets: SetLog[]
  /** Meilleur 1RM estimé de la séance. */
  best1RM: number
  /** Volume (charge × répétitions). */
  volume: number
  topWeight: number
}

/** Toutes les séances où l'exercice a été fait, de la plus ancienne à la plus récente. */
export function exerciseHistory(data: Pick<AppData, 'workouts' | 'weights' | 'profile'>, exerciseId: string): ExerciseSession[] {
  const ex = EXERCISES[exerciseId]
  if (!ex) return []
  return [...data.workouts]
    .sort((a, b) => a.finishedAt - b.finishedAt)
    .flatMap((w) => {
      const log = w.exercises.find((e) => e.exerciseId === exerciseId && !e.alternative)
      if (!log || log.sets.length === 0) return []
      const bw = bodyweightAt(data.weights, w.date, data.profile.startWeightKg)
      const loads = log.sets.map((s) => effectiveLoad(ex, s, bw))
      return [{
        date: w.date,
        workoutId: w.id,
        sets: log.sets,
        best1RM: Math.max(...log.sets.map((s, i) => estimate1RM(loads[i], s.reps))),
        volume: log.sets.reduce((sum, s, i) => sum + loads[i] * s.reps, 0),
        topWeight: Math.max(...log.sets.map((s) => s.weightKg)),
      }]
    })
}

/** Dernière performance sur l'exercice (ce qu'il faut battre). */
export function lastPerformance(data: Pick<AppData, 'workouts' | 'weights' | 'profile'>, exerciseId: string): ExerciseSession | undefined {
  const h = exerciseHistory(data, exerciseId)
  return h[h.length - 1]
}

// ---------------------------------------------------------------------------
// Suggestion de charge (double progression)
// ---------------------------------------------------------------------------

export type SuggestionKind = 'increase' | 'hold' | 'decrease' | 'first'

export interface LoadSuggestion {
  kind: SuggestionKind
  /** Charge conseillée pour la prochaine séance. */
  weightKg: number
  /** Répétitions visées. */
  targetReps: number
  message: string
}

/**
 * Double progression :
 * - toutes les séries au HAUT de la fourchette → on monte la charge ;
 * - toutes les séries SOUS le bas de la fourchette → on baisse un peu ;
 * - sinon → même charge, on cherche une répétition de plus.
 * En semaine de décharge, on ne propose jamais d'augmenter.
 */
export function suggestLoad(last: SetLog[] | undefined, ex: Exercise, deload = false): LoadSuggestion {
  const [min, max] = ex.reps
  if (!last || last.length === 0) {
    return { kind: 'first', weightKg: 0, targetReps: min, message: 'Première fois : choisis une charge où il te reste 2 à 3 répétitions.' }
  }
  const top = Math.max(...last.map((s) => s.weightKg))
  const working = last.filter((s) => s.weightKg === top)
  const round = (kg: number) => Math.max(0, Math.round(kg / 0.25) * 0.25)

  if (!deload && working.every((s) => s.reps >= max)) {
    const next = round(top + ex.incrementKg)
    return {
      kind: 'increase',
      weightKg: next,
      targetReps: min,
      message: `Haut de fourchette atteint sur toutes les séries : passe à ${fmtKg(next)}.`,
    }
  }
  if (working.every((s) => s.reps < min)) {
    const next = round(top - ex.incrementKg)
    return {
      kind: 'decrease',
      weightKg: next,
      targetReps: min,
      message: `Sous la fourchette : redescends à ${fmtKg(next)} pour bien travailler.`,
    }
  }
  const lowest = Math.min(...working.map((s) => s.reps))
  return {
    kind: 'hold',
    weightKg: top,
    targetReps: Math.min(lowest + 1, max),
    message: deload ? 'Décharge : même charge, séries confortables.' : `Même charge, vise ${Math.min(lowest + 1, max)} répétitions ou plus.`,
  }
}

export function fmtKg(kg: number): string {
  return `${kg.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg`
}

/** Valeurs proposées par défaut pour chaque série de la séance qui commence. */
export function prefillSets(last: SetLog[] | undefined, ex: Exercise, sets: number, deload: boolean): SetLog[] {
  const s = suggestLoad(last, ex, deload)
  return Array.from({ length: sets }, (_, i) => ({
    weightKg: s.weightKg,
    reps: s.kind === 'hold' && last?.[i] ? Math.min(Math.max(last[i].reps, s.targetReps), ex.reps[1]) : s.targetReps,
  }))
}

// ---------------------------------------------------------------------------
// Records personnels
// ---------------------------------------------------------------------------

export interface PersonalRecord {
  exerciseId: string
  date: ISODate
  workoutId: string
  /** Type de record battu. */
  kind: '1rm' | 'weight'
  value: number
  previous: number
}

/**
 * Liste chronologique de tous les records battus. La toute première séance
 * d'un exercice n'est pas un record (rien à battre). Une hausse minuscule
 * (< 0,5 %) du 1RM estimé n'est pas comptée, pour éviter les faux records.
 */
export function allRecords(data: Pick<AppData, 'workouts' | 'weights' | 'profile'>): PersonalRecord[] {
  const records: PersonalRecord[] = []
  for (const id of Object.keys(EXERCISES)) {
    let best1RM = 0
    let bestWeight = 0
    for (const s of exerciseHistory(data, id)) {
      if (best1RM > 0) {
        if (s.best1RM > best1RM * 1.005) {
          records.push({ exerciseId: id, date: s.date, workoutId: s.workoutId, kind: '1rm', value: s.best1RM, previous: best1RM })
        } else if (s.topWeight > bestWeight) {
          records.push({ exerciseId: id, date: s.date, workoutId: s.workoutId, kind: 'weight', value: s.topWeight, previous: bestWeight })
        }
      }
      best1RM = Math.max(best1RM, s.best1RM)
      bestWeight = Math.max(bestWeight, s.topWeight)
    }
  }
  return records.sort((a, b) => a.date.localeCompare(b.date))
}

/** Records battus pendant une séance précise. */
export function recordsOfWorkout(data: Pick<AppData, 'workouts' | 'weights' | 'profile'>, workoutId: string): PersonalRecord[] {
  return allRecords(data).filter((r) => r.workoutId === workoutId)
}

/** Raccourci : la semaine du cycle est-elle une décharge ? */
export function isDeload(programStart: ISODate, date: ISODate): boolean {
  return weekPlan(effectiveWeek(programStart, date)).deload
}
