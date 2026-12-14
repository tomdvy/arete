/**
 * Choix du joueur dans le jeu (fonctions pures, comme core/actions).
 */
import type { AppData } from '../core/types'
import type { GearSlot } from './items'

export function equip(data: AppData, slot: GearSlot, id: string | null): AppData {
  const equipped = { ...data.game.equipped }
  if (id) equipped[slot] = id
  else delete equipped[slot]
  return { ...data, game: { ...data.game, equipped } }
}

export function setTitle(data: AppData, id: string | null): AppData {
  return { ...data, game: { ...data.game, title: id } }
}

export function setBackground(data: AppData, id: string): AppData {
  return { ...data, game: { ...data.game, background: id } }
}
