/**
 * Planificateur : place les 3 séances de la semaine dans les créneaux
 * libres, avec au moins un jour de repos entre deux séances.
 *
 * Il sert aussi à rattraper une séance ratée : on replanifie simplement
 * le reste de la semaine à partir d'aujourd'hui, avec ce qui reste à faire.
 */
import { addDays, diffDays, weekDays, weekStart } from './dates'
import { nextSessionType } from './progression'
import { SESSIONS_PER_WEEK } from './streak'
import type { AppData, DayAvailability, ISODate, PlannedSession, SessionType, Slot, WeekSchedule } from './types'

export const SLOTS: Slot[] = ['matin', 'aprem', 'soir']
export const SLOT_LABEL: Record<Slot, string> = { matin: 'Matin', aprem: 'Après-midi', soir: 'Soir' }
/** Heure à partir de laquelle le créneau est passé. */
const SLOT_END: Record<Slot, number> = { matin: 12, aprem: 18, soir: 22 }

export const emptyWeek = (): DayAvailability[] =>
  Array.from({ length: 7 }, () => ({ matin: false, aprem: false, soir: false }))

export function emptySchedule(monday: ISODate): WeekSchedule {
  return { weekStart: monday, busy: emptyWeek(), heavyWeek: false, planned: [] }
}

export interface PlanInput {
  weekStart: ISODate
  busy: DayAvailability[]
  /** Dates où une séance a déjà été faite (toutes semaines confondues). */
  doneDates: ISODate[]
  /** Premier jour planifiable (aujourd'hui). */
  from: ISODate
  /** Heure actuelle, pour exclure les créneaux déjà passés aujourd'hui. */
  nowHour: number
  defaultDays: number[]
  preferredSlot: Slot
}

export interface PlanResult {
  /** Séances proposées. */
  sessions: PlannedSession[]
  /** Séances qu'on n'a pas pu caser en respectant le jour de repos. */
  missing: number
  /** Si `missing` > 0 : variante qui accepte deux jours d'affilée. */
  backToBack: PlannedSession[] | null
  /** Séances déjà faites cette semaine. */
  done: number
}

/** Créneaux libres d'un jour, dans l'ordre de préférence. */
function freeSlots(day: DayAvailability, date: ISODate, input: PlanInput): Slot[] {
  const order: Slot[] = [input.preferredSlot, ...(['soir', 'aprem', 'matin'] as Slot[]).filter((s) => s !== input.preferredSlot)]
  return order.filter((s) => !day[s] && !(date === input.from && input.nowHour >= SLOT_END[s]))
}

/** Toutes les combinaisons de k éléments parmi une liste. */
function combinations<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]]
  if (items.length < k) return []
  const [first, ...rest] = items
  return [...combinations(rest, k - 1).map((c) => [first, ...c]), ...combinations(rest, k)]
}

export function planWeek(input: PlanInput): PlanResult {
  const days = weekDays(input.weekStart)
  const end = days[6]
  const doneThisWeek = input.doneDates.filter((d) => d >= input.weekStart && d <= end)
  const done = new Set(doneThisWeek).size
  const need = Math.max(SESSIONS_PER_WEEK - done, 0)

  const candidates = days
    .map((date, i) => ({ date, i, slots: freeSlots(input.busy[i], date, input) }))
    .filter((c) => c.date >= input.from && !input.doneDates.includes(c.date) && c.slots.length > 0)

  // Séances déjà faites autour de la semaine (pour respecter le repos le lundi aussi).
  const anchors = input.doneDates.filter((d) => Math.abs(diffDays(input.weekStart, d)) <= 14)

  const best = (k: number, allowAdjacent: boolean) => {
    let winner: { score: number; combo: typeof candidates } | null = null
    for (const combo of combinations(candidates, k)) {
      const dates = [...combo.map((c) => c.date), ...anchors].sort()
      const minGap = Math.min(...dates.slice(1).map((d, j) => diffDays(dates[j], d)), 7)
      if (!allowAdjacent && minGap < 2) continue
      let score = minGap * 1.5
      // En cours de semaine (séance ratée, planning tardif) : la première séance
      // doit avoir lieu le plus tôt possible, plutôt que d'attendre les jours habituels.
      if (input.from > input.weekStart && combo.length) score -= diffDays(input.from, combo[0].date) * 10
      for (const c of combo) {
        if (input.defaultDays.includes(c.i)) score += 3
        if (c.slots[0] === input.preferredSlot) score += 2
        score -= c.i * 0.05 // à égalité, mieux vaut ne pas tout repousser au week-end
      }
      if (!winner || score > winner.score) winner = { score, combo }
    }
    return winner?.combo.map((c) => ({ date: c.date, slot: c.slots[0] })) ?? null
  }

  for (let k = need; k >= 0; k--) {
    const sessions = best(k, false)
    if (sessions) {
      const missing = need - k
      return {
        sessions,
        missing,
        backToBack: missing > 0 ? best(need, true) : null,
        done,
      }
    }
  }
  return { sessions: [], missing: need, backToBack: null, done }
}

/** Planifie (ou replanifie) la semaine d'une date donnée à partir des données de l'app. */
export function planFromData(data: Pick<AppData, 'schedules' | 'workouts' | 'profile'>, now: Date, from: ISODate): PlanResult {
  const monday = weekStart(from)
  const schedule = data.schedules[monday] ?? emptySchedule(monday)
  return planWeek({
    weekStart: monday,
    busy: schedule.busy,
    doneDates: data.workouts.map((w) => w.date),
    from,
    nowHour: now.getHours(),
    defaultDays: data.profile.defaultDays,
    preferredSlot: data.profile.preferredSlot,
  })
}

/**
 * Séances planifiées passées sans séance réalisée ce jour-là.
 * On ne compte comme « ratée » qu'une séance prévue AVANT aujourd'hui.
 */
export function missedSessions(schedule: WeekSchedule | undefined, workouts: Pick<AppData, 'workouts'>['workouts'], today: ISODate): PlannedSession[] {
  if (!schedule) return []
  const done = new Set(workouts.map((w) => w.date))
  return schedule.planned.filter((p) => p.date < today && !done.has(p.date))
}

/** Type (A/B) de chaque séance planifiée, en continuant l'alternance. */
export function assignTypes(sessions: PlannedSession[], workouts: AppData['workouts']): (PlannedSession & { type: SessionType })[] {
  let next = nextSessionType(workouts)
  return [...sessions].sort((a, b) => a.date.localeCompare(b.date)).map((s) => {
    const type = next
    next = next === 'A' ? 'B' : 'A'
    return { ...s, type }
  })
}

/** Prochaine séance planifiée à partir d'aujourd'hui (incluse). */
export function nextPlanned(schedule: WeekSchedule | undefined, today: ISODate, workouts: AppData['workouts']): PlannedSession | undefined {
  const done = new Set(workouts.map((w) => w.date))
  return schedule?.planned.filter((p) => p.date >= today && !done.has(p.date)).sort((a, b) => a.date.localeCompare(b.date))[0]
}

/** Raccourci pour avancer d'une semaine. */
export const nextWeek = (monday: ISODate) => addDays(monday, 7)
