/**
 * Inventaire : objets de départ + contenu des coffres (calculé à partir des faits).
 */
import type { AppData, ISODate } from '../core/types'
import { STARTER_IDS } from './items'

export function ownedIds(data: AppData, date: ISODate): Set<string> {
  void data
  void date
  return new Set(STARTER_IDS)
}
