/**
 * Boss de la semaine : une ombre déformée de l'avatar, 100 PV (80 en
 * semaine chargée). Les matchs, les bonnes journées et le point faible
 * lui retirent de la vie. Tout est recalculé à partir des faits.
 *
 * Jamais de perte : un boss non vaincu s'enfuit (il reviendra la saison
 * suivante), une semaine sous bouclier l'endort, la décharge est un
 * sanctuaire sans combat.
 */
import { addDays, fromISO, weekStart } from '../core/dates'
import { buildSession } from '../core/program'
import { allRecords, cyclePosition } from '../core/progression'
import { regularity } from '../core/streak'
import type { AppData, ISODate, WorkoutLog } from '../core/types'
import type { ShadeStyle } from './Avatar'
import { combo } from './combo'
import { countedMatchIds } from './counted'
import type { Look } from './look'

export const BOSS_HP = 100
export const BOSS_HP_BUSY = 80
export const HIT = { match: 30, day: 2, dayMax: 10, weak: 30, finalMatch: 12, finalWeek: 7 } as const

type WeakKind =
  | { kind: 'weigh'; n: number }
  | { kind: 'record'; exercises: string[] }
  | { kind: 'neck'; n: number }
  | { kind: 'handstand'; n: number }
  | { kind: 'check'; field: 'protein' | 'sleep'; n: number }
  | { kind: 'combo'; n: number }
  | { kind: 'none' }

export interface BossDef {
  week: number
  name: string
  /** Courte phrase d'entrée (texte original). */
  taunt: string
  weakLabel: string
  weak: WeakKind
  shade: ShadeStyle
  /** Titre gagné en le battant (voir items.ts, source « boss »). */
  title: string
  sanctuary?: boolean
  final?: boolean
}

const BIG_LIFTS = { legs: ['squat', 'legPress', 'rdl', 'seatedLegCurl'], back: ['latPulldown', 'chestRow'], chest: ['bench', 'inclineDb'], arms: ['overheadExt', 'inclineCurl', 'dips', 'lateralRaise'] }

export const BOSSES: BossDef[] = [
  { week: 1, name: 'L’Ombre de la balance', taunt: 'Elle pèse chaque jour que tu oublies.', weakLabel: '3 pesées cette semaine', weak: { kind: 'weigh', n: 3 }, shade: { eyes: 2, chains: true }, title: 'titre-balance' },
  { week: 2, name: 'Le Gardien du banc', taunt: 'Il garde la barre comme on garde une porte.', weakLabel: 'Record au développé couché ou incliné', weak: { kind: 'record', exercises: BIG_LIFTS.chest }, shade: { horns: 1, mask: true }, title: 'titre-banc' },
  { week: 3, name: 'La Bête aux cuisses de fer', taunt: 'Elle ne court pas. Elle écrase.', weakLabel: 'Record au squat, à la presse, au roumain ou au leg curl', weak: { kind: 'record', exercises: BIG_LIFTS.legs }, shade: { horns: 2, spikes: true }, title: 'titre-cuisses' },
  { week: 4, name: 'Le Spectre du dos', taunt: 'Il se tient toujours derrière toi.', weakLabel: 'Record au tirage ou au rowing', weak: { kind: 'record', exercises: BIG_LIFTS.back }, shade: { eyes: 4, mask: true }, title: 'titre-dos' },
  { week: 5, name: 'Le Colosse au cou de pierre', taunt: 'Sa tête ne plie devant rien.', weakLabel: 'Travail du cou complet sur 2 matchs', weak: { kind: 'neck', n: 2 }, shade: { horns: 1, chains: true, spikes: true }, title: 'titre-cou' },
  { week: 6, name: 'La Sentinelle renversée', taunt: 'Elle voit le monde à l’envers, et elle tient.', weakLabel: '3 séances de handstand', weak: { kind: 'handstand', n: 3 }, shade: { eyes: 3 }, title: 'titre-sentinelle' },
  { week: 7, name: 'Le Bourreau des bras', taunt: 'Ses bras ont la patience des chaînes.', weakLabel: 'Record aux triceps, biceps, dips ou élévations', weak: { kind: 'record', exercises: BIG_LIFTS.arms }, shade: { horns: 2, chains: true, mask: true }, title: 'titre-bras' },
  { week: 8, name: 'Sanctuaire', taunt: 'Ici, on reprend son souffle. Personne ne se bat.', weakLabel: '2 matchs allument le sanctuaire', weak: { kind: 'none' }, shade: {}, title: '', sanctuary: true },
  { week: 9, name: 'La Faim noire', taunt: 'Elle mange ce que tu ne manges pas.', weakLabel: 'Protéines cochées 5 jours', weak: { kind: 'check', field: 'protein', n: 5 }, shade: { eyes: 2, spikes: true }, title: 'titre-faim' },
  { week: 10, name: 'Le Veilleur sans sommeil', taunt: 'Il compte tes heures de nuit, une à une.', weakLabel: 'Sommeil coché 5 jours', weak: { kind: 'check', field: 'sleep', n: 5 }, shade: { eyes: 6, mask: true }, title: 'titre-veilleur' },
  { week: 11, name: 'Le Juge du rythme', taunt: 'Il frappe en mesure. Toi aussi, maintenant.', weakLabel: 'Combo ×8 dans un match', weak: { kind: 'combo', n: 8 }, shade: { horns: 1, eyes: 4, chains: true }, title: 'titre-juge' },
  { week: 12, name: 'Le Seigneur de la Tour', taunt: 'Chaque étage que tu as éclairé l’a affaibli.', weakLabel: '7 dégâts par semaine complète de la saison', weak: { kind: 'none' }, shade: { horns: 3, crown: true, spikes: true, eyes: 2 }, title: 'titre-seigneur', final: true },
]

export interface BossHit {
  at: number
  date: ISODate
  kind: 'match' | 'day' | 'weak' | 'season'
  amount: number
  label: string
}

export type BossStatus = 'fighting' | 'down' | 'fled' | 'asleep' | 'sanctuary' | 'lit'

export interface BossState {
  def: BossDef
  /** Identifiant stable : saison-semaine. */
  id: string
  cycle: number
  weekStart: ISODate
  maxHp: number
  hp: number
  hits: BossHit[]
  status: BossStatus
  /** Point faible atteint cette semaine. */
  weakDone: boolean
  /** Progression vers le point faible (ex. 2 / 3). */
  weakProgress: [number, number]
  /** Moment du coup final. */
  downAt?: number
  downDate?: ISODate
}

type BossData = Pick<AppData, 'workouts' | 'weights' | 'handstand' | 'checklist' | 'truces' | 'profile' | 'schedules'>

/** Calculs partagés entre les semaines (records, combos). */
interface Ctx {
  records: ReturnType<typeof allRecords>
  comboMax: Map<string, number>
  /** Matchs qui frappent : un par jour, trois par semaine. */
  counted: Set<string>
}

function makeCtx(data: BossData): Ctx {
  const comboMax = new Map<string, number>()
  for (const w of data.workouts) comboMax.set(w.id, combo({ busy: w.busy, exercises: w.exercises }).max)
  return { records: allRecords(data), comboMax, counted: countedMatchIds(data.workouts) }
}

const endOfDay = (d: ISODate) => fromISO(d).getTime() + 20 * 3600_000

function neckComplete(w: WorkoutLog, week: number): boolean {
  if (w.busy) return false
  const plan = buildSession(w.type, week, false).filter((p) => p.exercise.role === 'neck')
  return plan.length > 0 && plan.every((p) => (w.exercises.find((e) => e.exerciseId === p.exercise.id)?.sets.filter((s) => s.reps > 0).length ?? 0) >= p.sets)
}

/** Moments (chronologiques) qui comptent pour le point faible, et le nombre requis. */
function weakEvents(def: BossDef, data: BossData, ctx: Ctx, monday: ISODate, until: ISODate, week: number): { times: { at: number; date: ISODate }[]; need: number } {
  const inWeek = (d: ISODate) => d >= monday && d <= until && d <= addDays(monday, 6)
  const w = def.weak
  switch (w.kind) {
    case 'weigh':
      return { times: [...new Set(data.weights.filter((x) => inWeek(x.date)).map((x) => x.date))].sort().map((d) => ({ at: endOfDay(d) - 10 * 3600_000, date: d })), need: w.n }
    case 'record': {
      const ids = new Set(w.exercises)
      const byId = new Map(data.workouts.map((x) => [x.id, x]))
      const times = ctx.records.filter((r) => ids.has(r.exerciseId) && inWeek(r.date)).map((r) => ({ at: byId.get(r.workoutId)?.finishedAt ?? endOfDay(r.date), date: r.date }))
      return { times: times.sort((a, b) => a.at - b.at), need: 1 }
    }
    case 'neck':
      return { times: data.workouts.filter((x) => inWeek(x.date) && neckComplete(x, week)).map((x) => ({ at: x.finishedAt, date: x.date })).sort((a, b) => a.at - b.at), need: w.n }
    case 'handstand':
      return { times: [...new Set(data.handstand.filter((h) => inWeek(h.date)).map((h) => h.date))].sort().map((d) => ({ at: endOfDay(d) - 3600_000, date: d })), need: w.n }
    case 'check':
      return { times: Object.entries(data.checklist).filter(([d, c]) => inWeek(d) && c[w.field]).map(([d]) => d).sort().map((d) => ({ at: endOfDay(d), date: d })), need: w.n }
    case 'combo':
      return { times: data.workouts.filter((x) => inWeek(x.date) && (ctx.comboMax.get(x.id) ?? 0) >= w.n).map((x) => ({ at: x.finishedAt, date: x.date })).sort((a, b) => a.at - b.at), need: 1 }
    case 'none':
      return { times: [], need: 0 }
  }
}

function computeBoss(data: BossData, monday: ISODate, date: ISODate, ctx: Ctx): BossState | null {
  const pos = cyclePosition(data.profile.programStart, monday)
  if (!pos.started) return null
  const def = BOSSES[pos.week - 1]
  const id = `${pos.cycle}-${pos.week}`
  const sunday = addDays(monday, 6)
  const until = date < sunday ? date : sunday
  const inWeek = (d: ISODate) => d >= monday && d <= until
  const counted = ctx.counted
  const matches = data.workouts.filter((w) => inWeek(w.date) && counted.has(w.id)).sort((a, b) => a.finishedAt - b.finishedAt)
  const weak = weakEvents(def, data, ctx, monday, until, pos.week)
  const weakProgress: [number, number] = [Math.min(weak.times.length, weak.need), weak.need]
  const weakDone = weak.need > 0 && weak.times.length >= weak.need
  const base = { def, id, cycle: pos.cycle, weekStart: monday, weakDone, weakProgress }

  if (def.sanctuary) {
    const lit = matches.length >= 2
    return { ...base, maxHp: 2, hp: Math.max(0, 2 - matches.length), hits: matches.map((m) => ({ at: m.finishedAt, date: m.date, kind: 'match', amount: 1, label: 'Match' })), status: lit ? 'lit' : 'sanctuary', weakProgress: [Math.min(matches.length, 2), 2], weakDone: lit }
  }

  const maxHp = data.schedules[monday]?.heavyWeek ? BOSS_HP_BUSY : BOSS_HP
  const hits: BossHit[] = []
  if (def.final) {
    // Le Seigneur est affaibli par chaque semaine complète de la saison.
    const reg = regularity(data, addDays(monday, -1))
    const seasonStart = addDays(monday, -7 * 11)
    const full = reg.weeks.filter((w) => w.status === 'complete' && w.weekStart >= seasonStart && w.weekStart < monday).length
    if (full > 0) hits.push({ at: fromISO(monday).getTime(), date: monday, kind: 'season', amount: full * HIT.finalWeek, label: `${full} étage${full > 1 ? 's' : ''} éclairé${full > 1 ? 's' : ''}` })
  }
  for (const m of matches) hits.push({ at: m.finishedAt, date: m.date, kind: 'match', amount: def.final ? HIT.finalMatch : HIT.match, label: 'Match' })
  let dayTotal = 0
  for (const [d, c] of Object.entries(data.checklist).filter(([d]) => inWeek(d)).sort(([a], [b]) => a.localeCompare(b))) {
    if (!(c.protein && c.shake && c.sleep) || dayTotal >= HIT.dayMax) continue
    dayTotal += HIT.day
    hits.push({ at: endOfDay(d), date: d, kind: 'day', amount: HIT.day, label: 'Bonne journée' })
  }
  if (weakDone) {
    const t = weak.times[weak.need - 1]
    // Juste après le coup qui l'a révélé (le match ou la journée).
    hits.push({ at: t.at + 1, date: t.date, kind: 'weak', amount: HIT.weak, label: 'Point faible' })
  }
  hits.sort((a, b) => a.at - b.at)

  let hp = maxHp
  let downAt: number | undefined
  let downDate: ISODate | undefined
  for (const h of hits) {
    if (hp <= 0) break
    hp = Math.max(0, hp - h.amount)
    if (hp === 0) {
      downAt = h.at
      downDate = h.date
    }
  }
  let status: BossStatus = 'fighting'
  if (hp === 0) status = 'down'
  else if (data.truces.includes(monday)) status = 'asleep'
  else if (date > sunday) status = 'fled'
  return { ...base, maxHp, hp, hits, status, downAt, downDate }
}

/** Boss de la semaine de `date` (null avant le début du programme). */
export function bossOfWeek(data: BossData, date: ISODate): BossState | null {
  return computeBoss(data, weekStart(date), date, makeCtx(data))
}

/** Tous les boss depuis le début du programme jusqu'à la semaine de `date`. */
export function allBosses(data: BossData, date: ISODate): BossState[] {
  const ctx = makeCtx(data)
  const out: BossState[] = []
  const first = weekStart(data.profile.programStart)
  for (let ws = first; ws <= weekStart(date); ws = addDays(ws, 7)) {
    const b = computeBoss(data, ws, date, ctx)
    if (b) out.push(b)
  }
  return out
}

/** Boss de la saison en cours (12 étages), dans l'ordre. */
export function seasonBosses(data: BossData, date: ISODate): (BossState | { def: BossDef; future: true; weekStart: ISODate })[] {
  const pos = cyclePosition(data.profile.programStart, date)
  const monday = weekStart(date)
  const ctx = makeCtx(data)
  const startOfSeason = pos.started ? addDays(monday, -7 * (pos.week - 1)) : weekStart(data.profile.programStart)
  return BOSSES.map((def, i) => {
    const ws = addDays(startOfSeason, 7 * i)
    if (ws > monday) return { def, future: true as const, weekStart: ws }
    return computeBoss(data, ws, date, ctx) ?? { def, future: true as const, weekStart: ws }
  })
}

/** Silhouette du boss : l'avatar, en plus massif, plongé dans l'ombre. */
export function bossLook(look: Look, b: BossState): Look {
  return { ...look, mass: Math.min(1.2, 0.85 + b.def.week * 0.03), strength: 1, neck: 1, aura: 1, mood: 'fier' }
}

