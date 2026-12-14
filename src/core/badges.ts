/**
 * Badges : médailles et trophées grecs.
 * Chaque badge a une matière (bronze → argent → or → olympien) et une forme
 * qui sera rendue en 3D dans la salle des trophées.
 */
import { addDays, weekStart } from './dates'
import { highestValidated } from './handstand'
import { allRecords } from './progression'
import { regularity, SESSIONS_PER_WEEK } from './streak'
import type { AppData, ISODate } from './types'
import { currentWeight } from './weight'

export type BadgeTier = 'bronze' | 'argent' | 'or' | 'olympien'
export type BadgeShape = 'laurel' | 'wreath' | 'amphora' | 'discus' | 'torch' | 'helmet' | 'owl' | 'column'
export type BadgeFamily = 'regularite' | 'force' | 'corps' | 'handstand'

export interface BadgeContext {
  workouts: number
  busyWeeksDone: number
  bestStreak: number
  totalComplete: number
  comebacks: number
  records: number
  gainedKg: number
  goalReached: boolean
  stage: number
  checklistRun: number
}

export interface Badge {
  id: string
  name: string
  description: string
  tier: BadgeTier
  shape: BadgeShape
  family: BadgeFamily
  check: (c: BadgeContext) => boolean
  /** Progression (0 à 1) pour afficher « presque débloqué ». */
  progress: (c: BadgeContext) => number
}

const ratio = (v: number, n: number) => Math.min(Math.max(v / n, 0), 1)
const b = (
  id: string, name: string, description: string, tier: BadgeTier, shape: BadgeShape, family: BadgeFamily,
  value: (c: BadgeContext) => number, target: number,
): Badge => ({
  id, name, description, tier, shape, family,
  check: (c) => value(c) >= target,
  progress: (c) => ratio(value(c), target),
})

export const BADGES: Badge[] = [
  // ----- Régularité -----
  b('first-workout', 'Premier pas', 'Terminer ta première séance.', 'bronze', 'torch', 'regularite', (c) => c.workouts, 1),
  b('first-week', 'Semaine complète', 'Faire tes 3 séances dans une même semaine.', 'bronze', 'laurel', 'regularite', (c) => c.totalComplete, 1),
  b('streak-4', 'Un mois sans faille', '4 semaines complètes d’affilée.', 'argent', 'laurel', 'regularite', (c) => c.bestStreak, 4),
  b('weeks-12', 'Douze travaux', '12 semaines complètes au total, comme les travaux d’Héraclès.', 'argent', 'column', 'regularite', (c) => c.totalComplete, 12),
  b('streak-12', 'Le cycle parfait', '12 semaines complètes d’affilée.', 'or', 'laurel', 'regularite', (c) => c.bestStreak, 12),
  b('streak-26', 'Six mois de fer', '26 semaines complètes d’affilée.', 'or', 'wreath', 'regularite', (c) => c.bestStreak, 26),
  b('streak-52', 'Une année de légende', '52 semaines complètes d’affilée.', 'olympien', 'wreath', 'regularite', (c) => c.bestStreak, 52),
  b('busy-week', 'Dans la tempête', 'Tenir 3 séances pendant une semaine chargée.', 'bronze', 'helmet', 'regularite', (c) => c.busyWeeksDone, 1),
  b('comeback', 'Le retour d’Ulysse', 'Refaire une semaine complète juste après une semaine ratée.', 'bronze', 'owl', 'regularite', (c) => c.comebacks, 1),
  b('workouts-10', 'Dix offrandes', '10 séances terminées.', 'bronze', 'amphora', 'regularite', (c) => c.workouts, 10),
  b('workouts-50', 'Cinquante offrandes', '50 séances terminées.', 'argent', 'amphora', 'regularite', (c) => c.workouts, 50),
  b('workouts-100', 'L’hécatombe', '100 séances terminées. Les Grecs offraient cent bœufs aux dieux.', 'or', 'amphora', 'regularite', (c) => c.workouts, 100),
  b('workouts-250', 'Pilier du temple', '250 séances terminées.', 'olympien', 'column', 'regularite', (c) => c.workouts, 250),

  // ----- Force -----
  b('record-1', 'Premier record', 'Battre un record personnel.', 'bronze', 'discus', 'force', (c) => c.records, 1),
  b('record-10', 'Dix records', 'Battre 10 records personnels.', 'argent', 'discus', 'force', (c) => c.records, 10),
  b('record-50', 'Force d’Héraclès', 'Battre 50 records personnels.', 'or', 'discus', 'force', (c) => c.records, 50),

  // ----- Corps -----
  b('kg-1', 'Premier kilo', 'Prendre 1 kg (moyenne de la semaine).', 'bronze', 'laurel', 'corps', (c) => c.gainedKg, 1),
  b('kg-3', 'Trois kilos', 'Prendre 3 kg.', 'argent', 'laurel', 'corps', (c) => c.gainedKg, 3),
  b('kg-5', 'Cinq kilos', 'Prendre 5 kg.', 'or', 'laurel', 'corps', (c) => c.gainedKg, 5),
  {
    id: 'goal', name: 'Reconstruit', description: 'Atteindre ton objectif de poids.', tier: 'olympien', shape: 'wreath', family: 'corps',
    check: (c) => c.goalReached, progress: (c) => (c.goalReached ? 1 : 0),
  },
  b('checklist-7', 'Hygiène spartiate', '7 jours d’affilée avec la check-list complète.', 'argent', 'owl', 'corps', (c) => c.checklistRun, 7),

  // ----- Handstand -----
  b('stage-1', 'Premier appui', 'Valider le pike hold.', 'bronze', 'torch', 'handstand', (c) => c.stage, 1),
  b('stage-2', 'Face au mur', 'Valider l’étape ventre face au mur.', 'bronze', 'column', 'handstand', (c) => c.stage, 2),
  b('stage-3', 'L’envol', 'Valider le kick dos au mur.', 'argent', 'column', 'handstand', (c) => c.stage, 3),
  b('stage-4', 'Premier handstand libre', 'Décoller du mur et tenir en équilibre.', 'or', 'wreath', 'handstand', (c) => c.stage, 4),
  b('stage-5', 'Maître de l’équilibre', '30 secondes d’équilibre libre.', 'olympien', 'wreath', 'handstand', (c) => c.stage, 5),
]

export const TIER_LABEL: Record<BadgeTier, string> = {
  bronze: 'Bronze', argent: 'Argent', or: 'Or', olympien: 'Olympien',
}

// ---------------------------------------------------------------------------
// Évaluation
// ---------------------------------------------------------------------------

type BadgeData = Pick<AppData, 'workouts' | 'weights' | 'handstand' | 'stages' | 'checklist' | 'truces' | 'profile' | 'schedules'>

export function badgeContext(data: BadgeData, date: ISODate): BadgeContext {
  const reg = regularity(data, date)
  const current = currentWeight(data.weights, data.profile.startWeightKg)

  // Semaines chargées tenues : semaine marquée « chargée » et complète.
  const busyWeeksDone = reg.weeks.filter((w) => w.status === 'complete' && data.schedules[w.weekStart]?.heavyWeek).length

  // Retours : semaine complète juste après une semaine ratée.
  let comebacks = 0
  reg.weeks.forEach((w, i) => {
    if (i > 0 && w.status === 'complete' && reg.weeks[i - 1].status === 'missed') comebacks++
  })

  // Plus longue série de jours avec la check-list complète.
  let run = 0
  let checklistRun = 0
  const days = Object.keys(data.checklist).filter((d) => d <= date).sort()
  let prev: ISODate | null = null
  for (const d of days) {
    const c = data.checklist[d]
    if (c.protein && c.shake && c.sleep) {
      run = prev && addDays(prev, 1) === d ? run + 1 : 1
      prev = d
      checklistRun = Math.max(checklistRun, run)
    }
  }

  return {
    workouts: data.workouts.filter((w) => w.date <= date).length,
    busyWeeksDone,
    bestStreak: reg.best,
    totalComplete: reg.totalComplete,
    comebacks,
    records: allRecords(data).filter((r) => r.date <= date).length,
    gainedKg: data.weights.length ? current - data.profile.startWeightKg : 0,
    goalReached: data.weights.length > 0 && current >= data.profile.goalWeightKg,
    stage: highestValidated(data),
    checklistRun,
  }
}

/** Identifiants des badges mérités à cette date. */
export function earnedBadges(data: BadgeData, date: ISODate): string[] {
  const ctx = badgeContext(data, date)
  return BADGES.filter((badge) => badge.check(ctx)).map((badge) => badge.id)
}

/** Badges mérités mais pas encore enregistrés → à célébrer. */
export function newBadges(data: BadgeData & Pick<AppData, 'badges'>, date: ISODate): string[] {
  return earnedBadges(data, date).filter((id) => !data.badges[id])
}

/** Utilitaire pour l'écran Régularité : semaine en cours, séances restantes. */
export function sessionsLeftThisWeek(data: Pick<AppData, 'workouts'>, date: ISODate): number {
  const ws = weekStart(date)
  return Math.max(SESSIONS_PER_WEEK - data.workouts.filter((w) => weekStart(w.date) === ws).length, 0)
}
