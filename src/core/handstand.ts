/**
 * Handstand : 5 étapes, chacune avec un objectif chronométré.
 * Quand une séance atteint l'objectif, l'app propose de valider l'étape
 * (Tom confirme : c'est lui qui juge si la tenue était propre).
 */
import { weekStart } from './dates'
import type { AppData, HandstandLog, ISODate } from './types'

export interface Stage {
  id: number
  name: string
  /** Description de la position. */
  how: string
  /** Objectif : `count` tenues d'au moins `seconds` secondes dans une même séance. */
  goal: { count: number; seconds: number }
  goalLabel: string
  /** Erreurs fréquentes à éviter. */
  tip: string
}

export const STAGES: Stage[] = [
  {
    id: 1, name: 'Pike hold', how: 'Pieds sur une chaise ou un lit, hanches au-dessus des épaules, bras tendus.',
    goal: { count: 3, seconds: 30 }, goalLabel: '3 tenues de 30 s',
    tip: 'Pousse le sol, épaules aux oreilles. Regarde entre tes mains.',
  },
  {
    id: 2, name: 'Ventre face au mur', how: 'Monte en marchant les pieds au mur, mains à 20 cm du mur, corps aligné.',
    goal: { count: 3, seconds: 45 }, goalLabel: '3 tenues de 45 s',
    tip: 'Serre fessiers et abdos : un corps « banane » fatigue les épaules.',
  },
  {
    id: 3, name: 'Kick dos au mur', how: 'Lance-toi d’une jambe, les talons viennent toucher le mur.',
    goal: { count: 2, seconds: 60 }, goalLabel: '2 tenues de 60 s',
    tip: 'Un kick doux et contrôlé vaut mieux qu’un kick violent.',
  },
  {
    id: 4, name: 'Décoller du mur', how: 'Dos au mur, décolle un talon puis l’autre et cherche l’équilibre.',
    goal: { count: 3, seconds: 5 }, goalLabel: '3 équilibres de 5 s sans le mur',
    tip: 'Corrige avec les doigts : appuie pour revenir, relâche pour avancer.',
  },
  {
    id: 5, name: 'Équilibre libre', how: 'Au milieu de la pièce, kick-up et tenue sans appui.',
    goal: { count: 1, seconds: 30 }, goalLabel: '1 équilibre libre de 30 s',
    tip: 'Apprends aussi à sortir en roulade ou en pivot : la peur disparaît.',
  },
]

/** Séances de handstand visées par semaine. */
export const HANDSTAND_WEEK = { min: 3, max: 5 }

/** Plus haute étape validée (0 si aucune). */
export function highestValidated(data: Pick<AppData, 'stages'>): number {
  return Math.max(0, ...data.stages.map((s) => s.stage))
}

/** Étape en cours de travail (1 à 5). Au-delà de 5 : maîtrise, on reste sur 5. */
export function currentStage(data: Pick<AppData, 'stages'>): number {
  return Math.min(highestValidated(data) + 1, STAGES.length)
}

export function isMastered(data: Pick<AppData, 'stages'>): boolean {
  return highestValidated(data) >= STAGES.length
}

/** La séance atteint-elle l'objectif de son étape ? */
export function meetsGoal(log: Pick<HandstandLog, 'stage' | 'holds'>): boolean {
  const stage = STAGES[log.stage - 1]
  if (!stage) return false
  return log.holds.filter((h) => h >= stage.goal.seconds).length >= stage.goal.count
}

/** L'objectif de l'étape en cours est atteint mais pas encore validé. */
export function readyToValidate(data: Pick<AppData, 'stages' | 'handstand'>): boolean {
  const stage = currentStage(data)
  if (highestValidated(data) >= stage) return false
  return data.handstand.some((h) => h.stage === stage && meetsGoal(h))
}

/** Meilleure tenue enregistrée pour une étape (secondes). */
export function bestHold(data: Pick<AppData, 'handstand'>, stage: number): number {
  return Math.max(0, ...data.handstand.filter((h) => h.stage === stage).flatMap((h) => h.holds))
}

/** Nombre de jours de handstand cette semaine. */
export function handstandDaysThisWeek(data: Pick<AppData, 'handstand'>, date: ISODate): number {
  const ws = weekStart(date)
  return new Set(data.handstand.filter((h) => weekStart(h.date) === ws).map((h) => h.date)).size
}

/** Formatage d'une durée en secondes : "1:05" ou "42 s". */
export function fmtSeconds(s: number): string {
  const sec = Math.round(s)
  if (sec < 60) return `${sec} s`
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}
