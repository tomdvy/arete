/**
 * Aujourd'hui : ce qu'il faut faire, visible en une seconde.
 */
import { motion } from 'motion/react'
import * as A from '../core/actions'
import { diffDays, formatShort, weekday, weekStart } from '../core/dates'
import { planFromData, assignTypes, SLOT_LABEL } from '../core/planner'
import { reviewAvailableFor } from '../core/summary'
import { calorieAdvice, currentKcal, medicalAlert } from '../core/weight'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, Check, Counter, Dots, IconButton, Meander, Panel, PanelTitle, QuoteBlock, Stat } from '../ui/kit'
import { kg, signed } from '../ui/format'
import { ScreenHeader } from './shared'

export function Today() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const quote = useStore((s) => s.quote)
  const situation = useStore((s) => s.situation)
  const { openSheet, setTab, toast } = useUI()
  const { plan, week, rank } = d
  const check = data.checklist[d.date] ?? { protein: false, shake: false, sleep: false }

  const advice = calorieAdvice(data, d.date)
  const adviceShown = advice && !data.dismissed[advice.id]
  const medical = medicalAlert(data.weights, d.date) && !(data.dismissed.medical && diffDays(data.dismissed.medical, d.date) < 14)
  const reviewWeek = reviewAvailableFor(d.now, d.date)

  // Proposition de réorganisation quand une séance a été ratée.
  const replan = plan.missed.length ? assignTypes(planFromData(data, d.now, d.date).sessions, data.workouts) : []

  const dateLabel = formatShort(d.date)
  return (
    <>
      <ScreenHeader
        eyebrow={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        title="Aujourd’hui"
        sub={plan.started ? `Semaine ${plan.week} / 12 · ${plan.plan.phase}` : `Le programme commence dans ${plan.daysUntilStart} jour${plan.daysUntilStart > 1 ? 's' : ''}`}
        actions={
          <>
            <IconButton icon="calendar" label="Ma semaine" onClick={() => openSheet({ id: 'week' })} />
            <IconButton icon="settings" label="Réglages" onClick={() => openSheet({ id: 'settings' })} />
          </>
        }
      />

      {/* Séance du jour */}
      <Panel className={`hero ${plan.workout && !plan.workoutDone ? 'gold' : ''}`} delay={0.05}>
        {data.active ? (
          <>
            <div className="eyebrow">Séance en cours</div>
            <h2 className="engraved" style={{ fontSize: 30, margin: '8px 0 4px' }}>Séance {data.active.type}</h2>
            <p className="muted small">Ta séance est sauvegardée, reprends où tu en étais.</p>
            <Button variant="primary" size="lg" block icon="play" style={{ marginTop: 16 }} onClick={() => useUI.getState().setWorkoutOpen(true)}>
              Reprendre la séance
            </Button>
          </>
        ) : plan.workout ? (
          plan.workoutDone ? (
            <div className="row" style={{ gap: 16 }}>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.3 }} className="check on" style={{ width: 54, height: 54 }}>
                <Icon name="check" size={28} weight={2.4} />
              </motion.div>
              <div className="grow">
                <div className="eyebrow">Gravé dans le marbre</div>
                <h2 className="engraved" style={{ fontSize: 24, marginTop: 6 }}>Séance {plan.workout.type} faite</h2>
                <p className="muted small" style={{ marginTop: 4 }}>
                  {plan.nextWorkout ? `Prochaine : ${formatShort(plan.nextWorkout.date)}` : 'Repos bien mérité.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="row between">
                <div className="eyebrow">{plan.workout.slot ? `Ce ${SLOT_LABEL[plan.workout.slot].toLowerCase()}` : 'Aujourd’hui'}</div>
                <div className="row" style={{ gap: 6 }}>
                  {plan.plan.deload && <span className="chip blue">Décharge</span>}
                  {plan.workout.busy && <span className="chip terra">Version courte</span>}
                </div>
              </div>
              <h2 className="engraved" style={{ fontSize: 34, margin: '10px 0 6px' }}>Séance {plan.workout.type}</h2>
              <p className="muted">
                {plan.workout.exercises} exercices · ~{plan.workout.minutes} min · RIR {plan.plan.rir}
              </p>
              <Button variant="primary" size="lg" block icon="play" style={{ marginTop: 18 }} onClick={() => openSheet({ id: 'startWorkout' })}>
                Commencer la séance
              </Button>
            </>
          )
        ) : (
          <>
            <div className="eyebrow">Jour de repos</div>
            <h2 className="engraved" style={{ fontSize: 26, margin: '10px 0 6px' }}>Récupère</h2>
            <p className="muted">
              {plan.nextWorkout
                ? `Prochaine séance ${plan.nextWorkout.type} : ${formatShort(plan.nextWorkout.date)}, ${SLOT_LABEL[plan.nextWorkout.slot].toLowerCase()}.`
                : week.sessions >= 3 ? 'Semaine complète. Mange, dors, savoure.' : 'Planifie ta semaine pour placer tes séances.'}
            </p>
            <div className="row" style={{ marginTop: 14, gap: 8 }}>
              <Button variant="ghost" icon="calendar" onClick={() => openSheet({ id: 'week' })}>Ma semaine</Button>
              <Button variant="quiet" onClick={() => openSheet({ id: 'startWorkout' })}>Séance quand même</Button>
            </div>
          </>
        )}
      </Panel>

      {/* Séance ratée : jamais de culpabilité, une solution. */}
      {plan.missed.length > 0 && !data.active && (
        <Panel delay={0.1}>
          <PanelTitle eyebrow="Pas de souci" title="Une séance a glissé" />
          <p className="small muted">
            {replan.length
              ? `Je te propose : ${replan.map((s) => `${s.type} ${formatShort(s.date).split(' ')[0]} ${SLOT_LABEL[s.slot].toLowerCase()}`).join(', ')}.`
              : 'Plus assez de jours cette semaine : pose une Trêve olympique pour protéger ta série.'}
          </p>
          <div className="row" style={{ marginTop: 12 }}>
            {replan.length > 0 && (
              <Button variant="outline" icon="refresh" onClick={() => {
                apply((x) => A.applyPlan(x, weekStart(d.date), [...replan.map(({ date, slot }) => ({ date, slot })), ...data.workouts.filter((w) => weekStart(w.date) === weekStart(d.date)).map((w) => ({ date: w.date, slot: 'soir' as const }))]))
                toast('Semaine réorganisée', 'calendar')
              }}>Réorganiser</Button>
            )}
            <Button variant="quiet" onClick={() => openSheet({ id: 'week' })}>Voir la semaine</Button>
          </div>
        </Panel>
      )}

      {/* Phrase de situation, ou phrase du jour */}
      {(situation || quote) && (
        <Panel className="tight" delay={0.12} style={{ padding: '18px 18px 16px' }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>{situation?.headline ?? 'Phrase du jour'}</div>
          <QuoteBlock quote={situation?.quote ?? quote!} size="sm" />
        </Panel>
      )}

      {/* Bilan du dimanche */}
      {reviewWeek && (
        <Panel delay={0.14} className="gold">
          <button className="row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => openSheet({ id: 'review', weekStart: reviewWeek })}>
            <div>
              <div className="eyebrow">{weekday(d.date) === 6 ? 'Dimanche soir' : 'Semaine écoulée'}</div>
              <h3 style={{ marginTop: 4 }}>Le bilan de ta semaine est prêt</h3>
            </div>
            <Icon name="chevronRight" />
          </button>
        </Panel>
      )}

      {/* Conseils automatiques */}
      {adviceShown && advice && (
        <Panel delay={0.16}>
          <PanelTitle eyebrow="Conseil nutrition" title={advice.title} />
          <p className="small muted">{advice.message}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <Button variant="outline" onClick={() => {
              const kcal = currentKcal(data) + advice.delta
              apply((x) => A.dismiss(A.changeCalories(x, kcal, advice.title, d.date), advice.id, d.date))
              toast(`Nouvel objectif : ${kcal} kcal`, 'flame')
            }}>Appliquer ({currentKcal(data) + advice.delta} kcal)</Button>
            <Button variant="quiet" onClick={() => apply((x) => A.dismiss(x, advice.id, d.date))}>Plus tard</Button>
          </div>
        </Panel>
      )}
      {medical && (
        <Panel delay={0.18}>
          <PanelTitle eyebrow="Santé" title="Parles-en à ton médecin" />
          <p className="small muted">
            Après 4 semaines, ton poids moyen ne monte pas malgré tes efforts. Après une maladie, c’est un signal à faire vérifier : un bilan simple peut tout débloquer. Ce n’est pas un échec, c’est une information.
          </p>
          <Button variant="quiet" style={{ marginTop: 8 }} onClick={() => apply((x) => A.dismiss(x, 'medical', d.date))}>C’est noté</Button>
        </Panel>
      )}

      {/* Les petites choses du jour */}
      <Panel delay={0.2}>
        <PanelTitle eyebrow="Rituels du jour" />
        <div className="list">
          {plan.tasks.filter((t) => t.id === 'handstand' || t.id === 'weight').map((t) => (
            <button key={t.id} className="list-item" onClick={() => (t.id === 'weight' ? openSheet({ id: 'weigh' }) : setTab('handstand'))}>
              <span className={`check ${t.done ? 'on' : ''}`} aria-hidden="true"><Icon name="check" size={17} weight={2.4} /></span>
              <div className="grow">
                <div className="title">{t.label}</div>
                <div className="sub">{t.detail}</div>
              </div>
              <Icon name="chevronRight" size={18} style={{ color: 'var(--marble-4)' }} />
            </button>
          ))}
          {([
            ['protein', `Protéines ${data.profile.proteinTarget} g`, 'protein'],
            ['shake', 'Shake maison bu', 'shake'],
            ['sleep', '7 h de sommeil ou plus', 'moon'],
          ] as const).map(([key, label]) => (
            <div key={key} className="list-item">
              <Check on={check[key]} label={label} onClick={() => apply((x) => A.toggleCheck(x, d.date, key))} />
              <div className="grow title" style={{ fontWeight: 500 }}>{label}</div>
            </div>
          ))}
        </div>
      </Panel>

      {/* Semaine */}
      <Panel delay={0.25}>
        <PanelTitle eyebrow="Cette semaine" action={<span className="chip gold num">+<Counter value={week.xp} /> XP</span>} />
        <div className="grid-2">
          <Stat label="Séances" foot={<Dots value={week.sessions} total={3} />}>
            {week.sessions}<small>/ 3</small>
          </Stat>
          <Stat label="Handstand" foot={<Dots value={Math.min(week.handstandDays, 5)} total={5} />}>
            {week.handstandDays}<small>/ 3–5</small>
          </Stat>
          <Stat label="Poids moyen" foot={week.avgWeight !== null && week.previousAvg !== null ? `${signed(week.avgWeight - week.previousAvg, 2)} kg vs sem. passée` : 'Pèse-toi 3 fois'}>
            {week.avgWeight !== null ? <>{kg(week.avgWeight)}<small>kg</small></> : '—'}
          </Stat>
          <Stat label="Objectif 62 kg" foot={<Meander value={week.goalPercent / 100} thin label="Progression vers l’objectif" />}>
            <Counter value={week.goalPercent} suffix=" %" />
          </Stat>
        </div>
      </Panel>

      {/* Rang */}
      <Panel delay={0.3}>
        <button style={{ width: '100%', textAlign: 'left' }} onClick={() => setTab('pantheon')}>
          <div className="row between">
            <div>
              <div className="eyebrow">Kléos</div>
              <div className="engraved" style={{ fontSize: 20, marginTop: 4 }}>{rank.tier.label}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="num" style={{ fontWeight: 700, fontSize: 18 }}><Counter value={d.xp.total} /> XP</div>
              {d.xp.currentMultiplier > 1 && <span className="chip gold" style={{ marginTop: 4 }}>Ferveur ×{d.xp.currentMultiplier.toFixed(2).replace('.', ',')}</span>}
            </div>
          </div>
          <div style={{ marginTop: 12 }}><Meander value={rank.progress} label="Progression vers le palier suivant" /></div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            {rank.next
              ? rank.xpReady
                ? `Épreuve à réussir pour devenir ${rank.next.rank.name} : ${rank.blockedBy[0]?.trial.label.toLowerCase()}`
                : `Encore ${rank.xpToNext.toLocaleString('fr-FR')} XP pour ${rank.next.label}${d.sessionsToNext ? ` · ~${d.sessionsToNext} séances` : ''}`
              : 'Tu as atteint l’Apothéose.'}
          </p>
        </button>
      </Panel>
    </>
  )
}
