/**
 * Apparence de l'avatar, calculée à partir des faits (jamais stockée).
 *
 * - masse  : moyenne de poids de la semaine, de 55 à 62 kg (au-delà : léger bonus)
 * - force  : hausse du 1RM estimé des exercices principaux depuis leur 1re séance
 * - cou    : même calcul sur le cou et les shrugs
 * - aura   : palier de rang
 * - humeur : série en cours (jamais « las » pour une semaine couverte par un bouclier)
 */
import { addDays, weekStart } from '../core/dates'
import { eloState } from '../core/elo'
import { EXERCISES } from '../core/program'
import { exerciseHistory } from '../core/progression'
import { regularity } from '../core/streak'
import type { AppData, ISODate } from '../core/types'
import { currentWeight } from '../core/weight'
import { TIERS } from '../core/xp'

export type Mood = 'fier' | 'calme' | 'las'

export interface Look {
  /** 0 au poids de départ, 1 à l'objectif (jusqu'à 1,2 au-delà). */
  mass: number
  /** 0 → 1 : progression de force sur les exercices principaux. */
  strength: number
  /** 0 → 1 : progression du cou et des trapèzes. */
  neck: number
  /** 0 → 1 : palier de rang (Fer III → Arétè). */
  aura: number
  /** Rang (0 = Fer … 7 = Arétè), pour la couleur des yeux et des flammes. */
  rank: number
  mood: Mood
}

/** L'avatar du tout premier jour : point de départ de « Avant / Maintenant ». */
export const FIRST_LOOK: Look = { mass: 0, strength: 0, neck: 0, aura: 0, rank: 0, mood: 'calme' }

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

/** Hausse moyenne du 1RM estimé (meilleure séance / première séance), normalisée. */
function gain(data: Pick<AppData, 'workouts' | 'weights' | 'profile'>, ids: string[], full: number): number {
  if (!ids.length) return 0
  let sum = 0
  for (const id of ids) {
    const h = exerciseHistory(data, id)
    if (h.length < 2 || h[0].best1RM <= 0) continue
    const best = Math.max(...h.map((s) => s.best1RM))
    sum += clamp((best / h[0].best1RM - 1) / full)
  }
  return sum / ids.length
}

const MAIN = Object.values(EXERCISES).filter((e) => e.role === 'main').map((e) => e.id)
const NECK = Object.values(EXERCISES).filter((e) => e.role === 'neck').map((e) => e.id)

export function computeLook(data: AppData, date: ISODate): Look {
  const { startWeightKg: start, goalWeightKg: goal } = data.profile
  const kg = currentWeight(data.weights, start)
  const mass = goal > start ? clamp((kg - start) / (goal - start), 0, 1.2) : 0
  const tier = eloState(data, date).tier
  const reg = regularity(data, date)
  const lastWeek = reg.weeks.find((w) => w.weekStart === addDays(weekStart(date), -7))
  const mood: Mood = reg.current >= 2 ? 'fier' : lastWeek?.status === 'missed' && data.workouts.length > 0 ? 'las' : 'calme'
  return {
    mass,
    strength: gain(data, MAIN, 0.5),
    neck: gain(data, NECK, 0.6),
    aura: tier.index / (TIERS.length - 1),
    rank: tier.rankIndex,
    mood,
  }
}
