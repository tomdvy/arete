/**
 * Écran de contrôle PROVISOIRE (étape 2) : vérifie que le cœur logique
 * et la sauvegarde fonctionnent dans le navigateur. Remplacé à l'étape 3
 * par la vraie interface et la scène 3D.
 */
import { useEffect, useMemo } from 'react'
import { today } from './core/dates'
import { regularity } from './core/streak'
import { todayPlan, weekSummary } from './core/summary'
import { computeXP, rankState, trialStats } from './core/xp'
import { useStore } from './store/useStore'

export default function App() {
  const { data, quote, hydrated, open } = useStore()
  useEffect(() => {
    if (hydrated) open()
  }, [hydrated, open])

  const view = useMemo(() => {
    const now = new Date()
    const date = today(now)
    const xp = computeXP(data, date)
    return {
      plan: todayPlan(data, now, date),
      week: weekSummary(data, date),
      rank: rankState(xp.total, trialStats(data, date)),
      xp: xp.total,
      streak: regularity(data, date).current,
    }
  }, [data])

  if (!hydrated) return <p style={{ padding: 24 }}>Chargement…</p>
  return (
    <main style={{ fontFamily: 'system-ui', padding: 24, maxWidth: 520, margin: '0 auto', color: '#F2EEE6', background: '#0B0A09', minHeight: '100vh' }}>
      <h1 style={{ letterSpacing: '0.3em' }}>ΑΡΕΤΗ</h1>
      <p style={{ color: '#A9A296' }}>Étape 2 · écran de contrôle des données</p>
      {quote && (
        <blockquote style={{ borderLeft: '2px solid #D4AF63', paddingLeft: 12 }}>
          « {quote.text} »<br />
          <small style={{ color: '#D4AF63' }}>{quote.author ?? 'Arétè'}{quote.source ? `, ${quote.source}` : ''}</small>
        </blockquote>
      )}
      <h2>Aujourd’hui</h2>
      <p data-testid="week">Semaine {view.plan.week}/12 · {view.plan.plan.phase} · RIR {view.plan.plan.rir}{view.plan.started ? '' : ` · début dans ${view.plan.daysUntilStart} j`}</p>
      <ul>{view.plan.tasks.map((t) => <li key={t.id}>{t.done ? '✓' : '○'} {t.label} · {t.detail}</li>)}</ul>
      <h2>Semaine</h2>
      <p>Séances {view.week.sessions}/{view.week.sessionsTarget} · handstand {view.week.handstandDays} · objectif {view.week.goalPercent} %</p>
      <h2>Kléos</h2>
      <p data-testid="rank">{view.rank.tier.label} · {view.xp} XP · encore {view.rank.xpToNext} XP · série {view.streak} sem.</p>
    </main>
  )
}
