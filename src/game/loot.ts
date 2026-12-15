/**
 * Coffres : un par match terminé (deux les soirs de Lune de sang), plus un
 * par boss vaincu. Rareté et contenu sont tirés à partir de l'identifiant du
 * coffre : le même historique donne toujours la même collection.
 *
 * Planchers (jamais de baisse) : 3/3 objectifs → rare ; défi réussi → épique ;
 * 7 coffres sans épique → le 8e est épique (pitié) ; boss → rare (final : légendaire).
 */
import type { AppData, ISODate } from '../core/types'
import { CHEST_POOL, RARITIES, RARITY_RANK, STARTER_IDS, type Item, type Rarity } from './items'
import { countedMatchIds } from './counted'
import { isBloodMoon } from './moon'
import { challengeDone, challengeOf, evaluateObjectives } from './objectives'
import { hash, rand } from './rng'

export interface Chest {
  id: string
  date: ISODate
  /** Ordre chronologique. */
  at: number
  source: 'match' | 'lune' | 'boss'
  workoutId?: string
  floor: Rarity
  reasons: string[]
}

export interface ChestRoll extends Chest {
  rarity: Rarity
  /** null = collection de cette rareté (et des voisines) complète. */
  item: Item | null
  pity: boolean
}

/** Probabilités de base (cumulées) : commun 62 %, rare 26 %, épique 9 %, légendaire 3 %. */
const CUMUL: [Rarity, number][] = [['commun', 0.62], ['rare', 0.88], ['epique', 0.97], ['legendaire', 1]]
export const PITY_AFTER = 7

const maxR = (a: Rarity, b: Rarity): Rarity => (RARITY_RANK[a] >= RARITY_RANK[b] ? a : b)

export function baseRarity(id: string): Rarity {
  const r = rand(`coffre:${id}`)
  return CUMUL.find(([, c]) => r < c)![0]
}

type GameData = Pick<AppData, 'workouts' | 'weights' | 'profile' | 'schedules'>

/** Coffres gagnés par les matchs (et la Lune de sang). */
export function matchChests(data: GameData): Chest[] {
  const out: Chest[] = []
  const sorted = [...data.workouts].sort((a, b) => a.finishedAt - b.finishedAt)
  const moonUsed = new Set<string>()
  const counted = countedMatchIds(sorted)
  for (const w of sorted) {
    if (!counted.has(w.id)) continue
    const before = { ...data, workouts: sorted.filter((x) => x.finishedAt < w.finishedAt) }
    const reasons = ['Match terminé']
    let floor: Rarity = 'commun'
    const objs = evaluateObjectives(before, w)
    if (objs.every((o) => o.done)) {
      floor = 'rare'
      reasons.push('3/3 objectifs : rare minimum')
    }
    const c = challengeOf(data, w.date)
    if (c && !sorted.some((x) => x.date === w.date && x.finishedAt < w.finishedAt) && challengeDone(before, c, w)) {
      floor = maxR(floor, 'epique')
      reasons.push('Défi surprise réussi : épique minimum')
    }
    out.push({ id: `m:${w.id}`, date: w.date, at: w.finishedAt, source: 'match', workoutId: w.id, floor, reasons })
    if (isBloodMoon(w.date, data.profile) && !moonUsed.has(w.date)) {
      moonUsed.add(w.date)
      out.push({ id: `l:${w.id}`, date: w.date, at: w.finishedAt + 1, source: 'lune', workoutId: w.id, floor: 'commun', reasons: ['Lune de sang : coffre bonus'] })
    }
  }
  return out
}

/**
 * Tire le contenu de tous les coffres, dans l'ordre : un objet pas encore
 * possédé de la rareté tirée, sinon de la rareté voisine (au-dessus d'abord).
 */
export function rollChests(chests: Chest[]): ChestRoll[] {
  const owned = new Set(STARTER_IDS)
  const out: ChestRoll[] = []
  let sinceEpic = 0
  for (const c of [...chests].sort((a, b) => a.at - b.at)) {
    let rarity = maxR(baseRarity(c.id), c.floor)
    let pity = false
    if (sinceEpic >= PITY_AFTER && RARITY_RANK[rarity] < RARITY_RANK.epique) {
      rarity = 'epique'
      pity = true
    }
    const order = [rarity, ...RARITIES.filter((r) => RARITY_RANK[r] > RARITY_RANK[rarity]), ...RARITIES.filter((r) => RARITY_RANK[r] < RARITY_RANK[rarity]).reverse()]
    let item: Item | null = null
    for (const r of order) {
      const pool = CHEST_POOL.filter((i) => i.rarity === r && !owned.has(i.id))
      if (pool.length) {
        item = pool[hash(`objet:${c.id}`) % pool.length]
        break
      }
    }
    if (item) owned.add(item.id)
    sinceEpic = RARITY_RANK[rarity] >= RARITY_RANK.epique ? 0 : sinceEpic + 1
    out.push({ ...c, rarity, item, pity, reasons: pity ? [...c.reasons, `${PITY_AFTER} coffres sans épique : épique garanti`] : c.reasons })
  }
  return out
}

/** Tous les coffres (matchs + boss) jusqu'à `date`, tirés. */
export function allChests(data: GameData, extra: Chest[] = [], date?: ISODate): ChestRoll[] {
  const list = [...matchChests(data), ...extra].filter((c) => !date || c.date <= date)
  return rollChests(list)
}
