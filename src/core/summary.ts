/**
 * Tableau de bord : « qu'est-ce que je fais aujourd'hui ? » en une seconde,
 * résumé de la semaine et bilan du dimanche soir.
 */
import { addDays, weekday, weekStart } from './dates'
import { handstandDaysThisWeek, HANDSTAND_WEEK, currentStage, STAGES } from './handstand'
import { assignTypes, missedSessions, planFromData } from './planner'
import { buildSession, estimateMinutes, weekPlan } from './program'
import { allRecords, cyclePosition, effectiveWeek, nextSessionType } from './progression'
import { regularity, SESSIONS_PER_WEEK } from './streak'
import type { AppData, ISODate, PlannedSession, SessionType, WeekPlan } from './types'
import { currentWeight, goalProgress, weeklyAverages, weighInsThisWeek, WEIGH_INS_PER_WEEK } from './weight'
import { computeXP } from './xp'

export interface TodayWorkout {
  type: SessionType
  busy: boolean
  minutes: number
  exercises: number
  slot: PlannedSession['slot'] | null
}

export interface TodayTask {
  id: 'workout' | 'handstand' | 'weight' | 'checklist'
  label: string
  detail: string
  done: boolean
}

export interface TodayPlan {
  date: ISODate
  cycle: number
  week: number
  started: boolean
  daysUntilStart: number
  plan: WeekPlan
  /** Séance prévue aujourd'hui (null = jour de repos). */
  workout: TodayWorkout | null
  workoutDone: boolean
  /** Prochaine séance si aujourd'hui est un jour de repos. */
  nextWorkout: (PlannedSession & { type: SessionType }) | null
  /** Séances prévues mais passées sans être faites cette semaine. */
  missed: PlannedSession[]
  tasks: TodayTask[]
}

/** Séances planifiées de la semaine : celles enregistrées, sinon une proposition automatique. */
export function plannedThisWeek(data: Pick<AppData, 'schedules' | 'workouts' | 'profile'>, now: Date, date: ISODate) {
  const schedule = data.schedules[weekStart(date)]
  const doneDates = new Set(data.workouts.map((w) => w.date))
  const upcoming = schedule && schedule.planned.length
    ? schedule.planned.filter((p) => p.date >= date && !doneDates.has(p.date))
    : planFromData(data, now, date).sessions
  return assignTypes(upcoming, data.workouts)
}

export function todayPlan(data: AppData, now: Date, date: ISODate): TodayPlan {
  const pos = cyclePosition(data.profile.programStart, date)
  const week = effectiveWeek(data.profile.programStart, date)
  const plan = weekPlan(week)
  const schedule = data.schedules[weekStart(date)]
  const heavy = !!schedule?.heavyWeek
  const upcoming = plannedThisWeek(data, now, date)
  const todays = upcoming.find((p) => p.date === date)

  const doneToday = data.workouts.find((w) => w.date === date)
  const type: SessionType = doneToday?.type ?? todays?.type ?? nextSessionType(data.workouts)
  const busy = doneToday?.busy ?? heavy
  const workout: TodayWorkout | null = todays || doneToday
    ? {
        type,
        busy,
        minutes: estimateMinutes(type, week, busy),
        exercises: buildSession(type, week, busy).length,
        slot: todays?.slot ?? null,
      }
    : null

  const hsDays = handstandDaysThisWeek(data, date)
  const hsToday = data.handstand.some((h) => h.date === date)
  const weighs = weighInsThisWeek(data.weights, date)
  const weighedToday = data.weights.some((w) => w.date === date)
  const daysLeft = 7 - weekday(date)
  // Pesée conseillée : un jour de pesée habituel, ou s'il ne reste plus assez de jours.
  const weighDay = data.profile.defaultDays.includes(weekday(date)) || WEIGH_INS_PER_WEEK - weighs >= daysLeft
  const check = data.checklist[date]
  const checks = check ? [check.protein, check.shake, check.sleep].filter(Boolean).length : 0

  const tasks: TodayTask[] = []
  if (workout) {
    tasks.push({
      id: 'workout',
      label: `Séance ${workout.type}${workout.busy ? ' (version courte)' : ''}`,
      detail: `${workout.exercises} exercices · ~${workout.minutes} min`,
      done: !!doneToday,
    })
  }
  tasks.push({
    id: 'handstand',
    label: 'Handstand',
    detail: `${STAGES[currentStage(data) - 1].name} · ${hsDays}/${HANDSTAND_WEEK.min} cette semaine`,
    done: hsToday,
  })
  if (weighDay || weighedToday) {
    tasks.push({ id: 'weight', label: 'Pesée', detail: `${weighs}/${WEIGH_INS_PER_WEEK} cette semaine`, done: weighedToday })
  }
  tasks.push({ id: 'checklist', label: 'Protéines · shake · sommeil', detail: `${checks}/3`, done: checks === 3 })

  return {
    date,
    cycle: pos.cycle,
    week,
    started: pos.started,
    daysUntilStart: pos.daysUntilStart,
    plan,
    workout,
    workoutDone: !!doneToday,
    nextWorkout: workout ? null : upcoming.find((p) => p.date > date) ?? null,
    missed: missedSessions(schedule, data.workouts, date),
    tasks,
  }
}

// ---------------------------------------------------------------------------
// Résumé de la semaine
// ---------------------------------------------------------------------------

export interface WeekSummary {
  weekStart: ISODate
  sessions: number
  sessionsTarget: number
  handstandDays: number
  avgWeight: number | null
  previousAvg: number | null
  goalPercent: number
  xp: number
  records: number
}

export function weekSummary(data: AppData, date: ISODate): WeekSummary {
  const ws = weekStart(date)
  const end = addDays(ws, 6)
  const avgs = weeklyAverages(data.weights)
  const thisAvg = avgs.find((a) => a.weekStart === ws)
  const prevAvg = [...avgs].reverse().find((a) => a.weekStart < ws)
  const xp = computeXP(data, end > date ? date : end).weeks.find((w) => w.weekStart === ws)?.total ?? 0
  return {
    weekStart: ws,
    sessions: data.workouts.filter((w) => w.date >= ws && w.date <= end).length,
    sessionsTarget: SESSIONS_PER_WEEK,
    handstandDays: handstandDaysThisWeek(data, date),
    avgWeight: thisAvg?.avg ?? null,
    previousAvg: prevAvg?.avg ?? null,
    goalPercent: goalProgress(currentWeight(data.weights, data.profile.startWeightKg), data.profile.startWeightKg, data.profile.goalWeightKg),
    xp,
    records: allRecords(data).filter((r) => r.date >= ws && r.date <= end).length,
  }
}

// ---------------------------------------------------------------------------
// Bilan du dimanche soir
// ---------------------------------------------------------------------------

export interface SundayReview {
  weekStart: ISODate
  title: string
  verdict: 'accomplie' | 'presque' | 'difficile'
  lines: string[]
  /** Aperçu de la semaine suivante. */
  nextWeek: string
}

/** Le bilan est disponible le dimanche à partir de 18 h, et le lundi matin pour la semaine écoulée. */
export function reviewAvailableFor(now: Date, date: ISODate): ISODate | null {
  const wd = weekday(date)
  if (wd === 6 && now.getHours() >= 18) return weekStart(date)
  if (wd === 0 && now.getHours() < 12) return addDays(weekStart(date), -7)
  return null
}

export function sundayReview(data: AppData, weekMonday: ISODate): SundayReview {
  const sunday = addDays(weekMonday, 6)
  const s = weekSummary(data, sunday)
  const reg = regularity(data, sunday)
  const verdict = s.sessions >= SESSIONS_PER_WEEK ? 'accomplie' : s.sessions === SESSIONS_PER_WEEK - 1 ? 'presque' : 'difficile'
  const title = { accomplie: 'Semaine accomplie', presque: 'Presque complète', difficile: 'Semaine difficile' }[verdict]

  const lines: string[] = [`${s.sessions}/${SESSIONS_PER_WEEK} séances`]
  if (reg.current > 1 && verdict === 'accomplie') lines.push(`${reg.current} semaines complètes d’affilée`)
  lines.push(`${s.handstandDays} séance${s.handstandDays > 1 ? 's' : ''} de handstand`)
  if (s.avgWeight !== null) {
    const delta = s.previousAvg !== null ? s.avgWeight - s.previousAvg : null
    lines.push(`Poids moyen ${fmt(s.avgWeight)} kg${delta !== null ? ` (${delta >= 0 ? '+' : ''}${fmt(delta)} kg)` : ''}`)
  } else {
    lines.push('Aucune pesée cette semaine')
  }
  if (s.records) lines.push(`${s.records} record${s.records > 1 ? 's' : ''} battu${s.records > 1 ? 's' : ''}`)
  lines.push(`+${s.xp} XP`)

  const next = weekPlan(effectiveWeek(data.profile.programStart, addDays(weekMonday, 7)))
  const nextWeek = next.deload
    ? `Semaine ${next.week} : décharge. Moitié du volume, mêmes charges.`
    : `Semaine ${next.week} (${next.phase}) : ${next.sets.main} séries sur les gros mouvements, RIR ${next.rir}.`
  return { weekStart: weekMonday, title, verdict, lines, nextWeek }
}

const fmt = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
