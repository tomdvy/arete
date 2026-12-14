/**
 * Séance en cours : un écran par exercice, utilisable d'une main.
 *
 * Saisie la plus rapide possible :
 * - les séries sont PRÉREMPLIES (dernière séance + suggestion de charge) ;
 * - un seul gros bouton « Valider la série » sous le pouce ;
 * - modifier la charge ou les répétitions d'une série met à jour les
 *   séries suivantes pas encore faites ;
 * - le repos démarre tout seul, vibre et sonne à la fin ;
 * - quand toutes les séries sont faites, on passe à l'exercice suivant.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as A from '../core/actions'
import { today } from '../core/dates'
import { EXERCISES, restFor, ROLE_LABEL, weekPlan } from '../core/program'
import { effectiveWeek, isDeload, lastPerformance, suggestLoad } from '../core/progression'
import type { ActiveSet, ActiveWorkout as ActiveWorkoutT } from '../core/types'
import { haptic, sound } from '../lib/feedback'
import { notifyNow } from '../lib/notifications'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, IconButton, Stepper } from '../ui/kit'
import { kg, fmtRest } from '../ui/format'

export function ActiveWorkout() {
  const open = useUI((s) => s.workoutOpen)
  const active = useStore((s) => s.data.active)
  return (
    <AnimatePresence>
      {open && active && (
        <motion.div
          className="workout"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* La séance est passée en prop : pendant l'animation de sortie,
              AnimatePresence conserve l'ancien élément (et donc la dernière
              séance connue) alors que le store l'a déjà archivée. */}
          <WorkoutBody a={active} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function WorkoutBody({ a }: { a: ActiveWorkoutT }) {
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const finish = useStore((s) => s.finishWorkout)
  const { setWorkoutOpen, celebrate, toast } = useUI()
  const idx = a.current
  const exLog = a.exercises[idx]
  const ex = EXERCISES[exLog.exerciseId]
  const deload = isDeload(data.profile.programStart, today())
  const last = useMemo(() => lastPerformance(data, ex.id), [data.workouts, ex.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const suggestion = suggestLoad(last?.sets, ex, deload)
  const firstUndone = exLog.sets.findIndex((s) => !s.done)
  const [selected, setSelected] = useState(firstUndone === -1 ? exLog.sets.length - 1 : firstUndone)
  const [menu, setMenu] = useState<null | 'swap' | 'quit'>(null)
  const isLastExercise = idx === a.exercises.length - 1
  const allDone = exLog.sets.every((s) => s.done)
  const doneSets = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)

  // Nouvel exercice → on se place sur la première série à faire.
  useEffect(() => {
    const f = useStore.getState().data.active?.exercises[idx]?.sets.findIndex((s) => !s.done) ?? 0
    setSelected(f === -1 ? 0 : f)
    setMenu(null)
  }, [idx])

  const set = exLog.sets[selected] ?? exLog.sets[0]

  /** Modifie la série choisie et propage aux séries suivantes non faites. */
  const edit = (patch: Partial<ActiveSet>) => {
    apply((d) => {
      let next = A.updateSet(d, idx, selected, patch)
      exLog.sets.forEach((s, j) => {
        if (j > selected && !s.done) next = A.updateSet(next, idx, j, patch)
      })
      return next
    })
  }

  const validate = () => {
    if (!set) return
    const wasDone = set.done
    apply((d) => A.toggleSetDone(d, idx, selected))
    if (wasDone) return
    sound.done()
    haptic.done()
    const remaining = exLog.sets.filter((s, j) => !s.done && j !== selected)
    const nextUndone = exLog.sets.findIndex((s, j) => j > selected && !s.done)
    const workoutOver = isLastExercise && remaining.length === 0
    if (!workoutOver) apply((d) => A.startRest(d, restFor(ex, a.busy), Date.now()))
    if (nextUndone !== -1) setSelected(nextUndone)
    else if (remaining.length === 0 && !isLastExercise) {
      setTimeout(() => apply((d) => A.goToExercise(d, idx + 1)), 650)
    }
  }

  const end = () => {
    const result = finish()
    setWorkoutOpen(false)
    if (result) celebrate({ kind: 'workout', result })
    else toast('Aucune série validée : séance annulée', 'info')
  }

  const elapsed = useElapsed(a.startedAt)
  const prev = () => idx > 0 && apply((d) => A.goToExercise(d, idx - 1))
  const next = () => !isLastExercise && apply((d) => A.goToExercise(d, idx + 1))

  // Glisser horizontalement pour changer d'exercice.
  const swipe = useRef<{ x: number; y: number } | null>(null)

  // Pendant le repos, le minuteur occupe le bas de l'écran : on fait défiler
  // jusqu'aux réglages de la série suivante (le bon moment pour ajuster la charge).
  const resting = !!a.restEndsAt
  useEffect(() => {
    if (!resting) return
    const t = setTimeout(() => {
      const el = document.querySelector('.workout-content')
      el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    }, 350)
    return () => clearTimeout(t)
  }, [resting, idx])

  return (
    <div
      className="workout-inner"
      onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('.stepper, button, input')) swipe.current = { x: e.clientX, y: e.clientY } }}
      onPointerUp={(e) => {
        const s = swipe.current
        swipe.current = null
        if (!s) return
        const dx = e.clientX - s.x
        if (Math.abs(dx) > 70 && Math.abs(e.clientY - s.y) < 50) (dx < 0 ? next : prev)()
      }}
    >
      {/* Barre du haut */}
      <div className="workout-top">
        <IconButton icon="chevronDown" label="Réduire la séance" onClick={() => setWorkoutOpen(false)} />
        <div style={{ textAlign: 'center' }}>
          <div className="eyebrow">Séance {a.type}{a.busy ? ' · courte' : ''}</div>
          <div className="num" style={{ fontWeight: 600, fontSize: 15, marginTop: 2 }}>{elapsed}</div>
        </div>
        <IconButton icon="flag" label="Terminer ou abandonner" onClick={() => setMenu(menu === 'quit' ? null : 'quit')} />
      </div>

      {/* Progression : un segment par exercice */}
      <div className="ex-progress" role="tablist">
        {a.exercises.map((e, i) => {
          const done = e.sets.every((s) => s.done)
          const some = e.sets.some((s) => s.done)
          return (
            <button
              key={e.exerciseId}
              role="tab"
              aria-selected={i === idx}
              aria-label={EXERCISES[e.exerciseId].name}
              className={`ex-seg ${done ? 'done' : some ? 'some' : ''} ${i === idx ? 'now' : ''}`}
              onClick={() => apply((d) => A.goToExercise(d, i))}
            />
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          className={`workout-content ${resting ? 'resting' : ''}`}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* En-tête de l'exercice */}
          <div>
            <div className="row between">
              <span className="eyebrow">{idx + 1} / {a.exercises.length} · {ROLE_LABEL[ex.role]}</span>
              <button className="chip" onClick={() => setMenu(menu === 'swap' ? null : 'swap')}>
                <Icon name="swap" size={14} /> {exLog.alternative ? 'Variante' : 'Alternatives'}
              </button>
            </div>
            <h2 className="engraved ex-name">{exLog.alternative ?? ex.name}</h2>
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              <span className="chip num">{ex.reps[0]}–{ex.reps[1]} reps{ex.perSide ? ' /côté' : ''}</span>
              <span className="chip num">RIR {weekPlan(effectiveWeek(data.profile.programStart, today())).rir}</span>
              <span className="chip num"><Icon name="timer" size={13} /> {fmtRest(restFor(ex, a.busy))}</span>
              {ex.perHand && <span className="chip">par haltère</span>}
              {ex.bodyweight && <span className="chip">lest ajouté</span>}
            </div>
            <p className="tiny muted" style={{ marginTop: 8 }}>{ex.cue}</p>
          </div>

          {/* Menu alternatives / quitter */}
          <AnimatePresence>
            {menu === 'swap' && (
              <motion.div className="panel tight strong" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <div className="eyebrow" style={{ marginBottom: 6 }}>Machine prise ? Remplace par :</div>
                <div className="list">
                  {[undefined, ...ex.alternatives].map((alt) => (
                    <button
                      key={alt ?? 'orig'}
                      className="list-item"
                      style={{ minHeight: 46 }}
                      onClick={() => { apply((d) => A.setAlternative(d, idx, alt)); setMenu(null) }}
                    >
                      <span className="grow title" style={{ fontSize: 14.5 }}>{alt ?? `${ex.name} (prévu)`}</span>
                      {exLog.alternative === alt && <Icon name="check" size={18} style={{ color: 'var(--gold)' }} />}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
            {menu === 'quit' && (
              <motion.div className="panel tight strong" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <p className="small" style={{ marginBottom: 10 }}>{doneSets} série{doneSets > 1 ? 's' : ''} validée{doneSets > 1 ? 's' : ''}. Les séries non validées ne sont pas enregistrées.</p>
                <div className="row">
                  <Button variant="primary" className="grow" onClick={end} disabled={doneSets === 0}>Enregistrer</Button>
                  <Button variant="danger" onClick={() => { apply(A.cancelWorkout); setWorkoutOpen(false); toast('Séance abandonnée', 'close') }}>Abandonner</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* À battre */}
          <div className="beat">
            <div className="grow">
              <div className="eyebrow" style={{ color: 'var(--marble-3)' }}>À battre</div>
              {exLog.alternative ? (
                <div className="small muted" style={{ marginTop: 4 }}>Variante : pas de comparaison, note simplement tes séries.</div>
              ) : last ? (
                <div className="num beat-sets">{last.sets.map((s) => `${kg(s.weightKg, 2)}×${s.reps}`).join('  ·  ')}</div>
              ) : (
                <div className="small muted" style={{ marginTop: 4 }}>Première fois : garde 2 à 3 répétitions en réserve.</div>
              )}
            </div>
            {!exLog.alternative && suggestion.kind === 'increase' && (
              <span className="chip gold"><Icon name="arrowUp" size={13} weight={2.2} /> {kg(suggestion.weightKg, 2)} kg</span>
            )}
            {!exLog.alternative && suggestion.kind === 'decrease' && (
              <span className="chip blue"><Icon name="arrowDown" size={13} weight={2.2} /> {kg(suggestion.weightKg, 2)} kg</span>
            )}
          </div>
          {!exLog.alternative && last && suggestion.kind !== 'hold' && <p className="tiny muted" style={{ marginTop: -6 }}>{suggestion.message}</p>}

          {/* Séries */}
          <div className="sets">
            {exLog.sets.map((s, j) => (
              <button
                key={j}
                className={`set-row ${j === selected ? 'sel' : ''} ${s.done ? 'done' : ''}`}
                onClick={() => { setSelected(j); sound.tick() }}
                aria-label={`Série ${j + 1} : ${kg(s.weightKg, 2)} kilos, ${s.reps} répétitions${s.done ? ', validée' : ''}`}
              >
                <span className="set-n">{j + 1}</span>
                <span className="num grow" style={{ textAlign: 'left', fontWeight: 650 }}>
                  {kg(s.weightKg, 2)} <small className="muted">kg</small> × {s.reps}
                </span>
                {s.done ? <span className="check on" style={{ width: 26, height: 26 }}><Icon name="check" size={15} weight={2.6} /></span> : <span className="set-todo" />}
              </button>
            ))}
            <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
              <button className="btn quiet" onClick={() => apply((d) => A.removeSet(d, idx))} disabled={exLog.sets.length <= 1}>− série</button>
              <button className="btn quiet" onClick={() => apply((d) => A.addSet(d, idx))}>+ série</button>
            </div>
          </div>

          {/* Édition de la série choisie */}
          {set && (
            <div className="set-editor">
              <div className="field">
                <span className="label">Charge · série {selected + 1}{ex.perHand ? ' (par haltère)' : ex.bodyweight ? ' (lest)' : ''}</span>
                <Stepper label="Charge" value={set.weightKg} step={ex.incrementKg} decimals={2} unit="kg" onChange={(v) => edit({ weightKg: v })} max={400} />
              </div>
              <div className="field">
                <span className="label">Répétitions{ex.perSide ? ' (par côté)' : ''}</span>
                <Stepper label="Répétitions" value={set.reps} step={1} unit="reps" onChange={(v) => edit({ reps: v })} max={100} />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <RestTimer />

      {/* Barre d'action sous le pouce */}
      <div className="workout-actions">
        <IconButton icon="chevronLeft" label="Exercice précédent" onClick={prev} disabled={idx === 0} />
        {allDone ? (
          isLastExercise ? (
            <Button variant="primary" size="lg" className="grow" icon="laurel" onClick={end}>Terminer la séance</Button>
          ) : (
            <Button variant="primary" size="lg" className="grow" icon="chevronRight" onClick={next}>Exercice suivant</Button>
          )
        ) : (
          <Button variant="primary" size="lg" className="grow" icon="check" onClick={validate}>
            {set?.done ? 'Annuler la validation' : `Valider la série ${selected + 1}`}
          </Button>
        )}
        <IconButton icon="chevronRight" label="Exercice suivant" onClick={next} disabled={isLastExercise} />
      </div>
    </div>
  )
}

/** Durée écoulée "mm:ss" mise à jour chaque seconde. */
function useElapsed(since: number): string {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const s = Math.max(0, Math.floor((now - since) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`
}

// ---------------------------------------------------------------------------
// Minuteur de repos
// ---------------------------------------------------------------------------

function RestTimer() {
  const endsAt = useStore((s) => s.data.active?.restEndsAt ?? null)
  const apply = useStore((s) => s.apply)
  const [now, setNow] = useState(() => Date.now())
  const total = useRef(0)
  const fired = useRef<number | null>(null)

  useEffect(() => {
    if (!endsAt) return
    total.current = Math.max(endsAt - Date.now(), 1000)
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [endsAt])

  const remaining = endsAt ? Math.max(0, endsAt - now) : 0
  useEffect(() => {
    if (!endsAt || remaining > 0 || fired.current === endsAt) return
    fired.current = endsAt
    sound.rest()
    haptic.rest()
    if (document.visibilityState !== 'visible') notifyNow('Repos terminé', 'Prochaine série : c’est à toi.')
    const t = setTimeout(() => apply(A.stopRest), 2500)
    return () => clearTimeout(t)
  }, [remaining, endsAt, apply])

  const secs = Math.ceil(remaining / 1000)
  // La durée totale est fixée à chaque nouveau repos (dans l'effet ci-dessus) ;
  // l'affichage est de toute façon rafraîchi 5 fois par seconde.
  // oxlint-disable-next-line react/refs
  const progress = endsAt ? 1 - remaining / (total.current || 1) : 0
  const R = 22
  const C = 2 * Math.PI * R

  return (
    <AnimatePresence>
      {endsAt && (
        <motion.div
          className={`rest ${remaining === 0 ? 'over' : ''}`}
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 34 }}
          role="timer"
          aria-live="polite"
        >
          <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
            <circle cx="27" cy="27" r={R} fill="none" stroke="rgba(242,238,230,0.12)" strokeWidth="4" />
            <circle
              cx="27" cy="27" r={R} fill="none" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90 27 27)"
              style={{ transition: 'stroke-dashoffset 0.2s linear' }}
            />
          </svg>
          <div className="grow">
            <div className="eyebrow" style={{ color: remaining === 0 ? 'var(--gold-light)' : 'var(--marble-3)' }}>{remaining === 0 ? 'C’est reparti' : 'Repos'}</div>
            <div className="num" style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.1 }}>
              {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
            </div>
          </div>
          <button className="btn ghost" style={{ minHeight: 40, padding: '0 12px' }} onClick={() => apply((d) => A.startRest(d, Math.ceil(remaining / 1000) + 15, Date.now()))}>+15 s</button>
          <button className="btn quiet" style={{ minHeight: 40 }} onClick={() => apply(A.stopRest)}>Passer</button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
