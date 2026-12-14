/**
 * Choix des phrases affichées :
 * - phrase du jour : nouvelle à chaque ouverture (au plus une fois toutes les
 *   3 heures, pour ne pas épuiser la liste), sans répétition avant d'avoir
 *   fait le tour, dans un ordre mélangé ;
 * - phrase de situation : selon ce qui vient de se passer (séance validée,
 *   séance ratée, retour après une absence, record…).
 */
import { addDays, diffDays, today as todayISO, weekStart } from './dates'
import { missedSessions } from './planner'
import { isDeload, recordsOfWorkout } from './progression'
import type { AppData, ISODate, QuoteRotation } from './types'
import { weeklyDeltas } from './weight'
import { ALL_QUOTES, QUOTES_BY_ID, type Quote, type QuoteContext } from '../data/quotes'

const REOPEN_DELAY = 3 * 3600_000

/** Mélange déterministe (Fisher-Yates avec une graine). */
export function shuffle<T>(items: T[], seed: number): T[] {
  const out = [...items]
  let s = seed || 1
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296
    const j = Math.floor((s / 4294967296) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const poolOf = (ctx: QuoteContext) => ALL_QUOTES.filter((x) => x.contexts.includes(ctx))

/**
 * Phrase du jour. Renvoie la phrase et le nouvel état de rotation.
 * Si de nouvelles phrases ont été ajoutées à l'app, elles sont intégrées
 * à la fin du tour en cours.
 */
export function dailyQuote(rotation: QuoteRotation, now: number): { quote: Quote; rotation: QuoteRotation } {
  const daily = poolOf('daily').map((x) => x.id)
  let { order, index } = rotation
  order = order.filter((id) => QUOTES_BY_ID[id]?.contexts.includes('daily'))
  const missing = daily.filter((id) => !order.includes(id))
  if (order.length === 0) {
    order = shuffle(daily, now % 100000)
    index = 0
  } else if (missing.length) {
    order = [...order, ...shuffle(missing, now % 100000)]
  }

  const shouldAdvance = rotation.lastAdvance > 0 && now - rotation.lastAdvance >= REOPEN_DELAY
  let lastAdvance = rotation.lastAdvance || now
  if (shouldAdvance) {
    index++
    lastAdvance = now
    if (index >= order.length) {
      // Tour complet : nouveau mélange, en évitant de répéter la dernière phrase vue.
      const last = order[order.length - 1]
      order = shuffle(daily, now % 100000)
      if (order[0] === last) order.push(order.shift()!)
      index = 0
    }
  }
  index = Math.min(index, order.length - 1)
  return {
    quote: QUOTES_BY_ID[order[index]],
    rotation: { ...rotation, order, index, lastAdvance },
  }
}

/** Phrase suivante pour un contexte, sans répétition avant d'avoir fait le tour. */
export function contextualQuote(rotation: QuoteRotation, ctx: QuoteContext): { quote: Quote; rotation: QuoteRotation } {
  const specific = poolOf(ctx)
  const pool = specific.length ? specific : poolOf('daily')
  const i = rotation.contextual[ctx] ?? 0
  return {
    quote: pool[i % pool.length],
    rotation: { ...rotation, contextual: { ...rotation.contextual, [ctx]: (i + 1) % pool.length } },
  }
}

// ---------------------------------------------------------------------------
// Situation actuelle
// ---------------------------------------------------------------------------

export interface Situation {
  context: QuoteContext
  /** Titre court affiché au-dessus de la phrase. */
  headline: string
}

/**
 * Situation la plus importante du moment, par ordre de priorité.
 * `previousOpen` = horodatage de l'ouverture PRÉCÉDENTE de l'app.
 */
export function currentSituation(
  data: Pick<AppData, 'workouts' | 'weights' | 'profile' | 'schedules'>,
  now: Date,
  previousOpen: number,
): Situation {
  const today: ISODate = todayISO(now)
  const todays = data.workouts.filter((w) => w.date === today)

  if (todays.some((w) => recordsOfWorkout(data, w.id).length > 0)) {
    return { context: 'record', headline: 'Record battu aujourd’hui' }
  }
  if (todays.length > 0) return { context: 'workoutDone', headline: 'Séance faite aujourd’hui' }

  if (previousOpen > 0 && diffDays(todayISO(new Date(previousOpen)), today) >= 3) {
    return { context: 'absent', headline: 'Bon retour dans l’arène' }
  }

  const schedule = data.schedules[weekStart(today)]
  if (missedSessions(schedule, data.workouts, today).length > 0) {
    return { context: 'missed', headline: 'Une séance a glissé, on réorganise' }
  }

  // Poids : uniquement sur des semaines terminées.
  const deltas = weeklyDeltas(data.weights.filter((w) => weekStart(w.date) < weekStart(today)))
  const last = deltas[deltas.length - 1]
  if (last && last.weekStart === weekStart(addDays(today, -7))) {
    if (last.perWeek >= 0.2) return { context: 'weightUp', headline: 'La balance monte' }
    const prev = deltas[deltas.length - 2]
    if (prev && last.perWeek < 0.1 && prev.perWeek < 0.1) return { context: 'weightFlat', headline: 'Plateau sur la balance' }
  }

  if (isDeload(data.profile.programStart, today)) return { context: 'deload', headline: 'Semaine de décharge' }
  if (schedule?.heavyWeek) return { context: 'busyWeek', headline: 'Semaine chargée' }
  return { context: 'daily', headline: 'Phrase du jour' }
}
