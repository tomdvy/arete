/**
 * Inventaire : objets de départ + contenu des coffres + titres de boss
 * (calculé à partir des faits, jamais stocké).
 */
import type { AppData, ISODate } from '../core/types'
import { STARTER_IDS } from './items'
import { allChests, type ChestRoll } from './loot'

export interface Inventory {
  owned: Set<string>
  chests: ChestRoll[]
}

let memo: { key: unknown[]; inv: Inventory } | null = null

/** Recalculé seulement quand les faits utiles changent (mêmes références). */
export function inventory(data: AppData, date: ISODate): Inventory {
  const key = [data.workouts, data.weights, data.profile, data.schedules, date]
  if (memo && memo.key.every((k, i) => k === key[i])) return memo.inv
  const inv = computeInventory(data, date)
  memo = { key, inv }
  return inv
}

function computeInventory(data: AppData, date: ISODate): Inventory {
  const chests = allChests(data, [], date)
  const owned = new Set<string>(STARTER_IDS)
  for (const c of chests) if (c.item) owned.add(c.item.id)
  return { owned, chests }
}

export function ownedIds(data: AppData, date: ISODate): Set<string> {
  return inventory(data, date).owned
}
