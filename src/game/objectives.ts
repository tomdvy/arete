/**
 * Mini-objectifs du match et défi surprise.
 *
 * Tous restent dans le programme : valider les séries prévues, battre la
 * dernière perf (double progression), tenir le rythme, finir le cou.
 * Rien ne récompense une série en plus ou une charge hors programme.
 */
import { weekday } from '../core/dates'
import { buildSession, EXERCISES } from '../core/program'
import { effectiveWeek, estimate1RM, exerciseHistory, nextSessionType } from '../core/progression'
import type { ActiveWorkout, AppData, ISODate, SessionType, SetLog, WorkoutLog } from '../core/types'
import { combo } from './combo'
import { pick, rand } from './rng'

export type ObjectiveId = 'complete' | 'beat2' | 'combo6' | 'neck' | 'clean'

export interface Objective {
  id: ObjectiveId
  label: string
  /** Progression affichable (ex. 1 / 2). */
  progress: [number, number]
  done: boolean
}

/** Un match, terminé ou en cours (séries validées uniquement). */
export interface MatchLike {
  id?: string
  date: ISODate
  type: SessionType
  busy: boolean
  exercises: { exerciseId: string; alternative?: string; sets: (SetLog & { done?: boolean })[] }[]
}

type History = Pick<AppData, 'workouts' | 'weights' | 'profile'>

const done = (sets: (SetLog & { done?: boolean })[]) => sets.filter((s) => s.done !== false && s.reps > 0)

/** Meilleur 1RM estimé de la dernière séance de l'exercice avant ce match. */
function lastBest(history: History, exerciseId: string, before: ISODate, matchId?: string): number | null {
  const h = exerciseHistory(history, exerciseId).filter((s) => s.date <= before && s.workoutId !== matchId)
  return h.length ? h[h.length - 1].best1RM : null
}

function bestOf(exerciseId: string, sets: SetLog[]): number {
  const ex = EXERCISES[exerciseId]
  if (!ex || !sets.length) return 0
  return Math.max(...sets.map((s) => estimate1RM(s.weightKg, s.reps)))
}

/** Les trois objectifs proposés pour un match (toujours « match complet » + deux tirés selon la date). */
export function objectiveIds(history: History, m: Pick<MatchLike, 'date' | 'type' | 'busy' | 'id'>): ObjectiveId[] {
  const pool: ObjectiveId[] = ['combo6', 'clean']
  const withHistory = buildSession(m.type, 1, m.busy).filter(({ exercise }) => lastBest(history, exercise.id, m.date, m.id) !== null)
  if (withHistory.length >= 2) pool.push('beat2')
  if (!m.busy) pool.push('neck')
  const first = pick(pool, `obj1:${m.date}:${m.type}`)
  const rest = pool.filter((x) => x !== first)
  return ['complete', first, pick(rest, `obj2:${m.date}:${m.type}`)]
}

export function evaluateObjectives(history: History, m: MatchLike): Objective[] {
  const week = effectiveWeek(history.profile.programStart, m.date)
  const plan = buildSession(m.type, week, m.busy)
  const logOf = (id: string) => m.exercises.find((e) => e.exerciseId === id && !e.alternative)
  return objectiveIds(history, m).map((id): Objective => {
    switch (id) {
      case 'complete': {
        const need = plan.reduce((n, p) => n + p.sets, 0)
        const got = plan.reduce((n, p) => {
          const log = m.exercises.find((e) => e.exerciseId === p.exercise.id)
          return n + Math.min(p.sets, log ? done(log.sets).length : 0)
        }, 0)
        return { id, label: 'Match complet : toutes les séries prévues', progress: [got, need], done: got >= need }
      }
      case 'beat2': {
        let beaten = 0
        for (const p of plan) {
          const log = logOf(p.exercise.id)
          const prev = lastBest(history, p.exercise.id, m.date, m.id)
          if (log && prev !== null && bestOf(p.exercise.id, done(log.sets)) > prev * 1.001) beaten++
        }
        return { id, label: 'Battre ta dernière perf sur 2 exercices', progress: [Math.min(beaten, 2), 2], done: beaten >= 2 }
      }
      case 'combo6': {
        const c = combo({ busy: m.busy, exercises: m.exercises })
        return { id, label: 'Combo ×6', progress: [Math.min(c.max, 6), 6], done: c.max >= 6 }
      }
      case 'neck': {
        const neck = plan.filter((p) => p.exercise.role === 'neck')
        const ok = neck.filter((p) => { const log = logOf(p.exercise.id); return log && done(log.sets).length >= p.sets }).length
        return { id, label: 'Travail du cou complet', progress: [ok, neck.length], done: neck.length > 0 && ok >= neck.length }
      }
      case 'clean': {
        const main = plan.filter((p) => p.exercise.role === 'main')
        const all = main.flatMap((p) => done(logOf(p.exercise.id)?.sets ?? []).map((s) => ({ s, min: p.exercise.reps[0] })))
        const ok = all.filter(({ s, min }) => s.reps >= min).length
        return { id, label: 'Aucune série principale sous le minimum de reps', progress: [ok, Math.max(all.length, 1)], done: all.length > 0 && ok === all.length }
      }
    }
  })
}

// ---------------------------------------------------------------------------
// Défi surprise
// ---------------------------------------------------------------------------

export type ChallengeKind = 'plusOne' | 'combo8' | 'neck'

export interface Challenge {
  date: ISODate
  kind: ChallengeKind
  exerciseId?: string
  label: string
}

/** Probabilité qu'un jour de match ait un défi. */
export const CHALLENGE_CHANCE = 0.34

/**
 * Défi du jour (ou null). Révélé le jour même seulement. Il ne dépend que
 * des faits d'avant ce jour, donc il reste le même une fois le match fait.
 */
export function challengeOf(data: Pick<AppData, 'workouts' | 'weights' | 'profile' | 'schedules'>, date: ISODate): Challenge | null {
  const planned = Object.values(data.schedules).some((s) => s.planned.some((p) => p.date === date))
  if (!planned && !data.profile.defaultDays.includes(weekday(date))) return null
  if (rand(`defi:${date}`) >= CHALLENGE_CHANCE) return null
  const before = { ...data, workouts: data.workouts.filter((w) => w.date < date) }
  const type = nextSessionType(before.workouts)
  const mains = buildSession(type, 1, false).filter(({ exercise }) => exercise.role === 'main' && exerciseHistory(before, exercise.id).length > 0)
  const kinds: ChallengeKind[] = ['combo8', 'neck']
  if (mains.length) kinds.push('plusOne', 'plusOne')
  const kind = pick(kinds, `defi-k:${date}`)
  if (kind === 'plusOne') {
    const ex = pick(mains, `defi-e:${date}`).exercise
    return { date, kind, exerciseId: ex.id, label: `+1 rep sur la dernière série au ${ex.name.toLowerCase()} (par rapport à la dernière fois)` }
  }
  if (kind === 'combo8') return { date, kind, label: 'Combo ×8 pendant le match' }
  return { date, kind, label: 'Toutes les séries de cou validées' }
}

/** Le défi est-il réussi par ce match ? */
export function challengeDone(history: History, c: Challenge, m: MatchLike): boolean {
  if (c.kind === 'combo8') return combo({ busy: m.busy, exercises: m.exercises }).max >= 8
  if (c.kind === 'neck') {
    if (m.busy) return false
    const plan = buildSession(m.type, effectiveWeek(history.profile.programStart, m.date), false).filter((p) => p.exercise.role === 'neck')
    return plan.length > 0 && plan.every((p) => (done(m.exercises.find((e) => e.exerciseId === p.exercise.id)?.sets ?? []).length >= p.sets))
  }
  const id = c.exerciseId!
  const prev = exerciseHistory(history, id).filter((s) => s.date < c.date).at(-1)
  const log = m.exercises.find((e) => e.exerciseId === id && !e.alternative)
  if (!prev || !log) return false
  const mine = done(log.sets)
  const last = mine.at(-1)
  const ref = prev.sets.at(-1)
  return !!last && !!ref && last.weightKg >= ref.weightKg && last.reps >= ref.reps + 1
}

// ---------------------------------------------------------------------------
// Raccourcis pour l'interface
// ---------------------------------------------------------------------------

/** Le match en cours, réduit à ses séries validées. */
export function activeAsMatch(a: ActiveWorkout, date: ISODate): MatchLike {
  return { date, type: a.type, busy: a.busy, exercises: a.exercises.map((e) => ({ exerciseId: e.exerciseId, alternative: e.alternative, sets: e.sets.filter((s) => s.done) })) }
}

/** Objectifs d'un match terminé, évalués sur l'historique d'avant lui. */
export function objectivesOf(data: AppData, w: WorkoutLog): Objective[] {
  const before = { ...data, workouts: data.workouts.filter((x) => x.finishedAt < w.finishedAt) }
  return evaluateObjectives(before, w)
}

