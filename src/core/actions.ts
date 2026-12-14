/**
 * Actions : chaque fonction prend les données actuelles et renvoie de
 * nouvelles données (jamais de modification en place). Le store Zustand
 * ne fait qu'appeler ces fonctions → toute la logique est testable sans React.
 */
import { earnedBadges } from './badges'
import { today as todayISO, weekStart } from './dates'
import { buildSession } from './program'
import { effectiveWeek, isDeload, lastPerformance, prefillSets, recordsOfWorkout, type PersonalRecord } from './progression'
import type { ActiveSet, ActiveWorkout, AppData, DailyChecklist, ISODate, PlannedSession, Profile, SessionType, Settings, WeekSchedule, WorkoutLog } from './types'
import { emptySchedule, planFromData } from './planner'
import { eloState, type EloSnap } from './elo'
import { computeXP, type Tier } from './xp'

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

// ---------------------------------------------------------------------------
// Séance en cours
// ---------------------------------------------------------------------------

/** Démarre une séance avec les séries préremplies (dernière perf + suggestion). */
export function startWorkout(data: AppData, type: SessionType, busy: boolean, now: Date): AppData {
  const date = todayISO(now)
  const week = effectiveWeek(data.profile.programStart, date)
  const deload = isDeload(data.profile.programStart, date)
  const active: ActiveWorkout = {
    type,
    busy,
    startedAt: now.getTime(),
    current: 0,
    restEndsAt: null,
    exercises: buildSession(type, week, busy).map(({ exercise, sets }) => ({
      exerciseId: exercise.id,
      sets: prefillSets(lastPerformance(data, exercise.id)?.sets, exercise, sets, deload).map((s) => ({ ...s, done: false })),
    })),
  }
  return { ...data, active }
}

function withActive(data: AppData, fn: (a: ActiveWorkout) => ActiveWorkout): AppData {
  return data.active ? { ...data, active: fn(data.active) } : data
}

export function updateSet(data: AppData, exIndex: number, setIndex: number, patch: Partial<ActiveSet>): AppData {
  return withActive(data, (a) => ({
    ...a,
    exercises: a.exercises.map((ex, i) => i !== exIndex ? ex : {
      ...ex,
      sets: ex.sets.map((s, j) => (j === setIndex ? sanitizeSet({ ...s, ...patch }) : s)),
    }),
  }))
}

function sanitizeSet(s: ActiveSet): ActiveSet {
  return {
    weightKg: Math.max(0, Math.round(s.weightKg * 4) / 4),
    reps: Math.max(0, Math.min(100, Math.round(s.reps))),
    done: s.done,
    ...(s.done && s.at ? { at: s.at } : {}),
  }
}

/** Valide (ou dé-valide) une série ; `now` horodate la validation (combo du match). */
export function toggleSetDone(data: AppData, exIndex: number, setIndex: number, now?: number): AppData {
  const s = data.active?.exercises[exIndex]?.sets[setIndex]
  return s ? updateSet(data, exIndex, setIndex, { done: !s.done, at: !s.done ? now : undefined }) : data
}

export function addSet(data: AppData, exIndex: number): AppData {
  return withActive(data, (a) => ({
    ...a,
    exercises: a.exercises.map((ex, i) => i !== exIndex ? ex : {
      ...ex,
      sets: [...ex.sets, { ...(ex.sets[ex.sets.length - 1] ?? { weightKg: 0, reps: 0 }), done: false }],
    }),
  }))
}

export function removeSet(data: AppData, exIndex: number): AppData {
  return withActive(data, (a) => ({
    ...a,
    exercises: a.exercises.map((ex, i) => i !== exIndex || ex.sets.length <= 1 ? ex : { ...ex, sets: ex.sets.slice(0, -1) }),
  }))
}

/** Remplace un exercice par une alternative (ou revient à l'original avec `undefined`). */
export function setAlternative(data: AppData, exIndex: number, alternative: string | undefined): AppData {
  return withActive(data, (a) => ({
    ...a,
    exercises: a.exercises.map((ex, i) => (i === exIndex ? { ...ex, alternative } : ex)),
  }))
}

export function goToExercise(data: AppData, index: number): AppData {
  return withActive(data, (a) => ({ ...a, current: Math.max(0, Math.min(index, a.exercises.length - 1)) }))
}

export function startRest(data: AppData, seconds: number, now: number): AppData {
  return withActive(data, (a) => ({ ...a, restEndsAt: now + seconds * 1000 }))
}

export function stopRest(data: AppData): AppData {
  return withActive(data, (a) => ({ ...a, restEndsAt: null }))
}

export function cancelWorkout(data: AppData): AppData {
  return { ...data, active: null }
}

export interface WorkoutResult {
  workoutId: string
  /** Le match enregistré (pour l'écran de fin de match). */
  workout: WorkoutLog
  xp: number
  records: PersonalRecord[]
  newBadges: string[]
  rankBefore: Tier
  rankAfter: Tier
  /** Classement avant / après la séance (PR, division). */
  eloBefore: EloSnap
  eloAfter: EloSnap
}

/**
 * Termine la séance : ne garde que les séries VALIDÉES avec des répétitions,
 * calcule l'XP gagnée, les records, les badges et le changement de rang.
 */
export function finishWorkout(data: AppData, now: Date): { data: AppData; result: WorkoutResult | null } {
  const a = data.active
  if (!a) return { data, result: null }
  const exercises = a.exercises
    .map((ex) => ({
      exerciseId: ex.exerciseId,
      ...(ex.alternative ? { alternative: ex.alternative } : {}),
      sets: ex.sets.filter((s) => s.done && s.reps > 0).map(({ weightKg, reps, at }) => ({ weightKg, reps, ...(at ? { at } : {}) })),
    }))
    .filter((ex) => ex.sets.length > 0)
  if (exercises.length === 0) return { data: { ...data, active: null }, result: null }

  const date = todayISO(now)
  const before = eloState(data, date)

  const workout = { id: uid(), date, type: a.type, busy: a.busy, startedAt: a.startedAt, finishedAt: now.getTime(), exercises }
  let next: AppData = { ...data, active: null, workouts: [...data.workouts, workout] }
  const newBadges = earnedBadges(next, date).filter((id) => !next.badges[id])
  next = unlockBadges(next, newBadges, date)

  const after = eloState(next, date)
  return {
    data: next,
    result: {
      workoutId: workout.id,
      workout,
      xp: computeXP(next, date).byWorkout[workout.id] ?? 0,
      records: recordsOfWorkout(next, workout.id),
      newBadges,
      rankBefore: before.tier,
      rankAfter: after.tier,
      eloBefore: before.current,
      eloAfter: after.current,
    },
  }
}

export function deleteWorkout(data: AppData, id: string): AppData {
  return { ...data, workouts: data.workouts.filter((w) => w.id !== id) }
}

// ---------------------------------------------------------------------------
// Poids, nutrition
// ---------------------------------------------------------------------------

/** Une pesée par jour : une nouvelle saisie le même jour remplace l'ancienne. */
export function addWeight(data: AppData, kg: number, date: ISODate): AppData {
  const clean = Math.round(kg * 10) / 10
  if (!(clean > 20 && clean < 250)) return data
  const weights = [...data.weights.filter((w) => w.date !== date), { date, kg: clean }].sort((a, b) => a.date.localeCompare(b.date))
  return { ...data, weights }
}

export function deleteWeight(data: AppData, date: ISODate): AppData {
  return { ...data, weights: data.weights.filter((w) => w.date !== date) }
}

export function toggleCheck(data: AppData, date: ISODate, key: keyof DailyChecklist): AppData {
  const current = data.checklist[date] ?? { protein: false, shake: false, sleep: false }
  return { ...data, checklist: { ...data.checklist, [date]: { ...current, [key]: !current[key] } } }
}

/** Applique un changement d'objectif calorique (conseil accepté ou réglage manuel). */
export function changeCalories(data: AppData, kcal: number, reason: string, date: ISODate): AppData {
  return { ...data, calories: [...data.calories, { date, kcal: Math.round(kcal), reason }] }
}

// ---------------------------------------------------------------------------
// Handstand
// ---------------------------------------------------------------------------

export function logHandstand(data: AppData, stage: number, holds: number[], minutes: number, date: ISODate): AppData {
  const clean = holds.filter((h) => h > 0).map((h) => Math.round(h * 10) / 10)
  return { ...data, handstand: [...data.handstand, { id: uid(), date, stage, holds: clean, minutes }] }
}

export function validateStage(data: AppData, stage: number, date: ISODate): AppData {
  if (data.stages.some((s) => s.stage === stage)) return data
  const next = { ...data, stages: [...data.stages, { stage, date }] }
  return unlockBadges(next, earnedBadges(next, date).filter((id) => !next.badges[id]), date)
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

export function updateSchedule(data: AppData, monday: ISODate, patch: Partial<WeekSchedule>): AppData {
  const current = data.schedules[monday] ?? emptySchedule(monday)
  return { ...data, schedules: { ...data.schedules, [monday]: { ...current, ...patch, weekStart: monday } } }
}

export function toggleBusy(data: AppData, monday: ISODate, day: number, slot: keyof WeekSchedule['busy'][number]): AppData {
  const current = data.schedules[monday] ?? emptySchedule(monday)
  const busy = current.busy.map((d, i) => (i === day ? { ...d, [slot]: !d[slot] } : d))
  return updateSchedule(data, monday, { busy })
}

export function applyPlan(data: AppData, monday: ISODate, planned: PlannedSession[]): AppData {
  return updateSchedule(data, monday, { planned })
}

/**
 * À l'ouverture : si la semaine n'a pas encore de planning, on en crée un
 * automatiquement (jours habituels, créneaux libres). Sans planning
 * enregistré, l'app ne pourrait pas repérer une séance ratée.
 */
export function ensureWeekPlan(data: AppData, now: Date): AppData {
  const date = todayISO(now)
  const monday = weekStart(date)
  if (data.schedules[monday]?.planned.length) return data
  const { sessions } = planFromData(data, now, date)
  if (sessions.length === 0) return data
  return applyPlan(data, monday, sessions)
}

/** Pose ou retire un bouclier (trêve) sur une semaine. */
export function toggleTruce(data: AppData, monday: ISODate): AppData {
  const ws = weekStart(monday)
  return {
    ...data,
    truces: data.truces.includes(ws) ? data.truces.filter((t) => t !== ws) : [...data.truces, ws].sort(),
  }
}

// ---------------------------------------------------------------------------
// Divers
// ---------------------------------------------------------------------------

export function unlockBadges(data: AppData, ids: string[], date: ISODate): AppData {
  if (ids.length === 0) return data
  const badges = { ...data.badges }
  for (const id of ids) badges[id] ??= date
  return { ...data, badges }
}

export function dismiss(data: AppData, id: string, date: ISODate): AppData {
  return { ...data, dismissed: { ...data.dismissed, [id]: date } }
}

export function updateProfile(data: AppData, patch: Partial<Profile>): AppData {
  return { ...data, profile: { ...data.profile, ...patch } }
}

export function updateSettings(data: AppData, patch: Partial<Settings>): AppData {
  return { ...data, settings: { ...data.settings, ...patch } }
}
