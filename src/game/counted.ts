import { weekStart } from '../core/dates'
import type { WorkoutLog } from '../core/types'

/** Le programme : trois matchs par semaine. */
export const MATCHES_PER_WEEK = 3

/**
 * Matchs qui comptent pour le jeu : un par jour, trois par semaine (lundi →
 * dimanche), dans l'ordre où ils ont été joués. Un match de plus reste dans
 * l'historique et l'elo, mais n'ouvre pas de coffre et ne frappe pas le boss :
 * le jeu pousse à faire la séance, jamais à en faire trop.
 */
export function countedMatchIds(workouts: readonly WorkoutLog[]): Set<string> {
  const out = new Set<string>()
  const days = new Set<string>()
  const perWeek = new Map<string, number>()
  for (const w of [...workouts].sort((a, b) => a.finishedAt - b.finishedAt)) {
    if (days.has(w.date)) continue
    days.add(w.date)
    const ws = weekStart(w.date)
    const n = perWeek.get(ws) ?? 0
    if (n >= MATCHES_PER_WEEK) continue
    perWeek.set(ws, n + 1)
    out.add(w.id)
  }
  return out
}

/** Le prochain match joué ce jour-là ouvrira-t-il un coffre ? */
export function nextMatchCounts(workouts: readonly WorkoutLog[], date: string): boolean {
  if (workouts.some((w) => w.date === date)) return false
  const ws = weekStart(date)
  const days = new Set(workouts.filter((w) => weekStart(w.date) === ws && w.date < date).map((w) => w.date))
  return days.size < MATCHES_PER_WEEK
}
