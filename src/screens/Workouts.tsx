/**
 * Séances : cycle de 12 semaines, séances A et B, records, historique.
 */
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import * as A from '../core/actions'
import { formatShort, weekStart } from '../core/dates'
import { buildSession, CYCLE, estimateMinutes, EXERCISES, ROLE_LABEL, SESSIONS, weekPlan } from '../core/program'
import { allRecords, exerciseHistory, fmtKg, nextSessionType } from '../core/progression'
import type { SessionType } from '../core/types'
import { useDerived } from '../hooks/useDerived'
import { LineChart } from '../charts/LineChart'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, kg, Panel, PanelTitle, Segmented, Sheet } from '../ui/kit'
import { ScreenHeader } from './shared'

export function Workouts() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { openSheet, toast } = useUI()
  const next = nextSessionType(data.workouts)
  const plan = d.plan.plan
  const records = allRecords(data)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [allShown, setAllShown] = useState(false)

  // Meilleur record actuel par exercice.
  const bestByExercise = Object.values(EXERCISES)
    .map((ex) => {
      const h = exerciseHistory(data, ex.id)
      if (!h.length) return null
      const best = h.reduce((a, b) => (b.best1RM > a.best1RM ? b : a))
      const top = h.reduce((a, b) => (b.topWeight > a.topWeight ? b : a))
      const mine = records.filter((r) => r.exerciseId === ex.id)
      // Date du dernier record : sert à mettre en avant les progrès récents.
      const last = mine.reduce((m, r) => (r.date > m ? r.date : m), '')
      return { ex, best, top, count: mine.length, last }
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => (b.last > a.last ? 1 : b.last < a.last ? -1 : b.count - a.count))
  const RECORDS_PREVIEW = 5
  const shownRecords = allShown ? bestByExercise : bestByExercise.slice(0, RECORDS_PREVIEW)

  return (
    <>
      <ScreenHeader eyebrow={`Cycle ${d.plan.cycle}`} title="Séances" sub={`Semaine ${d.plan.week} / 12 · ${plan.phase}`} />

      {/* Cycle de 12 semaines */}
      <Panel delay={0.05}>
        <PanelTitle eyebrow="Progression sur 12 semaines" />
        <div className="cycle-strip" role="list">
          {CYCLE.map((w) => {
            const state = w.week < d.plan.week ? 'past' : w.week === d.plan.week ? 'now' : 'future'
            return (
              <motion.div
                key={w.week}
                role="listitem"
                className={`cycle-cell ${state} ${w.deload ? 'deload' : ''}`}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.15 + w.week * 0.03, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: 18 + w.sets.main * 7 }}
                title={`Semaine ${w.week} : ${w.phase}`}
                aria-label={`Semaine ${w.week}, ${w.phase}${w.deload ? ', décharge' : ''}`}
              >
                <span>{w.week}</span>
              </motion.div>
            )
          })}
        </div>
        <div className="divider" />
        <div className="row between">
          <div>
            <div className="title" style={{ fontWeight: 650 }}>{plan.deload ? 'Semaine de décharge' : plan.phase}</div>
            <p className="small muted" style={{ marginTop: 4, maxWidth: 300 }}>{plan.note}</p>
          </div>
        </div>
        <div className="grid-3" style={{ marginTop: 14 }}>
          <MiniStat label="Principaux" value={`${plan.sets.main} séries`} />
          <MiniStat label="Isolation" value={`${plan.sets.accessory} séries`} />
          <MiniStat label="RIR" value={plan.rir} />
        </div>
      </Panel>

      {/* Séances A et B */}
      {(['A', 'B'] as SessionType[]).map((type, i) => (
        <Panel key={type} delay={0.1 + i * 0.05} className={type === next ? 'gold' : ''}>
          <PanelTitle
            eyebrow={type === next ? 'Prochaine séance' : 'Séance'}
            title={<span className="engraved" style={{ fontSize: 22 }}>Séance {type}</span>}
            action={<span className="chip num">~{estimateMinutes(type, d.plan.week, false)} min</span>}
          />
          <div className="list">
            {buildSession(type, d.plan.week, false).map(({ exercise, sets }) => (
              <button key={exercise.id} className="list-item" onClick={() => openSheet({ id: 'exercise', exerciseId: exercise.id })}>
                <span className={`role-dot ${exercise.role}`} aria-hidden="true" />
                <div className="grow">
                  <div className="title" style={{ fontSize: 14.5 }}>{exercise.name}</div>
                  <div className="sub num">{sets} × {exercise.reps[0]}–{exercise.reps[1]}{exercise.perSide ? ' /côté' : ''} · repos {fmtRest(exercise.restSec)}</div>
                </div>
                <Icon name="chevronRight" size={18} style={{ color: 'var(--marble-4)' }} />
              </button>
            ))}
          </div>
          <Button variant={type === next ? 'primary' : 'ghost'} block icon="play" style={{ marginTop: 12 }} onClick={() => openSheet({ id: 'startWorkout' })}>
            {data.active ? 'Séance en cours…' : `Lancer la séance ${type}`}
          </Button>
        </Panel>
      ))}

      {/* Records */}
      <Panel delay={0.2}>
        <PanelTitle eyebrow="Records personnels" title={records.length ? `${records.length} record${records.length > 1 ? 's' : ''} battu${records.length > 1 ? 's' : ''}` : undefined} />
        {bestByExercise.length === 0 ? (
          <p className="empty">Tes records apparaîtront ici après tes premières séances.</p>
        ) : (
          <div className="list">
            {shownRecords.map(({ ex, best, top, count }) => (
              <button key={ex.id} className="list-item" onClick={() => openSheet({ id: 'exercise', exerciseId: ex.id })}>
                <Icon name="trophy" size={20} style={{ color: count ? 'var(--gold)' : 'var(--marble-4)' }} />
                <div className="grow">
                  <div className="title" style={{ fontSize: 14.5 }}>{ex.name}</div>
                  <div className="sub num">
                    {ex.bodyweight
                      ? `${top.topWeight > 0 ? `Lest max ${kg(top.topWeight, 2)} kg` : 'Poids du corps'} · 1RM estimé ${kg(best.best1RM)} kg (corps inclus)`
                      : `Max ${kg(top.topWeight, 2)} kg${ex.perHand ? ' /main' : ''} · 1RM estimé ${kg(best.best1RM)} kg`}
                  </div>
                </div>
                {count > 0 && <span className="chip gold num">{count}</span>}
              </button>
            ))}
            {bestByExercise.length > RECORDS_PREVIEW && (
              <Button variant="quiet" onClick={() => setAllShown((v) => !v)}>
                {allShown ? 'Réduire' : `Voir les ${bestByExercise.length} exercices`}
              </Button>
            )}
          </div>
        )}
      </Panel>

      {/* Historique */}
      <Panel delay={0.25}>
        <PanelTitle eyebrow="Historique" />
        {data.workouts.length === 0 ? (
          <p className="empty">Aucune séance pour l’instant. La première est la plus importante.</p>
        ) : (
          <div className="list">
            {[...data.workouts].reverse().slice(0, 12).map((w) => {
              const setsCount = w.exercises.reduce((s, e) => s + e.sets.length, 0)
              const minutes = Math.round((w.finishedAt - w.startedAt) / 60000)
              return (
                <div key={w.id} className="list-item">
                  <span className="type-badge">{w.type}</span>
                  <div className="grow">
                    <div className="title" style={{ fontSize: 14.5 }}>{formatShort(w.date)}</div>
                    <div className="sub num">{w.exercises.length} exercices · {setsCount} séries{minutes > 0 && minutes < 300 ? ` · ${minutes} min` : ''}{w.busy ? ' · courte' : ''}</div>
                  </div>
                  {confirmDelete === w.id ? (
                    <Button variant="danger" onClick={() => { apply((x) => A.deleteWorkout(x, w.id)); setConfirmDelete(null); toast('Séance supprimée', 'trash') }}>Supprimer</Button>
                  ) : (
                    <button className="icon-btn sm" aria-label="Supprimer cette séance" onClick={() => setConfirmDelete(w.id)}><Icon name="trash" size={16} /></button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Panel>
    </>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat" style={{ padding: 10 }}>
      <div className="stat-label" style={{ fontSize: 11 }}>{label}</div>
      <div className="num" style={{ fontWeight: 700, fontSize: 15 }}>{value}</div>
    </div>
  )
}

export function fmtRest(sec: number): string {
  return sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `${sec} s`
}

// ---------------------------------------------------------------------------
// Feuille : lancer une séance
// ---------------------------------------------------------------------------

export function StartWorkoutSheet() {
  const sheet = useUI((s) => s.sheet)
  const { closeSheet, setWorkoutOpen } = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const d = useDerived()
  const open = sheet?.id === 'startWorkout'
  const heavy = !!data.schedules[weekStart(d.date)]?.heavyWeek
  const [type, setType] = useState<SessionType>(nextSessionType(data.workouts))
  const [busy, setBusy] = useState<'full' | 'short'>(heavy ? 'short' : 'full')
  // Valeurs par défaut recalculées à chaque ouverture.
  useEffect(() => {
    if (!open) return
    setType(nextSessionType(useStore.getState().data.workouts))
    setBusy(heavy ? 'short' : 'full')
  }, [open, heavy])

  return (
    <Sheet open={open} onClose={closeSheet} title="Nouvelle séance">
      {data.active ? (
        <>
          <p className="muted">Une séance {data.active.type} est déjà en cours.</p>
          <Button variant="primary" size="lg" block icon="play" onClick={() => { closeSheet(); setWorkoutOpen(true) }}>Reprendre</Button>
        </>
      ) : (
        <>
          <div className="field">
            <span className="label">Séance</span>
            <Segmented id="type" value={type} onChange={setType} options={[{ value: 'A', label: 'Séance A' }, { value: 'B', label: 'Séance B' }]} />
            {type !== nextSessionType(data.workouts) && <p className="tiny muted">D’habitude, c’est la séance {nextSessionType(data.workouts)} qui suit.</p>}
          </div>
          <div className="field">
            <span className="label">Version</span>
            <Segmented id="busy" value={busy} onChange={setBusy} options={[{ value: 'full', label: 'Complète' }, { value: 'short', label: 'Courte' }]} />
            <p className="tiny muted">
              {busy === 'short'
                ? 'Exercices principaux uniquement, repos raccourcis. Compte pour le streak.'
                : `${buildSession(type, d.plan.week, false).length} exercices, ${weekPlan(d.plan.week).sets.main} séries sur les gros mouvements.`}
            </p>
          </div>
          <div className="row between panel tight" style={{ boxShadow: 'none' }}>
            <div>
              <div className="eyebrow">Durée estimée</div>
              <div className="num" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>~{estimateMinutes(type, d.plan.week, busy === 'short')} min</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="eyebrow">Semaine {d.plan.week}</div>
              <div className="small muted" style={{ marginTop: 6 }}>RIR {d.plan.plan.rir}{d.plan.plan.deload ? ' · décharge' : ''}</div>
            </div>
          </div>
          <Button
            variant="primary"
            size="lg"
            block
            icon="play"
            onClick={() => {
              apply((x) => A.startWorkout(x, type, busy === 'short', new Date()))
              closeSheet()
              setWorkoutOpen(true)
            }}
          >
            C’est parti
          </Button>
        </>
      )}
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Feuille : détail d'un exercice (courbe, records, historique)
// ---------------------------------------------------------------------------

export function ExerciseSheet() {
  const sheet = useUI((s) => s.sheet)
  const closeSheet = useUI((s) => s.closeSheet)
  const data = useStore((s) => s.data)
  const ex = sheet?.id === 'exercise' ? EXERCISES[sheet.exerciseId] : null
  const history = ex ? exerciseHistory(data, ex.id) : []
  const sessionOf = ex ? (SESSIONS.A.includes(ex.id) ? 'A' : 'B') : 'A'

  return (
    <Sheet open={!!ex} onClose={closeSheet} title={ex?.name ?? ''}>
      {ex && (
        <>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="chip gold">Séance {sessionOf}</span>
            <span className="chip">{ROLE_LABEL[ex.role]}</span>
            <span className="chip num">{ex.reps[0]}–{ex.reps[1]} reps{ex.perSide ? ' /côté' : ''}</span>
            <span className="chip num">Repos {fmtRest(ex.restSec)}</span>
            <span className="chip num">+{kg(ex.incrementKg, 2)} kg{ex.perHand ? ' /main' : ''}</span>
          </div>
          <p className="small" style={{ color: 'var(--marble-2)' }}><Icon name="info" size={15} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--gold)' }} />{ex.cue}</p>

          <div className="panel tight" style={{ boxShadow: 'none' }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>Force maximale estimée</div>
            {history.length >= 2 ? (
              <LineChart
                series={history.map((h) => ({ date: h.date, value: Math.round(h.best1RM * 10) / 10 }))}
                seriesLabel="1RM estimé"
                unit="kg"
                color="var(--data-gold)"
                height={180}
              />
            ) : (
              <p className="empty">La courbe apparaîtra dès ta 2e séance sur cet exercice.</p>
            )}
          </div>

          {history.length > 0 && (
            <div>
              <div className="eyebrow" style={{ marginBottom: 6 }}>Dernières séances</div>
              <div className="list">
                {[...history].reverse().slice(0, 8).map((h) => (
                  <div key={h.workoutId} className="list-item" style={{ minHeight: 48 }}>
                    <div className="grow">
                      <div className="sub">{formatShort(h.date)}</div>
                      <div className="num" style={{ fontWeight: 600, fontSize: 14 }}>{h.sets.map((s) => `${kg(s.weightKg, 2)}×${s.reps}`).join('  ·  ')}</div>
                    </div>
                    <span className="small muted num">{fmtKg(Math.round(h.best1RM))}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Alternatives</div>
            <div className="row wrap" style={{ gap: 6 }}>{ex.alternatives.map((a) => <span key={a} className="chip">{a}</span>)}</div>
          </div>
        </>
      )}
    </Sheet>
  )
}
