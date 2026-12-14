/**
 * Accueil : le tableau de bord du joueur.
 * À gauche, ce qu'il faut faire (prochain match, quêtes du jour, alertes) ;
 * à droite, où on en est (rang, courbe d'elo, série, phrase du jour).
 */
import { motion } from 'motion/react'
import * as A from '../core/actions'
import { diffDays, formatShort, weekday, weekStart } from '../core/dates'
import { ELO_RULES } from '../core/elo'
import { HANDSTAND_WEEK } from '../core/handstand'
import { SLOT_LABEL } from '../core/planner'
import { buildSession } from '../core/program'
import { reviewAvailableFor } from '../core/summary'
import { calorieAdvice, currentKcal, medicalAlert } from '../core/weight'
import { XP_RULES } from '../core/xp'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { MODE, prFor } from '../ui/game'
import { Icon, type IconName } from '../ui/Icon'
import { Button, Card, CardHead, Check, Delta, Pips, QuoteBlock, Stat, Tag } from '../ui/kit'
import { kg, signed } from '../ui/format'
import { useReplan } from '../hooks/useReplan'
import { EloSpark, Flame, RankCard } from './shared'
import { HomeHero } from '../game/HomeHero'
import { BossCard } from '../game/BossCard'

export function Home() {
  return (
    <div className="screen grid-12">
      <div className="span-12"><HomeHero /></div>
      <div className="span-8 col-stack">
        <NextMatch />
        <BossCard delay={0.04} />
        <MissedMatch />
        <Quests />
        <Alerts />
      </div>
      <div className="span-4 col-stack">
        <RankCard delay={0.05} />
        <EloCard />
        <StreakCard />
        <QuoteCard />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Prochain match
// ---------------------------------------------------------------------------

function NextMatch() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const { openModal, setWorkoutOpen } = useUI()
  const { plan, elo } = d
  const active = data.active

  if (active) {
    const total = active.exercises.reduce((n, e) => n + e.sets.length, 0)
    const done = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
    return (
      <Card tone="accent" hud className="match-card">
        <div className="eyebrow accent"><span className="live-dot" /> Match en cours</div>
        <h2 className="match-title">{active.type} — {MODE[active.type].name}</h2>
        <p className="muted">{done} / {total} séries validées · sauvegardé automatiquement</p>
        <div className="row" style={{ marginTop: 18 }}>
          <Button variant="primary" size="xl" icon="play" kbd="L" onClick={() => setWorkoutOpen(true)}>Reprendre</Button>
        </div>
      </Card>
    )
  }

  if (plan.workout && plan.workoutDone) {
    const todays = data.workouts.filter((w) => w.date === d.date)
    const last = todays.at(-1)!
    const step = elo.steps.find((s) => s.workoutId === last.id)
    const minutes = Math.round((last.finishedAt - last.startedAt) / 60000)
    const volume = last.exercises.reduce((v, e) => v + e.sets.reduce((s, x) => s + x.weightKg * x.reps, 0), 0)
    return (
      <Card tone="win" hud className="match-card">
        <div className="row between">
          <div className="eyebrow win">Victoire · aujourd’hui</div>
          {step && <Delta value={step.after.elo - step.before.elo} size="lg" />}
        </div>
        <h2 className="match-title">{last.type} — {MODE[last.type].name}</h2>
        <div className="match-stats">
          <Stat label="Durée">{minutes > 0 && minutes < 300 ? `${minutes} min` : '—'}</Stat>
          <Stat label="Volume">{Math.round(volume).toLocaleString('fr-FR')}<small> kg</small></Stat>
          <Stat label="Séries">{last.exercises.reduce((n, e) => n + e.sets.length, 0)}</Stat>
        </div>
        <p className="muted small" style={{ marginTop: 14 }}>
          {plan.nextWorkout ? `Prochain match : ${plan.nextWorkout.type} — ${MODE[plan.nextWorkout.type].name}, ${formatShort(plan.nextWorkout.date)}.` : 'Récupère : mange, dors, c’est là que tu prends du muscle.'}
        </p>
      </Card>
    )
  }

  if (plan.workout) {
    const w = plan.workout
    const exercises = buildSession(w.type, plan.week, w.busy)
    const bonus = d.week.sessions === 2 ? Math.round(XP_RULES.weekComplete * d.xp.currentMultiplier) : 0
    const gain = prFor(elo, Math.round((w.busy ? XP_RULES.workoutBusy : XP_RULES.workout) * d.xp.currentMultiplier) + bonus)
    return (
      <Card tone="accent" hud className="match-card">
        <div className="row between">
          <div className="eyebrow accent">Match du jour{w.slot ? ` · ${SLOT_LABEL[w.slot].toLowerCase()}` : ''}</div>
          <div className="row" style={{ gap: 6 }}>
            {plan.plan.deload && <Tag tone="accent">Décharge</Tag>}
            {w.busy && <Tag tone="warn">Version courte</Tag>}
            {gain > 0 && <Tag tone="win" icon="arrowUp">Victoire ≈ +{gain} PR</Tag>}
          </div>
        </div>
        <h2 className="match-title">{w.type} — {MODE[w.type].name}</h2>
        <p className="muted">{w.exercises} exercices · ~{w.minutes} min · RIR {plan.plan.rir}{bonus ? ' · 3e match : bonus de semaine complète' : ''}</p>
        <ol className="match-list">
          {exercises.map(({ exercise, sets }) => (
            <li key={exercise.id}><span className={`role-dot ${exercise.role}`} />{exercise.name}<span className="num faint">{sets}×{exercise.reps[0]}–{exercise.reps[1]}</span></li>
          ))}
        </ol>
        <div className="row" style={{ marginTop: 20 }}>
          <Button variant="primary" size="xl" icon="play" kbd="L" onClick={() => openModal({ id: 'lobby' })}>Lancer</Button>
          <span className="tiny faint">Charges préremplies d’après ton dernier match</span>
        </div>
      </Card>
    )
  }

  // Jour de repos
  const next = plan.nextWorkout
  return (
    <Card tone="raised" hud className="match-card">
      <div className="eyebrow">Jour de repos</div>
      <h2 className="match-title">Récupération</h2>
      <p className="muted">
        {next
          ? <>Prochain match : <b>{next.type} — {MODE[next.type].name}</b>, {formatShort(next.date)} ({SLOT_LABEL[next.slot].toLowerCase()}). Le muscle se construit pendant le repos.</>
          : d.week.sessions >= 3 ? 'Semaine complète. Mange, dors, savoure : la série continue.' : 'Aucun match planifié : ouvre le planning pour placer tes matchs.'}
      </p>
      {!plan.started && <p className="small faint" style={{ marginTop: 6 }}>La saison 1 commence dans {plan.daysUntilStart} jour{plan.daysUntilStart > 1 ? 's' : ''}. Tu peux jouer avant pour trouver tes charges.</p>}
      <div className="row" style={{ marginTop: 18 }}>
        <Button variant="outline" icon="calendar" onClick={() => useUI.getState().setTab('planning')}>Planning</Button>
        <Button variant="quiet" icon="play" onClick={() => openModal({ id: 'lobby' })}>Match bonus</Button>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Match manqué : perte honnête, sans culpabilité, avec une solution
// ---------------------------------------------------------------------------

function MissedMatch() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const toast = useUI((s) => s.toast)
  const replan = useReplan()
  const { elo, plan, reg } = d
  if (data.active || elo.missedThisWeek === 0) return null

  const lost = prFor(elo, -elo.missedThisWeek * ELO_RULES.missedSession)
  const back = prFor(elo, elo.missedThisWeek * ELO_RULES.missedSession)
  const next = replan.sessions[0] ?? plan.nextWorkout
  const ws = weekStart(d.date)
  const shielded = data.truces.includes(ws)

  return (
    <Card tone="loss" className="missed">
      <CardHead
        icon="flag"
        eyebrow={<span className="loss">Match manqué</span>}
        title={elo.missedThisWeek > 1 ? `${elo.missedThisWeek} matchs prévus n’ont pas été joués` : 'Un match prévu n’a pas été joué'}
        action={<Delta value={lost} size="lg" />}
      />
      <p className="small muted">
        La perte est provisoire : rattrape le match cette semaine et les points reviennent.
        {next ? <> <b className="win">Rattrape-toi : prochain match {formatShort(next.date)} → +{back} PR récupérés</b>, plus le gain de la victoire.</> : ' Plus de créneau possible cette semaine : un bouclier protège ton rang.'}
      </p>
      <div className="row" style={{ marginTop: 14 }}>
        {replan.sessions.length > 0 && !replan.applied && <Button variant="outline" icon="refresh" onClick={replan.run}>Replanifier ({replan.text})</Button>}
        {replan.applied && <Tag tone="accent" icon="check">Replanifié</Tag>}
        {!shielded && reg.trucesAvailable > 0 && (
          <Button variant="quiet" icon="shield" onClick={() => { apply((x) => A.toggleTruce(x, ws)); toast('Bouclier posé : rang protégé cette semaine', 'shield') }}>
            Utiliser un bouclier ({reg.trucesAvailable})
          </Button>
        )}
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Quêtes du jour
// ---------------------------------------------------------------------------

function Quests() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { openModal, setTab } = useUI()
  const check = data.checklist[d.date] ?? { protein: false, shake: false, sleep: false }
  const m = d.xp.currentMultiplier
  const pr = (xp: number) => Math.max(1, prFor(d.elo, Math.round(xp * m)))
  const hs = d.plan.tasks.find((t) => t.id === 'handstand')!
  const weigh = d.plan.tasks.find((t) => t.id === 'weight')
  const hsDays = d.week.handstandDays

  const quests: { id: string; icon: IconName; label: string; detail: string; done: boolean; reward: number; action: () => void; check?: boolean }[] = [
    { id: 'handstand', icon: 'handstand', label: 'Handstand', detail: `${hs.detail.split(' · ')[0]} · ${hsDays}/${HANDSTAND_WEEK.min}–${HANDSTAND_WEEK.max} cette semaine`, done: hs.done, reward: pr(XP_RULES.handstand), action: () => setTab('balance') },
    ...(weigh ? [{ id: 'weight', icon: 'scale' as IconName, label: 'Pesée du matin', detail: weigh.detail, done: weigh.done, reward: pr(XP_RULES.weighIn), action: () => openModal({ id: 'weigh' }) }] : []),
    { id: 'protein', icon: 'protein', label: `Protéines ${data.profile.proteinTarget} g`, detail: 'Viande, œufs, laitages, shake', done: check.protein, reward: pr(XP_RULES.checkItem), action: () => apply((x) => A.toggleCheck(x, d.date, 'protein')), check: true },
    { id: 'shake', icon: 'shake', label: 'Shake maison', detail: 'Lait, flocons d’avoine, banane, beurre de cacahuète', done: check.shake, reward: pr(XP_RULES.checkItem), action: () => apply((x) => A.toggleCheck(x, d.date, 'shake')), check: true },
    { id: 'sleep', icon: 'moon', label: '7 h de sommeil ou plus', detail: 'La récupération, c’est l’entraînement invisible', done: check.sleep, reward: pr(XP_RULES.checkItem), action: () => apply((x) => A.toggleCheck(x, d.date, 'sleep')), check: true },
  ]
  const done = quests.filter((q) => q.done).length
  const all = done === quests.length

  return (
    <Card delay={0.05} className={`quests ${all ? 'complete' : ''}`}>
      <CardHead
        icon="target"
        eyebrow="Quêtes du jour"
        title={all ? 'Toutes les quêtes sont faites' : `${done} / ${quests.length} faites`}
        action={<Pips value={done} total={quests.length} tone={all ? 'gold' : 'accent'} />}
      />
      <div className="quest-list">
        {quests.map((q) => (
          <div key={q.id} className={`quest ${q.done ? 'done' : ''}`}>
            {q.check ? (
              <Check on={q.done} label={q.label} onClick={q.action} />
            ) : (
              <span className={`check ${q.done ? 'on' : ''}`} aria-hidden="true"><Icon name="check" size={14} weight={2.8} /></span>
            )}
            <Icon name={q.icon} size={18} className="quest-icon" />
            <div className="grow">
              <div className="quest-label">{q.label}</div>
              <div className="tiny faint">{q.detail}</div>
            </div>
            <span className={`quest-reward num ${q.done ? 'win' : ''}`}>+{q.reward} PR</span>
            {!q.check && !q.done && <Button size="sm" variant="ghost" onClick={q.action}>{q.id === 'weight' ? 'Peser' : 'Ouvrir'}</Button>}
          </div>
        ))}
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Alertes : bilan du dimanche, conseil calorique, alerte médicale
// ---------------------------------------------------------------------------

function Alerts() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { openModal, toast } = useUI()
  const advice = calorieAdvice(data, d.date)
  const adviceShown = advice && !data.dismissed[advice.id]
  const medical = medicalAlert(data.weights, d.date) && !(data.dismissed.medical && diffDays(data.dismissed.medical, d.date) < 14)
  const reviewWeek = reviewAvailableFor(d.now, d.date)
  if (!adviceShown && !medical && !reviewWeek) return null
  return (
    <>
      {reviewWeek && (
        <Card tone="gold" delay={0.1}>
          <button className="row between" style={{ width: '100%' }} onClick={() => openModal({ id: 'review', weekStart: reviewWeek })}>
            <div className="row">
              <span className="card-icon gold"><Icon name="trophy" size={18} /></span>
              <div>
                <div className="eyebrow gold">{weekday(d.date) === 6 ? 'Dimanche soir' : 'Semaine écoulée'}</div>
                <h3 className="card-title">Le bilan de ta semaine est prêt</h3>
              </div>
            </div>
            <Icon name="chevronRight" />
          </button>
        </Card>
      )}
      {adviceShown && advice && (
        <Card tone="raised" delay={0.12}>
          <CardHead icon="flame" eyebrow="Conseil nutrition" title={advice.title} />
          <p className="small muted">{advice.message}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <Button variant="outline" onClick={() => {
              const kcal = currentKcal(data) + advice.delta
              apply((x) => A.dismiss(A.changeCalories(x, kcal, advice.title, d.date), advice.id, d.date))
              toast(`Nouvel objectif : ${kcal} kcal`, 'flame')
            }}>Appliquer ({currentKcal(data) + advice.delta} kcal)</Button>
            <Button variant="quiet" onClick={() => apply((x) => A.dismiss(x, advice.id, d.date))}>Plus tard</Button>
          </div>
        </Card>
      )}
      {medical && (
        <Card tone="raised" delay={0.14}>
          <CardHead icon="info" eyebrow={<span style={{ color: 'var(--warn)' }}>Santé</span>} title="Parles-en à ton médecin" />
          <p className="small muted">
            Après 4 semaines, ton poids moyen ne monte pas malgré tes efforts. Après une maladie, c’est un signal à faire vérifier : un bilan simple peut tout débloquer. Ce n’est pas un échec, c’est une information.
          </p>
          <Button variant="quiet" style={{ marginTop: 8 }} onClick={() => apply((x) => A.dismiss(x, 'medical', d.date))}>C’est noté</Button>
        </Card>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// Colonne de droite
// ---------------------------------------------------------------------------

function EloCard() {
  const d = useDerived()
  const setTab = useUI((s) => s.setTab)
  const recent = d.elo.steps.filter((s) => s.date >= weekStart(d.date) || s.date >= d.date)
  return (
    <Card delay={0.1}>
      <CardHead eyebrow="Elo · 8 semaines" action={<button className="card-link inline" onClick={() => setTab('career')}>Détail <Icon name="chevronRight" size={13} /></button>} />
      <EloSpark d={d} />
      <div className="row between tiny faint" style={{ marginTop: 8 }}>
        <span>Cette semaine</span>
        <span className="row" style={{ gap: 8 }}>
          <span className="win num">+{d.elo.week.gained}</span>
          {d.elo.week.lost > 0 && <span className="loss num">−{d.elo.week.lost}</span>}
          <span className="faint">({recent.length} évén.)</span>
        </span>
      </div>
    </Card>
  )
}

function StreakCard() {
  const d = useDerived()
  const { reg, week } = d
  return (
    <Card delay={0.15}>
      <div className="row" style={{ gap: 14 }}>
        <Flame streak={reg.current} size={52} />
        <div className="grow">
          <div className="eyebrow">Série</div>
          <div className="streak-value"><span className="num">{reg.current}</span> semaine{reg.current > 1 ? 's' : ''} complète{reg.current > 1 ? 's' : ''}</div>
          <div className="tiny faint">Record : <span className="num">{reg.best}</span> · Boucliers : <span className="num">{reg.trucesAvailable}</span></div>
        </div>
      </div>
      <div className="week-mini">
        <Stat label="Matchs" foot={<Pips value={week.sessions} total={3} />}>{week.sessions}<small>/3</small></Stat>
        <Stat label="Handstand" foot={<Pips value={Math.min(week.handstandDays, 5)} total={5} tone="gold" />}>{week.handstandDays}<small>/3–5</small></Stat>
        <Stat label="Poids moyen" foot={week.avgWeight !== null && week.previousAvg !== null ? `${signed(week.avgWeight - week.previousAvg, 2)} kg` : 'pèse-toi 3×'}>
          {week.avgWeight !== null ? <>{kg(week.avgWeight)}<small> kg</small></> : '—'}
        </Stat>
      </div>
    </Card>
  )
}

function QuoteCard() {
  const quote = useStore((s) => s.quote)
  const situation = useStore((s) => s.situation)
  const q = situation?.quote ?? quote
  if (!q) return null
  return (
    <Card delay={0.2} className="quote-card">
      <div className="eyebrow" style={{ marginBottom: 10 }}>{situation?.headline ?? 'Phrase du jour'}</div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <QuoteBlock quote={q} size="sm" />
      </motion.div>
    </Card>
  )
}
