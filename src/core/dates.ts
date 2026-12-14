/**
 * Utilitaires de dates en heure LOCALE.
 *
 * On manipule des chaînes "AAAA-MM-JJ" : c'est lisible dans l'export JSON,
 * comparable directement (ordre alphabétique = ordre chronologique) et
 * insensible aux changements d'heure été/hiver.
 */
import type { ISODate } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Date JS → "AAAA-MM-JJ" (heure locale). */
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "AAAA-MM-JJ" → Date à midi local (midi évite tout piège d'heure d'été). */
export function fromISO(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function today(now: Date = new Date()): ISODate {
  return toISO(now)
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Nombre de jours entre deux dates (b - a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000)
}

/** Jour de la semaine, 0 = lundi … 6 = dimanche. */
export function weekday(iso: ISODate): number {
  return (fromISO(iso).getDay() + 6) % 7
}

/** Lundi de la semaine contenant cette date. */
export function weekStart(iso: ISODate): ISODate {
  return addDays(iso, -weekday(iso))
}

/** Les 7 dates (lundi → dimanche) d'une semaine. */
export function weekDays(monday: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** Lundi suivant (ou aujourd'hui si on est lundi). */
export function nextMonday(iso: ISODate): ISODate {
  const wd = weekday(iso)
  return wd === 0 ? iso : addDays(iso, 7 - wd)
}

export const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
export const DAY_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

/** "mercredi 16 déc." */
export function formatShort(iso: ISODate): string {
  const d = fromISO(iso)
  return `${DAY_NAMES[weekday(iso)].toLowerCase()} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "16 déc." */
export function formatDayMonth(iso: ISODate): string {
  const d = fromISO(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
