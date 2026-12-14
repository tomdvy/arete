/**
 * Mémoire de ce que le jeu a déjà montré (coffres, boss, chapitres).
 * Première fois (aucune mémoire) : on initialise sans rien rejouer.
 */
import type { AppData, GameSeen, ISODate } from '../core/types'
import { useStore } from '../store/useStore'
import { inventory } from './inventory'
import type { ChestRoll } from './loot'

const empty = (): GameSeen => ({ chests: [], bosses: {}, chapters: 0 })

export function patchSeen(fn: (s: GameSeen) => GameSeen) {
  useStore.getState().apply((d: AppData) => ({ ...d, gameSeen: fn(d.gameSeen ?? empty()) }))
}

/**
 * Coffres pas encore ouverts à l'écran, marqués comme vus.
 * `initIfEmpty` : sans mémoire, tout l'historique est considéré comme vu.
 */
export function takeNewChests(date: ISODate): ChestRoll[] {
  const { data } = useStore.getState()
  const { chests } = inventory(data, date)
  if (!data.gameSeen) {
    patchSeen((s) => ({ ...s, chests: chests.map((c) => c.id) }))
    return []
  }
  const seen = new Set(data.gameSeen.chests)
  const fresh = chests.filter((c) => !seen.has(c.id))
  if (fresh.length) patchSeen((s) => ({ ...s, chests: [...s.chests, ...fresh.map((c) => c.id)] }))
  return fresh
}
