/**
 * Inventaire : objets de départ + contenu des coffres + titres de boss
 * (calculé à partir des faits, jamais stocké).
 */
import type { AppData, ISODate } from '../core/types'
import { allBosses, type BossState } from './bosses'
import { STARTER_IDS } from './items'
import { allChests, type Chest, type ChestRoll } from './loot'

export interface Inventory {
  owned: Set<string>
  chests: ChestRoll[]
  /** Boss de toutes les semaines depuis le début du programme. */
  bosses: BossState[]
}

/** Coffre bonus d'un boss vaincu : rare au moins, légendaire pour le Seigneur. */
export function bossChest(b: BossState): Chest | null {
  if (b.status !== 'down' || b.downAt === undefined || !b.downDate) return null
  return { id: `b:${b.id}`, date: b.downDate, at: b.downAt + 2, source: 'boss', floor: b.def.final ? 'legendaire' : 'rare', reasons: [`${b.def.name} vaincu`] }
}

let memo: { key: unknown[]; inv: Inventory } | null = null

/** Recalculé seulement quand les faits utiles changent (mêmes références). */
export function inventory(data: AppData, date: ISODate): Inventory {
  const key = [data.workouts, data.weights, data.handstand, data.checklist, data.truces, data.profile, data.schedules, date]
  if (memo && memo.key.length === key.length && memo.key.every((k, i) => k === key[i])) return memo.inv
  const inv = computeInventory(data, date)
  memo = { key, inv }
  return inv
}

function computeInventory(data: AppData, date: ISODate): Inventory {
  const bosses = allBosses(data, date)
  const extra = bosses.map(bossChest).filter((c): c is Chest => c !== null)
  const chests = allChests(data, extra, date)
  const owned = new Set<string>(STARTER_IDS)
  for (const c of chests) if (c.item) owned.add(c.item.id)
  for (const b of bosses) if (b.status === 'down' && b.def.title) owned.add(b.def.title)
  return { owned, chests, bosses }
}

export function ownedIds(data: AppData, date: ISODate): Set<string> {
  return inventory(data, date).owned
}
