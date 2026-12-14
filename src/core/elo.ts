/**
 * Elo d'Arétè : points de rang (PR) qui montent ET descendent.
 *
 * Tout est recalculé à partir des faits (séances, pesées, planning…), comme
 * le reste de l'app : on rejoue chronologiquement des « événements » qui
 * ajoutent ou retirent de l'XP, puis on convertit en rang / division / PR.
 *
 * Gains (barème de xp.ts, inchangé) :
 * - chaque séance (avec records et bonus de série) ;
 * - le bonus de semaine complète, à la 3e séance ;
 * - les rituels du jour (handstand, pesée, check-list, étape validée).
 *
 * Pertes (toujours plus petites que les gains possibles) :
 * - semaine en cours : chaque séance PRÉVUE et passée sans être faite
 *   coûte 60 XP (une séance en rapporte au moins 80) ; rattraper la séance
 *   plus tard dans la semaine rend les points ;
 * - semaine terminée : 60 XP par séance manquante sous 3, +60 si aucune
 *   séance (longue absence), plafonné à 240 XP (une semaine complète en
 *   rapporte plus de 450) ;
 * - le bouclier (trêve) annule la perte de la semaine.
 *
 * Protection : pendant 14 jours après une montée de division, on ne peut pas
 * retomber en dessous (les PR restent à 0 dans la division). Ensuite, la
 * rétrogradation est possible, comme dans les jeux classés.
 *
 * Affichage : un palier = une division ; PR = progression dans la division
 * (0–100) ; elo = index du palier × 100 + PR (un seul nombre pour la courbe).
 */
import { addDays, diffDays, weekStart } from './dates'
import { regularity, SESSIONS_PER_WEEK } from './streak'
import type { AppData, ISODate } from './types'
import { computeXP, rankState, TIERS, XP_RULES, type RankState, type Tier, type TrialStats } from './xp'

export const ELO_RULES = {
  /** Séance manquée (prévue, ou manquante sous 3 en fin de semaine). */
  missedSession: 60,
  /** Supplément pour une semaine sans aucune séance. */
  absence: 60,
  /** Perte maximale sur une semaine. */
  weekCap: 240,
  /** Jours de protection après une montée de division. */
  protectDays: 14,
} as const

export type EloKind = 'workout' | 'weekBonus' | 'rituals' | 'missed' | 'weekPenalty' | 'shield'

export interface EloEvent {
  /** Identifiant stable (sert à savoir ce qui a déjà été montré). */
  id: string
  kind: EloKind
  date: ISODate
  /** XP ajoutée (positive) ou retirée (négative). 0 pour le bouclier. */
  xp: number
  label: string
  workoutId?: string
}

export interface EloSnap {
  /** XP nette (gains − pertes, jamais négative). */
  net: number
  tierIndex: number
  /** Points de rang dans la division (0–100). */
  pr: number
  /** Valeur unique pour les courbes : palier × 100 + PR. */
  elo: number
}

export interface EloStep extends EloEvent {
  before: EloSnap
  after: EloSnap
  /** Une rétrogradation a été évitée grâce à la protection. */
  protectedDrop?: boolean
}

export interface EloState {
  steps: EloStep[]
  current: EloSnap
  tier: Tier
  rank: RankState
  /** Montée de division la plus récente (pour afficher la protection). */
  promotedOn: ISODate | null
  /** Jours de protection restants (0 si aucune). */
  protectionLeft: number
  /** Total des PR gagnés et perdus cette semaine. */
  week: { gained: number; lost: number }
  /** Séances prévues passées et non faites cette semaine (perte provisoire). */
  missedThisWeek: number
}

// ---------------------------------------------------------------------------
// Conversion XP nette → rang
// ---------------------------------------------------------------------------

/** Instantané pour un palier donné et une XP nette. */
export function snapFor(net: number, tierIndex: number): EloSnap {
  const tier = TIERS[tierIndex]
  const next = TIERS[tierIndex + 1]
  const p = next ? (net - tier.xp) / (next.xp - tier.xp) : 1
  // Plafond à 100 : XP suffisante mais épreuve non réussie (série de promotion).
  const pr = Math.max(0, Math.min(100, Math.floor(p * 100)))
  return { net, tierIndex, pr, elo: tierIndex * 100 + pr }
}

// ---------------------------------------------------------------------------
// Événements
// ---------------------------------------------------------------------------

type EloData = Pick<AppData, 'workouts' | 'weights' | 'handstand' | 'stages' | 'checklist' | 'truces' | 'profile' | 'schedules'>

/** Rang de tri dans une journée : séances, bonus, rituels, puis pertes. */
const ORDER: Record<EloKind, number> = { workout: 0, weekBonus: 1, rituals: 2, missed: 3, weekPenalty: 4, shield: 4 }

export function eloEvents(data: EloData, date: ISODate): EloEvent[] {
  const xp = computeXP(data, date)
  const reg = regularity(data, date)
  const events: EloEvent[] = []
  const thisWeek = weekStart(date)

  // --- Gains : séances, bonus de semaine, rituels du jour --------------------
  for (const wk of xp.weeks) {
    const ws = wk.weekStart
    const end = addDays(ws, 6)
    const inWeek = (d: ISODate) => d >= ws && d <= end && d <= date
    const m = wk.multiplier

    const workouts = data.workouts.filter((w) => inWeek(w.date)).sort((a, b) => a.date.localeCompare(b.date) || a.finishedAt - b.finishedAt)
    const days = new Set<ISODate>()
    for (const w of workouts) {
      const gain = xp.byWorkout[w.id]
      if (gain === undefined) continue
      days.add(w.date)
      events.push({ id: `w:${w.id}`, kind: 'workout', date: w.date, xp: gain, label: `Séance ${w.type}${w.busy ? ' (semaine chargée)' : ''}`, workoutId: w.id })
      if (days.size === SESSIONS_PER_WEEK) {
        events.push({ id: `bonus:${ws}`, kind: 'weekBonus', date: w.date, xp: Math.round(XP_RULES.weekComplete * m), label: 'Semaine complète' })
      }
    }

    // Rituels : mêmes plafonds hebdomadaires que xp.ts, attribués jour par jour.
    let hs = 0
    let weigh = 0
    for (let d = ws; d <= end && d <= date; d = addDays(d, 1)) {
      let base = 0
      if (data.handstand.some((h) => h.date === d) && hs < XP_RULES.handstandPerWeek) { hs++; base += XP_RULES.handstand }
      if (data.weights.some((w) => w.date === d) && weigh < XP_RULES.weighInsPerWeek) { weigh++; base += XP_RULES.weighIn }
      const c = data.checklist[d]
      if (c) base += [c.protein, c.shake, c.sleep].filter(Boolean).length * XP_RULES.checkItem
      for (const s of data.stages) if (s.date === d) base += s.stage * XP_RULES.stagePerLevel
      if (base > 0) events.push({ id: `day:${d}`, kind: 'rituals', date: d, xp: Math.round(base * m), label: 'Quêtes du jour' })
    }
  }

  // --- Pertes -------------------------------------------------------------
  const first = data.workouts.map((w) => w.date).sort()[0]
  if (first) {
    const applied = new Set(reg.trucesApplied)
    const status = new Map(reg.weeks.map((w) => [w.weekStart, w]))
    for (let ws = weekStart(first); ws <= thisWeek; ws = addDays(ws, 7)) {
      const sessions = status.get(ws)?.sessions ?? 0
      const end = addDays(ws, 6)
      if (applied.has(ws)) {
        // Bouclier : la semaine ne coûte rien (il n'apparaît que s'il a servi).
        const wouldLose = ws < thisWeek ? sessions < SESSIONS_PER_WEEK : missedPlanned(data, ws, date) > 0
        if (wouldLose) events.push({ id: `shield:${ws}`, kind: 'shield', date: ws < thisWeek ? end : date, xp: 0, label: 'Bouclier : rang protégé' })
        continue
      }
      if (ws < thisWeek) {
        const missing = Math.max(0, SESSIONS_PER_WEEK - sessions)
        if (missing === 0) continue
        const loss = Math.min(ELO_RULES.weekCap, missing * ELO_RULES.missedSession + (sessions === 0 ? ELO_RULES.absence : 0))
        events.push({
          id: `week:${ws}`, kind: 'weekPenalty', date: end, xp: -loss,
          label: sessions === 0 ? 'Semaine sans séance' : `Semaine incomplète (${sessions}/${SESSIONS_PER_WEEK})`,
        })
      } else {
        // Semaine en cours : séances prévues déjà passées, moins les séances
        // faites cette semaine (une séance rattrapée un autre jour rend les points).
        const missed = missedPlanned(data, ws, date)
        if (missed > 0) {
          events.push({ id: `week:${ws}`, kind: 'missed', date: addDays(date, -1), xp: -missed * ELO_RULES.missedSession, label: missed > 1 ? `${missed} séances manquées` : 'Séance manquée' })
        }
      }
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || ORDER[a.kind] - ORDER[b.kind])
}

/**
 * Séances manquées de la semaine `ws` à la date `date` : séances prévues avant
 * aujourd'hui, moins les séances faites cette semaine (jusqu'à aujourd'hui inclus),
 * sans dépasser ce qui manque pour faire 3.
 */
function missedPlanned(data: EloData, ws: ISODate, date: ISODate): number {
  const due = (data.schedules[ws]?.planned ?? []).filter((p) => p.date < date).length
  const end = addDays(ws, 6)
  const doneCount = new Set(data.workouts.filter((w) => w.date >= ws && w.date <= end && w.date <= date).map((w) => w.date)).size
  return Math.max(0, Math.min(due - doneCount, SESSIONS_PER_WEEK - doneCount))
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

export function eloState(data: EloData, date: ISODate): EloState {
  const events = eloEvents(data, date)
  const reg = regularity(data, date)

  // Épreuves : on les évalue avec la meilleure série atteinte À LA DATE de
  // l'événement (pas d'épreuve réussie « en avance » dans l'historique).
  let run = 0
  let best = 0
  const bestAt = new Map<ISODate, number>()
  for (const w of reg.weeks) {
    if (w.status === 'complete') run++
    else if (w.status === 'missed') run = 0
    best = Math.max(best, run)
    bestAt.set(w.weekStart, best)
  }
  const workoutDates = data.workouts.map((w) => w.date).sort()
  const stagesSorted = [...data.stages].sort((a, b) => a.date.localeCompare(b.date))
  const statsAt = (d: ISODate): TrialStats => {
    // Série : semaine précédente terminée (la semaine en cours ne compte qu'une fois complète).
    const ws = weekStart(d)
    const wk = reg.weeks.find((w) => w.weekStart === ws)
    const prevBest = bestAt.get(addDays(ws, -7)) ?? 0
    const bestStreak = wk?.status === 'complete' ? bestAt.get(ws) ?? prevBest : prevBest
    let workouts = 0
    for (const x of workoutDates) if (x <= d) workouts++; else break
    let stage = 0
    for (const s of stagesSorted) if (s.date <= d) stage = Math.max(stage, s.stage)
    return { bestStreak, workouts, stage }
  }

  let net = 0
  let tierIndex = 0
  let promotedOn: ISODate | null = null
  const steps: EloStep[] = []
  for (const ev of events) {
    const before = snapFor(net, tierIndex)
    net = Math.max(0, net + ev.xp)
    const candidate = rankState(net, statsAt(ev.date)).tier.index
    let protectedDrop = false
    if (candidate > tierIndex) {
      tierIndex = candidate
      promotedOn = ev.date
    } else if (candidate < tierIndex) {
      if (promotedOn && diffDays(promotedOn, ev.date) < ELO_RULES.protectDays) {
        // Protection : on reste dans la division, au plancher (0 PR).
        net = Math.max(net, TIERS[tierIndex].xp)
        protectedDrop = true
      } else {
        tierIndex = candidate
      }
    }
    steps.push({ ...ev, before, after: snapFor(net, tierIndex), ...(protectedDrop ? { protectedDrop } : {}) })
  }

  const current = snapFor(net, tierIndex)
  const tier = TIERS[tierIndex]
  // Infos du palier suivant (épreuves, XP restante), calculées sur l'XP nette.
  const rs = rankState(net, statsAt(date))
  const next = TIERS[tierIndex + 1] ?? null
  const enteringNewRank = next && next.rankIndex !== tier.rankIndex
  const stats = statsAt(date)
  const blockedBy = enteringNewRank ? next.rank.trials.filter((tr) => !tr.check(stats)).map((trial) => ({ trial, progress: trial.progress(stats) })) : []
  const rank: RankState = {
    ...rs,
    tier,
    next,
    progress: current.pr / 100,
    xpToNext: next ? Math.max(next.xp - net, 0) : 0,
    blockedBy,
    xpReady: !!next && net >= next.xp,
  }

  const ws = weekStart(date)
  const week = { gained: 0, lost: 0 }
  for (const s of steps) {
    if (s.date < ws) continue
    const d = s.after.elo - s.before.elo
    if (d > 0) week.gained += d
    else week.lost -= d
  }
  const protectionLeft = promotedOn ? Math.max(0, ELO_RULES.protectDays - diffDays(promotedOn, date)) : 0
  const missedThisWeek = steps.filter((s) => s.kind === 'missed').reduce((n, s) => n + Math.round(-s.xp / ELO_RULES.missedSession), 0)

  return { steps, current, tier, rank, promotedOn, protectionLeft, week, missedThisWeek }
}

// ---------------------------------------------------------------------------
// Ce qui n'a pas encore été montré (animations)
// ---------------------------------------------------------------------------

/** Mémoire de ce que Tom a déjà vu : XP de chaque événement récent + dernier elo affiché. */
export interface EloSeen {
  elo: number
  tierIndex: number
  pr: number
  /** id d'événement → XP déjà montrée (fenêtre glissante de 35 jours). */
  keys: Record<string, number>
  /** Date de la dernière mise à jour. */
  date: ISODate
}

export const SEEN_WINDOW_DAYS = 35

export interface EloFrame {
  kind: EloKind | 'adjust'
  label: string
  from: EloSnap
  to: EloSnap
  /** Variation affichée (en PR, elo après − elo avant). */
  delta: number
  protectedDrop?: boolean
}

/** Instantané « vu » à partir de l'état courant (tout est considéré comme montré). */
export function seenFrom(state: EloState, date: ISODate): EloSeen {
  const from = addDays(date, -SEEN_WINDOW_DAYS)
  const keys: Record<string, number> = {}
  for (const s of state.steps) if (s.date >= from) keys[s.id] = s.xp
  return { elo: state.current.elo, tierIndex: state.current.tierIndex, pr: state.current.pr, keys, date }
}

/**
 * Séquence d'animations entre ce qui a été vu et l'état actuel, dans l'ordre
 * chronologique. Chaque image part de l'état affiché précédemment.
 */
export function pendingFrames(state: EloState, seen: EloSeen | null): EloFrame[] {
  if (!seen) return []
  const from = addDays(seen.date, -SEEN_WINDOW_DAYS)
  let prev: EloSnap = { net: 0, tierIndex: seen.tierIndex, pr: seen.pr, elo: seen.elo }
  const frames: EloFrame[] = []
  for (const s of state.steps) {
    if (s.date < from) continue
    const shown = seen.keys[s.id]
    const isNew = shown === undefined || shown !== s.xp
    if (!isNew) continue
    const delta = s.after.elo - prev.elo
    if (delta === 0 && s.kind !== 'shield' && !s.protectedDrop) continue
    frames.push({ kind: s.kind, label: s.label, from: prev, to: s.after, delta, ...(s.protectedDrop ? { protectedDrop: true } : {}) })
    prev = s.after
  }
  // Écart restant (séance supprimée, import…) : une dernière image d'ajustement.
  if (prev.elo !== state.current.elo) {
    frames.push({ kind: 'adjust', label: 'Mise à jour du classement', from: prev, to: state.current, delta: state.current.elo - prev.elo })
  }
  return frames
}

/** Courbe d'elo : une valeur par jour (fin de journée), du premier événement à aujourd'hui. */
export function eloHistory(state: EloState, date: ISODate): { date: ISODate; elo: number }[] {
  if (!state.steps.length) return []
  const byDay = new Map<ISODate, number>()
  for (const s of state.steps) byDay.set(s.date, s.after.elo)
  const out: { date: ISODate; elo: number }[] = []
  let last = 0
  for (let d = state.steps[0].date; d <= date; d = addDays(d, 1)) {
    if (byDay.has(d)) last = byDay.get(d)!
    out.push({ date: d, elo: last })
  }
  return out
}
