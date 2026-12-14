/**
 * Jouer : sélection du match (A — Force / B — Volume), saison de 12 semaines,
 * historique des matchs et records (stats de carrière par exercice).
 * + fenêtre de sélection « LANCER » et fiche d'exercice.
 */
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import * as A from '../core/actions'
import { formatShort, weekStart } from '../core/dates'
import { buildSession, CYCLE, estimateMinutes, EXERCISES, ROLE_LABEL, SESSIONS, weekPlan } from '../core/program'
import { allRecords, exerciseHistory, nextSessionType } from '../core/progression'
import type { SessionType } from '../core/types'
import { LineChart } from '../charts/LineChart'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { MODE, prFor } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Button, Card, CardHead, Delta, Empty, Kbd, Modal, Segmented, Tag } from '../ui/kit'
import { kg, fmtRest } from '../ui/format'
import { XP_RULES } from '../core/xp'
import { Tower } from '../game/Tower'

export function Play() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const { openModal } = useUI()
  const next = nextSessionType(data.workouts)

  return (
    <div className="screen col-stack">
      <Tower />
      {/* Sélection du mode */}
      <div className="grid-2">
        {(['A', 'B'] as SessionType[]).map((type, i) => {
          const list = buildSession(type, d.plan.week, false)
          return (
            <Card key={type} tone={type === next ? 'accent' : 'default'} hud={type === next} delay={i * 0.05} className="mode-card">
              <div className="row between">
                <span className="mode-letter">{type}</span>
                {type === next ? <Tag tone="accent">Recommandé</Tag> : <Tag>Alterné</Tag>}
              </div>
              <h2 className="mode-name">{MODE[type].name}</h2>
              <p className="small faint">{MODE[type].tagline}</p>
              <div className="mode-meta">
                <span><b className="num">{list.length}</b> exercices</span>
                <span><b className="num">~{estimateMinutes(type, d.plan.week, false)}</b> min</span>
                <span>RIR <b className="num">{d.plan.plan.rir}</b></span>
              </div>
              <ul className="mode-list">
                {list.map(({ exercise, sets }) => (
                  <li key={exercise.id}>
                    <button onClick={() => openModal({ id: 'exercise', exerciseId: exercise.id })}>
                      <span className={`role-dot ${exercise.role}`} />
                      <span className="grow">{exercise.name}</span>
                      <span className="num faint">{sets} × {exercise.reps[0]}–{exercise.reps[1]}{exercise.perSide ? ' /côté' : ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Button variant={type === next ? 'primary' : 'outline'} size="lg" block icon="play" onClick={() => openModal({ id: 'lobby' })}>
                {data.active ? 'Match en cours…' : `Lancer ${type} — ${MODE[type].name}`}
              </Button>
            </Card>
          )
        })}
      </div>

      <Season />
      <MatchHistory />
      <CareerRecords />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Saison : les 12 semaines du cycle
// ---------------------------------------------------------------------------

function Season() {
  const d = useDerived()
  const plan = d.plan.plan
  return (
    <Card delay={0.1}>
      <CardHead icon="flag" eyebrow={`Saison ${d.plan.cycle}`} title={`Semaine ${d.plan.week} / 12 · ${plan.deload ? 'Décharge' : plan.phase}`} action={<span className="small faint">{plan.note}</span>} />
      <div className="season">
        {CYCLE.map((w) => {
          const state = w.week < d.plan.week ? 'past' : w.week === d.plan.week ? 'now' : 'future'
          return (
            <motion.div
              key={w.week}
              className={`season-week ${state} ${w.deload ? 'deload' : ''}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + w.week * 0.02 }}
              title={`Semaine ${w.week} : ${w.phase} · ${w.sets.main} séries · RIR ${w.rir}`}
            >
              <span className="season-bar" style={{ height: 10 + w.sets.main * 9 }} />
              <span className="num season-n">{w.week}</span>
              <span className="season-phase">{w.deload ? 'Décharge' : w.phase}</span>
            </motion.div>
          )
        })}
      </div>
      <div className="row tiny faint" style={{ gap: 18, marginTop: 10 }}>
        <span>Principaux : <b className="num">{plan.sets.main}</b> séries</span>
        <span>Isolation : <b className="num">{plan.sets.accessory}</b></span>
        <span>Cou : <b className="num">{plan.sets.neck}</b></span>
        <span>RIR <b className="num">{plan.rir}</b></span>
        <span className="grow" />
        <span>Décharges en semaines 8 et 12</span>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Historique des matchs
// ---------------------------------------------------------------------------

function MatchHistory() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const toast = useUI((s) => s.toast)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const records = allRecords(data)
  const rows = [...data.workouts].reverse()
  const shown = all ? rows : rows.slice(0, 10)

  return (
    <Card delay={0.15}>
      <CardHead icon="grid" eyebrow="Historique des matchs" title={`${data.workouts.length} match${data.workouts.length > 1 ? 's' : ''} joué${data.workouts.length > 1 ? 's' : ''}`} />
      {rows.length === 0 ? (
        <Empty icon="play">Aucun match pour l’instant. Le premier est le plus important : lance-le.</Empty>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Mode</th><th>Durée</th><th className="r">Volume</th><th className="r">Séries</th><th className="r">Records</th><th className="r">Elo</th><th /></tr>
          </thead>
          <tbody>
            {shown.map((w) => {
              const step = d.elo.steps.find((s) => s.workoutId === w.id)
              const minutes = Math.round((w.finishedAt - w.startedAt) / 60000)
              const volume = w.exercises.reduce((v, e) => v + e.sets.reduce((s, x) => s + x.weightKg * x.reps, 0), 0)
              const recs = records.filter((r) => r.workoutId === w.id).length
              return (
                <tr key={w.id}>
                  <td>{formatShort(w.date)}</td>
                  <td><span className="mode-pill">{w.type}</span> {MODE[w.type].name}{w.busy ? <span className="faint"> · courte</span> : null}</td>
                  <td className="num">{minutes > 0 && minutes < 300 ? `${minutes} min` : '—'}</td>
                  <td className="num r">{Math.round(volume).toLocaleString('fr-FR')} kg</td>
                  <td className="num r">{w.exercises.reduce((n, e) => n + e.sets.length, 0)}</td>
                  <td className="num r">{recs ? <span className="gold">{recs}</span> : <span className="faint">0</span>}</td>
                  <td className="r">{step ? <Delta value={step.after.elo - step.before.elo} /> : <span className="faint">—</span>}</td>
                  <td className="r">
                    {confirm === w.id ? (
                      <Button size="sm" variant="danger" onClick={() => { apply((x) => A.deleteWorkout(x, w.id)); setConfirm(null); toast('Match supprimé', 'trash') }}>Supprimer</Button>
                    ) : (
                      <button className="icon-btn sm ghosty" aria-label={`Supprimer le match du ${formatShort(w.date)}`} onClick={() => setConfirm(w.id)}><Icon name="trash" size={15} /></button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {rows.length > 10 && <Button variant="quiet" size="sm" onClick={() => setAll((v) => !v)}>{all ? 'Réduire' : `Voir les ${rows.length} matchs`}</Button>}
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Records : stats de carrière par exercice
// ---------------------------------------------------------------------------

function CareerRecords() {
  const data = useStore((s) => s.data)
  const openModal = useUI((s) => s.openModal)
  const records = allRecords(data)
  const rows = Object.values(EXERCISES)
    .map((ex) => {
      const h = exerciseHistory(data, ex.id)
      if (!h.length) return null
      const best = h.reduce((a, b) => (b.best1RM > a.best1RM ? b : a))
      const top = h.reduce((a, b) => (b.topWeight > a.topWeight ? b : a))
      const mine = records.filter((r) => r.exerciseId === ex.id)
      const first = h[0].best1RM
      return { ex, best, top, count: mine.length, sessions: h.length, progress: first > 0 ? (best.best1RM - first) / first : 0, last: mine.at(-1)?.date ?? '' }
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => b.progress - a.progress)

  return (
    <Card delay={0.2}>
      <CardHead icon="trophy" eyebrow="Stats de carrière" title={records.length ? `${records.length} record${records.length > 1 ? 's' : ''} battu${records.length > 1 ? 's' : ''}` : 'Records personnels'} />
      {rows.length === 0 ? (
        <Empty icon="trophy">Tes records apparaîtront ici après tes premiers matchs.</Empty>
      ) : (
        <table className="table hover">
          <thead>
            <tr><th>Exercice</th><th>Mode</th><th className="r">Charge max</th><th className="r">1RM estimé</th><th className="r">Progression</th><th className="r">Records</th><th className="r">Matchs</th></tr>
          </thead>
          <tbody>
            {rows.map(({ ex, best, top, count, sessions, progress }) => (
              <tr key={ex.id} onClick={() => openModal({ id: 'exercise', exerciseId: ex.id })} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openModal({ id: 'exercise', exerciseId: ex.id })}>
                <td><span className={`role-dot ${ex.role}`} /> {ex.name}</td>
                <td className="faint">{SESSIONS.A.includes(ex.id) ? 'A' : 'B'}</td>
                <td className="num r">{ex.bodyweight && top.topWeight === 0 ? 'PDC' : `${kg(top.topWeight, 2)} kg`}{ex.perHand ? <span className="faint"> /main</span> : null}</td>
                <td className="num r">{kg(best.best1RM)} kg</td>
                <td className={`num r ${progress > 0 ? 'win' : 'faint'}`}>{progress > 0 ? `+${Math.round(progress * 100)} %` : '—'}</td>
                <td className="num r">{count ? <span className="gold">{count}</span> : <span className="faint">0</span>}</td>
                <td className="num r faint">{sessions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Écran de sélection : LANCER
// ---------------------------------------------------------------------------

export function LobbyModal() {
  const modal = useUI((s) => s.modal)
  const { closeModal, setWorkoutOpen } = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const d = useDerived()
  const open = modal?.id === 'lobby'
  const heavy = !!data.schedules[weekStart(d.date)]?.heavyWeek
  const recommended = nextSessionType(data.workouts)
  const [type, setType] = useState<SessionType>(recommended)
  const [version, setVersion] = useState<'full' | 'short'>(heavy ? 'short' : 'full')

  useEffect(() => {
    if (!open) return
    setType(nextSessionType(useStore.getState().data.workouts))
    setVersion(heavy ? 'short' : 'full')
  }, [open, heavy])

  const launch = () => {
    if (data.active) { closeModal(); setWorkoutOpen(true); return }
    apply((x) => A.startWorkout(x, type, version === 'short', new Date()))
    closeModal()
    setWorkoutOpen(true)
  }

  // Clavier : ← → pour choisir le mode, Entrée pour lancer.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      if (e.key === 'ArrowLeft') setType('A')
      else if (e.key === 'ArrowRight') setType('B')
      else if (e.key === 'Enter') { e.preventDefault(); launch() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const busy = version === 'short'
  const gain = prFor(d.elo, Math.round((busy ? XP_RULES.workoutBusy : XP_RULES.workout) * d.xp.currentMultiplier))

  return (
    <Modal open={open} onClose={closeModal} eyebrow={`Saison ${d.plan.cycle} · semaine ${d.plan.week}`} title="Sélection du match" size="lg">
      {data.active ? (
        <div className="col">
          <p className="muted">Un match {data.active.type} — {MODE[data.active.type].name} est déjà en cours.</p>
          <Button variant="primary" size="xl" icon="play" onClick={launch}>Reprendre</Button>
        </div>
      ) : (
        <>
          <div className="lobby">
            {(['A', 'B'] as SessionType[]).map((t) => (
              <button key={t} className={`lobby-mode ${type === t ? 'on' : ''}`} onClick={() => setType(t)} aria-pressed={type === t}>
                {type === t && <motion.span layoutId="lobby-on" className="lobby-on" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                <span className="row between" style={{ width: '100%' }}>
                  <span className="mode-letter">{t}</span>
                  {t === recommended && <Tag tone="accent">Recommandé</Tag>}
                </span>
                <span className="lobby-name">{MODE[t].name}</span>
                <span className="tiny faint">{MODE[t].tagline}</span>
                <span className="tiny faint">{buildSession(t, d.plan.week, busy).length} exercices · ~{estimateMinutes(t, d.plan.week, busy)} min</span>
              </button>
            ))}
          </div>
          <div className="row between" style={{ marginTop: 18, alignItems: 'flex-end' }}>
            <div className="col" style={{ gap: 6 }}>
              <span className="eyebrow">Version</span>
              <Segmented label="Version du match" value={version} onChange={setVersion} options={[{ value: 'full', label: 'Complète' }, { value: 'short', label: 'Courte (semaine chargée)' }]} />
              <span className="tiny faint">
                {busy ? 'Exercices principaux uniquement, repos raccourcis. Compte pour la série.' : `${weekPlan(d.plan.week).sets.main} séries sur les gros mouvements, RIR ${d.plan.plan.rir}.`}
                {type !== recommended && ` D’habitude, c’est le ${recommended} qui suit.`}
              </span>
            </div>
            <div className="lobby-reward">
              <span className="eyebrow">Victoire</span>
              <span className="num win">≈ +{gain} PR</span>
            </div>
          </div>
          <div className="row" style={{ marginTop: 22 }}>
            <Button variant="primary" size="xl" block icon="play" onClick={launch}>Lancer {type} — {MODE[type].name}</Button>
          </div>
          <p className="tiny faint center" style={{ marginTop: 10 }}><Kbd>←</Kbd> <Kbd>→</Kbd> choisir · <Kbd>Entrée</Kbd> lancer · <Kbd>Échap</Kbd> fermer</p>
        </>
      )}
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Fiche d'un exercice : courbe de force, dernières séances, alternatives
// ---------------------------------------------------------------------------

export function ExerciseModal() {
  const modal = useUI((s) => s.modal)
  const closeModal = useUI((s) => s.closeModal)
  const data = useStore((s) => s.data)
  const ex = modal?.id === 'exercise' ? EXERCISES[modal.exerciseId] : null
  const history = ex ? exerciseHistory(data, ex.id) : []
  const sessionOf = ex ? (SESSIONS.A.includes(ex.id) ? 'A' : 'B') : 'A'

  return (
    <Modal open={!!ex} onClose={closeModal} eyebrow={ex ? `${sessionOf} — ${MODE[sessionOf].name} · ${ROLE_LABEL[ex.role]}` : ''} title={ex?.name ?? ''} size="lg">
      {ex && (
        <div className="col" style={{ gap: 16 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            <Tag>{ex.reps[0]}–{ex.reps[1]} reps{ex.perSide ? ' /côté' : ''}</Tag>
            <Tag icon="timer">Repos {fmtRest(ex.restSec)}</Tag>
            <Tag icon="arrowUp">+{kg(ex.incrementKg, 2)} kg{ex.perHand ? ' /main' : ''}</Tag>
            {ex.bodyweight && <Tag>Lest ajouté au poids du corps</Tag>}
          </div>
          <p className="small muted"><Icon name="info" size={14} style={{ verticalAlign: -2, marginRight: 6, color: 'var(--accent)' }} />{ex.cue}</p>
          <div className="sub-card">
            <div className="eyebrow" style={{ marginBottom: 8 }}>Force maximale estimée (1RM)</div>
            {history.length >= 2 ? (
              <LineChart series={history.map((h) => ({ date: h.date, value: Math.round(h.best1RM * 10) / 10 }))} seriesLabel="1RM estimé" unit="kg" color="var(--gold)" height={200} />
            ) : (
              <Empty icon="chart">La courbe apparaît dès ton 2e match sur cet exercice.</Empty>
            )}
          </div>
          {history.length > 0 && (
            <table className="table">
              <thead><tr><th>Date</th><th>Séries</th><th className="r">1RM estimé</th></tr></thead>
              <tbody>
                {[...history].reverse().slice(0, 8).map((h) => (
                  <tr key={h.workoutId}>
                    <td>{formatShort(h.date)}</td>
                    <td className="num">{h.sets.map((s) => `${kg(s.weightKg, 2)}×${s.reps}`).join('  ·  ')}</td>
                    <td className="num r">{kg(h.best1RM)} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Alternatives si la machine est prise</div>
            <div className="row wrap" style={{ gap: 6 }}>{ex.alternatives.map((a) => <Tag key={a}>{a}</Tag>)}</div>
          </div>
        </div>
      )}
    </Modal>
  )
}
