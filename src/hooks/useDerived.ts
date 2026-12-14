/**
 * Données calculées partagées par les écrans (XP, rang, plan du jour…).
 * Recalculées seulement quand les données changent ou quand la date change.
 */
import { useEffect, useMemo, useState } from 'react'
import { today } from '../core/dates'
import { regularity } from '../core/streak'
import { todayPlan, weekSummary } from '../core/summary'
import { computeXP, rankState, sessionsToNext, trialStats } from '../core/xp'
import { useStore } from '../store/useStore'

/** Horloge qui change toutes les minutes (suffisant pour les dates et créneaux). */
export function useClock(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [intervalMs])
  return now
}

export function useDerived() {
  const data = useStore((s) => s.data)
  const now = useClock()
  const date = today(now)
  const hour = now.getHours()
  return useMemo(() => {
    const at = new Date(now)
    const xp = computeXP(data, date)
    const stats = trialStats(data, date)
    const rank = rankState(xp.total, stats)
    return {
      now: at,
      date,
      xp,
      stats,
      rank,
      sessionsToNext: sessionsToNext(xp, rank),
      reg: regularity(data, date),
      plan: todayPlan(data, at, date),
      week: weekSummary(data, date),
    }
    // L'heure suffit : inutile de tout recalculer chaque minute.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, date, hour])
}
