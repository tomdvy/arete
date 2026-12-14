/**
 * Poids et nutrition : moyennes hebdomadaires, rythme de prise,
 * conseils caloriques automatiques et alerte « parle à ton médecin ».
 *
 * On raisonne toujours sur des MOYENNES de semaine : une pesée isolée
 * varie de ±1 kg selon l'eau et le contenu digestif, elle ne veut rien dire.
 */
import { addDays, diffDays, weekStart } from './dates'
import type { AppData, ISODate, WeightEntry } from './types'

export const IDEAL_RATE = { min: 0.3, max: 0.5 } // kg par semaine
export const WEIGH_INS_PER_WEEK = 3

export interface WeekAverage {
  weekStart: ISODate
  avg: number
  count: number
}

/** Moyenne par semaine (lundi → dimanche), dans l'ordre chronologique. */
export function weeklyAverages(weights: WeightEntry[]): WeekAverage[] {
  const map = new Map<ISODate, number[]>()
  for (const w of weights) {
    const k = weekStart(w.date)
    map.set(k, [...(map.get(k) ?? []), w.kg])
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, list]) => ({
      weekStart,
      avg: round2(list.reduce((s, x) => s + x, 0) / list.length),
      count: list.length,
    }))
}

export interface WeeklyDelta {
  weekStart: ISODate
  /** Variation par semaine par rapport à la semaine mesurée précédente. */
  perWeek: number
}

/**
 * Variations entre semaines CONSÉCUTIVES mesurées. Si une semaine n'a
 * pas de pesée, la variation est divisée par le nombre de semaines écoulées.
 */
export function weeklyDeltas(weights: WeightEntry[]): WeeklyDelta[] {
  const avgs = weeklyAverages(weights)
  const out: WeeklyDelta[] = []
  for (let i = 1; i < avgs.length; i++) {
    const weeks = diffDays(avgs[i - 1].weekStart, avgs[i].weekStart) / 7
    out.push({ weekStart: avgs[i].weekStart, perWeek: round2((avgs[i].avg - avgs[i - 1].avg) / weeks) })
  }
  return out
}

// ---------------------------------------------------------------------------
// Conseils caloriques
// ---------------------------------------------------------------------------

export interface CalorieAdvice {
  id: string
  delta: number
  title: string
  message: string
}

/**
 * Règles (appliquées uniquement sur des semaines TERMINÉES) :
 * - moins de 0,2 kg/semaine pendant 2 semaines → +200 kcal/jour ;
 * - plus de 0,5 kg/semaine → −150 kcal/jour.
 *   Exception : les 2 premières semaines de suivi, où la prise rapide vient
 *   surtout de l'eau et du glycogène (normal en reprise de musculation).
 * Pas de nouveau conseil dans les 14 jours qui suivent un changement de calories,
 * le temps que le corps réagisse.
 */
export function calorieAdvice(data: Pick<AppData, 'weights' | 'calories'>, date: ISODate): CalorieAdvice | null {
  const currentWeek = weekStart(date)
  const deltas = weeklyDeltas(data.weights.filter((w) => weekStart(w.date) < currentWeek))
  if (deltas.length === 0) return null

  const lastChange = data.calories[data.calories.length - 1]
  if (lastChange && diffDays(lastChange.date, date) < 14) return null

  const [prev, last] = deltas.slice(-2)
  const firstWeek = weeklyAverages(data.weights)[0]?.weekStart
  const trackedWeeks = firstWeek ? diffDays(firstWeek, currentWeek) / 7 : 0

  if (last && prev && last.perWeek < 0.2 && prev.perWeek < 0.2) {
    return {
      id: `kcal+200-${last.weekStart}`,
      delta: 200,
      title: 'Ajoute 200 kcal par jour',
      message: `Deux semaines sous 0,2 kg (${fmtRate(prev.perWeek)} puis ${fmtRate(last.perWeek)}). Un verre de lait entier et une poignée d’amandes en plus suffisent.`,
    }
  }
  const latest = last ?? prev
  if (latest && latest.perWeek > IDEAL_RATE.max && trackedWeeks > 2) {
    return {
      id: `kcal-150-${latest.weekStart}`,
      delta: -150,
      title: 'Retire 150 kcal par jour',
      message: `Tu as pris ${fmtRate(latest.perWeek)} cette semaine : un peu trop vite, une partie risque d’être du gras. Retire l’équivalent d’une cuillère d’huile ou d’un dessert.`,
    }
  }
  return null
}

/** Objectif calorique actuel (dernier changement, sinon valeur du profil). */
export function currentKcal(data: Pick<AppData, 'calories' | 'profile'>): number {
  return data.calories[data.calories.length - 1]?.kcal ?? data.profile.kcalTarget
}

// ---------------------------------------------------------------------------
// Alerte santé
// ---------------------------------------------------------------------------

/**
 * Après au moins 4 semaines de suivi, si la moyenne des 2 dernières semaines
 * n'a pas dépassé de 0,3 kg celle des 2 premières → message doux qui conseille
 * de revoir son médecin. Après une maladie, une prise de poids impossible
 * malgré un surplus calorique mérite toujours un avis médical.
 */
export function medicalAlert(weights: WeightEntry[], date: ISODate): boolean {
  const avgs = weeklyAverages(weights.filter((w) => w.date <= date))
  if (avgs.length < 3) return false
  if (diffDays(avgs[0].weekStart, weekStart(date)) < 28) return false
  const mean = (xs: WeekAverage[]) => xs.reduce((s, x) => s + x.avg, 0) / xs.length
  return mean(avgs.slice(-2)) - mean(avgs.slice(0, 2)) < 0.3
}

// ---------------------------------------------------------------------------
// Objectif et projection
// ---------------------------------------------------------------------------

/** Poids de référence actuel : moyenne de la dernière semaine mesurée. */
export function currentWeight(weights: WeightEntry[], fallback: number): number {
  const avgs = weeklyAverages(weights)
  return avgs[avgs.length - 1]?.avg ?? fallback
}

/** Pourcentage de l'objectif atteint (0 à 100). */
export function goalProgress(current: number, start: number, goal: number): number {
  if (goal === start) return 100
  return Math.round(Math.min(Math.max((current - start) / (goal - start), 0), 1) * 100)
}

/**
 * Zone de rythme idéal à dessiner sur le graphique : pour chaque semaine
 * depuis le début, poids minimal (0,3 kg/sem) et maximal (0,5 kg/sem),
 * plafonnés à l'objectif.
 */
export function idealZone(startDate: ISODate, startKg: number, goalKg: number, weeks: number) {
  return Array.from({ length: weeks + 1 }, (_, i) => ({
    date: addDays(weekStart(startDate), i * 7),
    low: Math.min(round2(startKg + i * IDEAL_RATE.min), goalKg),
    high: Math.min(round2(startKg + i * IDEAL_RATE.max), goalKg),
  }))
}

/** Nombre de semaines estimé pour atteindre l'objectif au rythme récent (ou 0,4 kg/sem par défaut). */
export function weeksToGoal(weights: WeightEntry[], startKg: number, goalKg: number): number | null {
  const current = currentWeight(weights, startKg)
  if (current >= goalKg) return 0
  const recent = weeklyDeltas(weights).slice(-3)
  const rate = recent.length >= 2 ? recent.reduce((s, d) => s + d.perWeek, 0) / recent.length : 0.4
  if (rate <= 0.05) return null
  return Math.ceil((goalKg - current) / rate)
}

/** Nombre de pesées de la semaine en cours. */
export function weighInsThisWeek(weights: WeightEntry[], date: ISODate): number {
  const ws = weekStart(date)
  return weights.filter((w) => weekStart(w.date) === ws).length
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function fmtRate(kgPerWeek: number): string {
  const sign = kgPerWeek > 0 ? '+' : ''
  return `${sign}${kgPerWeek.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg/sem`
}
