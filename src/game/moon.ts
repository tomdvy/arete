/**
 * Lune de sang : une fois par mois, un des jours de match habituels.
 * Ce jour-là, le match rapporte deux coffres. Pas d'annonce la veille.
 */
import { weekday } from '../core/dates'
import type { ISODate, Profile } from '../core/types'
import { hash } from './rng'

/** Jour de Lune de sang du mois de `date` (ou null si aucun jour de match habituel). */
export function bloodMoonOf(date: ISODate, profile: Pick<Profile, 'defaultDays'>): ISODate | null {
  const month = date.slice(0, 7)
  const [y, m] = month.split('-').map(Number)
  const days = new Date(y, m, 0).getDate()
  const candidates: ISODate[] = []
  for (let d = 1; d <= days; d++) {
    const iso = `${month}-${String(d).padStart(2, '0')}`
    if (profile.defaultDays.includes(weekday(iso))) candidates.push(iso)
  }
  if (!candidates.length) return null
  return candidates[hash(`lune:${month}`) % candidates.length]
}

export const isBloodMoon = (date: ISODate, profile: Pick<Profile, 'defaultDays'>) => bloodMoonOf(date, profile) === date
