/**
 * Expérience (XP) et échelle des rangs (Fer → Arétè).
 * Ce module calcule les GAINS ; les pertes, le bouclier et la protection
 * après promotion sont dans elo.ts, qui transforme le tout en points de rang (PR).
 *
 * Objectif de conception : DIFFICILE à grimper, JAMAIS démotivant.
 *
 * Ce qui rend la montée difficile :
 * 1. Plafonds journaliers et hebdomadaires : impossible de « farmer » l'XP.
 *    La seule façon de monter, c'est le temps et la régularité.
 * 2. Paliers exponentiels. Avec une régularité EXEMPLAIRE (≈ 96 % des semaines) :
 *    Or ≈ 2,5 mois, Platine ≈ 5 mois, Diamant ≈ 11 mois,
 *    Olympien ≈ 22 mois, Arétè ≈ 4 ans. Avec une régularité « normale »
 *    (85 %), compter environ 35 % de temps en plus.
 * 3. Épreuves : certains rangs exigent un exploit réel (une longue série
 *    de semaines, un nombre de séances, une étape de handstand), en plus de l'XP.
 *
 * Ce qui empêche de se démotiver :
 * 1. Les pertes (elo.ts) sont toujours plus petites que les gains possibles,
 *    annulées par le bouclier, et une promotion est protégée 2 semaines.
 * 2. Chaque rang a 3 divisions (III → II → I) : il y a toujours un palier
 *    proche, et les premiers arrivent dès la première semaine.
 * 3. La « Ferveur » récompense la régularité (+5 % par semaine complète
 *    d'affilée, jusqu'à +50 %). Rater une semaine remet la Ferveur à zéro,
 *    mais ne retire rien de ce qui est acquis.
 * 4. Quand une épreuve bloque, l'XP continue de s'accumuler : le jour où
 *    l'épreuve est réussie, on peut sauter plusieurs divisions d'un coup.
 */
import { addDays, weekStart } from './dates'
import { allRecords } from './progression'
import { regularity } from './streak'
import type { AppData, ISODate } from './types'

// ---------------------------------------------------------------------------
// Barème
// ---------------------------------------------------------------------------

export const XP_RULES = {
  workout: 100,
  workoutBusy: 80,
  /** 4e séance de la semaine (bonus réduit, au-delà : rien). */
  extraWorkout: 40,
  /** Par record battu, 2 records comptés maximum par séance. */
  record: 25,
  recordsPerWorkout: 2,
  /** Handstand : 1 fois par jour, 5 jours comptés par semaine. */
  handstand: 20,
  handstandPerWeek: 5,
  /** Pesée : 1 par jour, 3 comptées par semaine. */
  weighIn: 10,
  weighInsPerWeek: 3,
  /** Check-list : par case cochée. */
  checkItem: 5,
  weekComplete: 150,
  /** Validation d'une étape de handstand : 100 × numéro de l'étape. */
  stagePerLevel: 100,
  /** Ferveur : bonus par semaine complète d'affilée, plafonné. */
  ferveurStep: 0.05,
  ferveurMaxWeeks: 10,
} as const

/** Multiplicateur de Ferveur selon la série en cours au début de la semaine. */
export function ferveur(streak: number): number {
  return 1 + Math.min(streak, XP_RULES.ferveurMaxWeeks) * XP_RULES.ferveurStep
}

// ---------------------------------------------------------------------------
// Calcul de l'XP
// ---------------------------------------------------------------------------

export interface WeekXP {
  weekStart: ISODate
  base: number
  multiplier: number
  total: number
}

export interface XPState {
  total: number
  weeks: WeekXP[]
  /** XP gagnée par chaque séance (multiplicateur compris), pour l'écran de victoire. */
  byWorkout: Record<string, number>
  /** Multiplicateur de la semaine en cours. */
  currentMultiplier: number
}

type XPData = Pick<AppData, 'workouts' | 'weights' | 'handstand' | 'stages' | 'checklist' | 'truces' | 'profile'>

export function computeXP(data: XPData, date: ISODate): XPState {
  const reg = regularity(data, date)
  const allDates = [
    ...data.workouts.map((w) => w.date),
    ...data.weights.map((w) => w.date),
    ...data.handstand.map((h) => h.date),
    ...data.stages.map((s) => s.date),
    ...Object.keys(data.checklist),
  ].filter((d) => d <= date)
  const result: XPState = { total: 0, weeks: [], byWorkout: {}, currentMultiplier: 1 }
  if (allDates.length === 0) return result

  // Série de semaines complètes au DÉBUT de chaque semaine.
  const streakBefore = new Map<ISODate, number>()
  let run = 0
  for (const wk of reg.weeks) {
    streakBefore.set(wk.weekStart, run)
    if (wk.status === 'complete') run++
    else if (wk.status === 'missed') run = 0
  }

  const recordsByWorkout = new Map<string, number>()
  for (const r of allRecords(data)) recordsByWorkout.set(r.workoutId, (recordsByWorkout.get(r.workoutId) ?? 0) + 1)

  const thisWeek = weekStart(date)
  for (let ws = weekStart(allDates.sort()[0]); ws <= thisWeek; ws = addDays(ws, 7)) {
    const end = addDays(ws, 6)
    const inWeek = (d: ISODate) => d >= ws && d <= end && d <= date
    const multiplier = ferveur(streakBefore.get(ws) ?? 0)
    let base = 0

    // Séances : 1 par jour, 3 « pleines » + 1 bonus réduit par semaine.
    const workouts = data.workouts.filter((w) => inWeek(w.date)).sort((a, b) => a.finishedAt - b.finishedAt)
    const seenDays = new Set<ISODate>()
    let counted = 0
    for (const w of workouts) {
      if (seenDays.has(w.date)) continue
      seenDays.add(w.date)
      counted++
      let xp = counted <= 3 ? (w.busy ? XP_RULES.workoutBusy : XP_RULES.workout) : counted === 4 ? XP_RULES.extraWorkout : 0
      if (xp > 0) xp += Math.min(recordsByWorkout.get(w.id) ?? 0, XP_RULES.recordsPerWorkout) * XP_RULES.record
      base += xp
      result.byWorkout[w.id] = Math.round(xp * multiplier)
    }
    if (counted >= 3) base += XP_RULES.weekComplete

    const hsDays = new Set(data.handstand.filter((h) => inWeek(h.date)).map((h) => h.date))
    base += Math.min(hsDays.size, XP_RULES.handstandPerWeek) * XP_RULES.handstand

    const weighDays = new Set(data.weights.filter((w) => inWeek(w.date)).map((w) => w.date))
    base += Math.min(weighDays.size, XP_RULES.weighInsPerWeek) * XP_RULES.weighIn

    for (const [d, c] of Object.entries(data.checklist)) {
      if (inWeek(d)) base += [c.protein, c.shake, c.sleep].filter(Boolean).length * XP_RULES.checkItem
    }

    for (const s of data.stages) if (inWeek(s.date)) base += s.stage * XP_RULES.stagePerLevel

    const total = Math.round(base * multiplier)
    result.weeks.push({ weekStart: ws, base, multiplier, total })
    result.total += total
    if (ws === thisWeek) result.currentMultiplier = multiplier
  }
  return result
}

// ---------------------------------------------------------------------------
// Rangs
// ---------------------------------------------------------------------------

export interface Trial {
  /** Texte de l'épreuve. */
  label: string
  /** Vérifie si l'épreuve est réussie. */
  check: (s: TrialStats) => boolean
  /** Progression vers l'épreuve, de 0 à 1. */
  progress: (s: TrialStats) => number
}

export interface TrialStats {
  bestStreak: number
  workouts: number
  /** Plus haute étape de handstand validée (0 si aucune). */
  stage: number
}

export interface RankDef {
  id: string
  name: string
  /** Sous-titre (l'idée du rang). */
  motto: string
  /** Seuils d'XP des divisions III, II, I (ou un seul seuil pour le rang final). */
  thresholds: number[]
  /** Épreuves à réussir pour ENTRER dans ce rang. */
  trials: Trial[]
}

const streakTrial = (n: number): Trial => ({
  label: `${n} semaines complètes d’affilée`,
  check: (s) => s.bestStreak >= n,
  progress: (s) => Math.min(s.bestStreak / n, 1),
})
const workoutsTrial = (n: number): Trial => ({
  label: `${n} séances au total`,
  check: (s) => s.workouts >= n,
  progress: (s) => Math.min(s.workouts / n, 1),
})
const stageTrial = (n: number, label: string): Trial => ({
  label,
  check: (s) => s.stage >= n,
  progress: (s) => Math.min(s.stage / n, 1),
})

/**
 * Seuils calibrés par simulation (voir xp.test.ts) pour un rythme
 * « exemplaire » : 3 séances, 4 handstands, 3 pesées, check-list
 * presque complète, ~1 record par semaine.
 */
export const RANKS: RankDef[] = [
  { id: 'fer', name: 'Fer', motto: 'Tout le monde commence ici. Le premier match compte.', thresholds: [0, 150, 400], trials: [] },
  { id: 'bronze', name: 'Bronze', motto: 'Tu as lancé la machine. Maintenant, tiens le rythme.', thresholds: [900, 1_600, 2_500], trials: [] },
  {
    id: 'argent', name: 'Argent', motto: 'La discipline commence à se voir.',
    thresholds: [3_800, 5_500, 7_500], trials: [streakTrial(2)],
  },
  {
    id: 'or', name: 'Or', motto: 'L’effort est devenu une habitude.',
    thresholds: [10_000, 13_000, 16_500], trials: [streakTrial(4), workoutsTrial(24)],
  },
  {
    id: 'platine', name: 'Platine', motto: 'Peu de joueurs tiennent aussi longtemps.',
    thresholds: [21_000, 26_000, 32_000], trials: [streakTrial(8), workoutsTrial(48)],
  },
  {
    id: 'diamant', name: 'Diamant', motto: 'Forgé sous la pression, semaine après semaine.',
    thresholds: [45_000, 55_000, 66_000],
    trials: [streakTrial(12), workoutsTrial(100), stageTrial(3, 'Valider l’étape 3 du handstand (kick dos au mur)')],
  },
  {
    id: 'olympien', name: 'Olympien', motto: 'L’élite. Ton corps raconte deux ans de travail.',
    thresholds: [95_000, 115_000, 140_000],
    trials: [streakTrial(24), workoutsTrial(200), stageTrial(4, 'Valider l’étape 4 du handstand (premier équilibre libre)')],
  },
  {
    id: 'arete', name: 'Arétè', motto: 'L’excellence. Le sommet du classement.',
    thresholds: [200_000],
    trials: [streakTrial(40), workoutsTrial(350), stageTrial(5, 'Maîtriser l’équilibre libre (étape 5)')],
  },
]

const DIVISIONS = ['III', 'II', 'I']

/** Liste aplatie des paliers : un palier = un rang + une division. */
export interface Tier {
  index: number
  rank: RankDef
  rankIndex: number
  division: string | null
  xp: number
  label: string
}

export const TIERS: Tier[] = RANKS.flatMap((rank, rankIndex) =>
  rank.thresholds.map((xp, i) => ({
    index: 0,
    rank,
    rankIndex,
    division: rank.thresholds.length > 1 ? DIVISIONS[i] : null,
    xp,
    label: rank.thresholds.length > 1 ? `${rank.name} ${DIVISIONS[i]}` : rank.name,
  })),
).map((t, index) => ({ ...t, index }))

export interface RankState {
  tier: Tier
  /** Palier suivant (null au sommet). */
  next: Tier | null
  /** Progression vers le palier suivant, de 0 à 1. */
  progress: number
  xpToNext: number
  /** Épreuves non réussies qui bloquent le rang suivant (vide si rien ne bloque). */
  blockedBy: { trial: Trial; progress: number }[]
  /** L'XP suffit déjà pour le palier suivant, seule l'épreuve manque. */
  xpReady: boolean
}

export function rankState(xp: number, stats: TrialStats): RankState {
  let tier = TIERS[0]
  for (const t of TIERS.slice(1)) {
    if (xp < t.xp) break
    // Entrée dans un nouveau rang : vérifier les épreuves.
    if (t.division === 'III' || t.division === null) {
      if (!t.rank.trials.every((tr) => tr.check(stats))) break
    }
    tier = t
  }
  const next = TIERS[tier.index + 1] ?? null
  const enteringNewRank = next && next.rankIndex !== tier.rankIndex
  const blockedBy = enteringNewRank
    ? next.rank.trials.filter((tr) => !tr.check(stats)).map((trial) => ({ trial, progress: trial.progress(stats) }))
    : []
  const progress = next ? Math.min((xp - tier.xp) / (next.xp - tier.xp), 1) : 1
  return {
    tier,
    next,
    progress,
    xpToNext: next ? Math.max(next.xp - xp, 0) : 0,
    blockedBy,
    xpReady: !!next && xp >= next.xp,
  }
}

/** Statistiques nécessaires aux épreuves. */
export function trialStats(data: Pick<AppData, 'workouts' | 'truces' | 'stages'>, date: ISODate): TrialStats {
  return {
    bestStreak: regularity(data, date).best,
    workouts: data.workouts.length,
    stage: Math.max(0, ...data.stages.map((s) => s.stage)),
  }
}

/** XP moyenne par séance sur les 4 dernières semaines (pour « encore ~N séances »). */
export function sessionsToNext(xpState: XPState, rank: RankState): number | null {
  if (!rank.next || rank.xpReady) return null
  const recent = xpState.weeks.slice(-5, -1)
  const avgWeek = recent.length ? recent.reduce((s, w) => s + w.total, 0) / recent.length : 600
  const perSession = Math.max(avgWeek / 3, 100)
  return Math.ceil(rank.xpToNext / perSession)
}
