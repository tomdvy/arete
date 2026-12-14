import * as A from '../core/actions'
import { formatShort, weekStart } from '../core/dates'
import { assignTypes, planFromData, SLOT_LABEL } from '../core/planner'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { useDerived } from './useDerived'

/**
 * Proposition de réorganisation quand un match prévu est passé sans être joué.
 * Retourne les matchs proposés et une fonction pour l'appliquer.
 */
export function useReplan() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const toast = useUI((s) => s.toast)
  const sessions = d.plan.missed.length ? assignTypes(planFromData(data, d.now, d.date).sessions, data.workouts) : []
  const run = () => {
    const ws = weekStart(d.date)
    // On garde les matchs passés (joués ou manqués) : replanifier ne fait pas
    // disparaître la perte, seul le match rattrapé la rend.
    const past = (data.schedules[ws]?.planned ?? []).filter((p) => p.date < d.date)
    const played = data.workouts.filter((w) => weekStart(w.date) === ws).map((w) => ({ date: w.date, slot: 'soir' as const }))
    const byDate = new Map([...played, ...past, ...sessions.map(({ date, slot }) => ({ date, slot }))].map((p) => [p.date, p]))
    apply((x) => A.applyPlan(x, ws, [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))))
    toast('Semaine réorganisée', 'calendar')
  }
  // Proposition déjà appliquée : tous les matchs proposés sont au planning.
  const planned = data.schedules[weekStart(d.date)]?.planned ?? []
  const applied = sessions.length > 0 && sessions.every((s) => planned.some((p) => p.date === s.date))
  const text = sessions.map((s) => `${s.type} ${formatShort(s.date)} (${SLOT_LABEL[s.slot].toLowerCase()})`).join(', ')
  return { sessions, run, text, applied }
}
