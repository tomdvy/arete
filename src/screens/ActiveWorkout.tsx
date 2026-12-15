/**
 * Match en cours : plein écran, pensé pour le clavier du Mac.
 *
 * Saisie la plus rapide possible :
 * - les séries sont PRÉREMPLIES (dernier match + suggestion de charge) ;
 * - Espace valide la série choisie et lance le repos ;
 * - modifier la charge ou les répétitions d'une série met à jour les
 *   séries suivantes pas encore faites ;
 * - le repos sonne à la fin (notification si l'app est en arrière-plan) ;
 * - quand toutes les séries sont faites, on passe à l'exercice suivant.
 *
 * Disposition : exercices à gauche, séries au centre, repos à droite.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as A from '../core/actions'
import { today } from '../core/dates'
import { EXERCISES, restFor, ROLE_LABEL, weekPlan } from '../core/program'
import { effectiveWeek, isDeload, lastPerformance, suggestLoad } from '../core/progression'
import type { ActiveSet, ActiveWorkout as ActiveWorkoutT } from '../core/types'
import { isTyping } from '../hooks/useShortcuts'
import { haptic, sound } from '../lib/feedback'
import { matchEndFx, takeEloFrames } from '../fx/sequence'
import { takeGameFx } from '../game/seen'
import { LiveGoals } from '../game/MatchGoals'
import { MatchFighter } from '../game/MatchFighter'
import { regularity } from '../core/streak'
import { notifyNow } from '../lib/notifications'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { MOD } from '../ui/nav'
import { MODE } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Button, IconButton, Kbd, Stepper, Tag } from '../ui/kit'
import { kg, fmtRest } from '../ui/format'

export function ActiveWorkout() {
  const open = useUI((s) => s.workoutOpen)
  const active = useStore((s) => s.data.active)
  return (
    <AnimatePresence>
      {open && active && (
        <motion.div
          className="match"
          role="dialog"
          aria-modal="true"
          aria-label={`Match ${active.type} en cours`}
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {/* La séance est passée en prop : pendant l'animation de sortie,
              AnimatePresence garde la dernière séance connue alors que le
              store l'a déjà archivée. */}
          <MatchBody a={active} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function MatchBody({ a }: { a: ActiveWorkoutT }) {
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const finish = useStore((s) => s.finishWorkout)
  const { setWorkoutOpen, pushFx, toast } = useUI()
  const idx = a.current
  const exLog = a.exercises[idx]
  const ex = EXERCISES[exLog.exerciseId]
  const date = today()
  const deload = isDeload(data.profile.programStart, date)
  const week = weekPlan(effectiveWeek(data.profile.programStart, date))
  const last = useMemo(() => lastPerformance(data, ex.id), [data.workouts, ex.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const suggestion = suggestLoad(last?.sets, ex, deload)
  const firstUndone = exLog.sets.findIndex((s) => !s.done)
  const [selected, setSelected] = useState(firstUndone === -1 ? exLog.sets.length - 1 : firstUndone)
  const [menu, setMenu] = useState<null | 'swap' | 'quit'>(null)
  const isLastExercise = idx === a.exercises.length - 1
  const allDone = exLog.sets.every((s) => s.done)
  const doneSets = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
  const totalSets = a.exercises.reduce((n, e) => n + e.sets.length, 0)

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
    apply((d) => A.toggleSetDone(d, idx, selected, Date.now()))
    if (wasDone) return
    sound.done()
    haptic.done()
    const remaining = exLog.sets.filter((s, j) => !s.done && j !== selected)
    const nextUndone = exLog.sets.findIndex((s, j) => j > selected && !s.done)
    const over = isLastExercise && remaining.length === 0
    if (!over) apply((d) => A.startRest(d, restFor(ex, a.busy), Date.now()))
    if (nextUndone !== -1) setSelected(nextUndone)
    else if (remaining.length === 0 && !isLastExercise) {
      setTimeout(() => apply((d) => A.goToExercise(d, idx + 1)), 650)
    }
  }

  const end = () => {
    const result = finish()
    setWorkoutOpen(false)
    if (!result) {
      toast('Aucune série validée : match annulé', 'info')
      return
    }
    // Ce que la victoire a changé au classement (et peut-être une promotion).
    const frames = takeEloFrames(date)
    const seq = matchEndFx(result, frames, regularity(useStore.getState().data, date).current)
    // Coups au boss puis coffres : après le classement, avant les trophées.
    const game = takeGameFx(date)
    const at = seq.findIndex((f) => f.kind === 'badges')
    seq.splice(at === -1 ? seq.length : at, 0, ...game)
    pushFx(...seq)
  }

  const prev = () => idx > 0 && apply((d) => A.goToExercise(d, idx - 1))
  const next = () => !isLastExercise && apply((d) => A.goToExercise(d, idx + 1))

  // --- Clavier -------------------------------------------------------------
  // Le gestionnaire est relu à chaque rendu (ref) : il voit toujours l'état courant.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keys.current = (e: KeyboardEvent) => {
      if (useUI.getState().modal) return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key === 'Enter') { e.preventDefault(); if (doneSets > 0) end(); return }
      if (e.key === 'Escape') {
        e.preventDefault()
        if (menu) setMenu(null)
        else if (isTyping(e)) (e.target as HTMLElement).blur()
        else setWorkoutOpen(false)
        return
      }
      if (mod || e.altKey || isTyping(e)) return
      switch (e.key) {
        case ' ':
          e.preventDefault()
          if (allDone) { if (isLastExercise) end(); else next() } else validate()
          break
        case 's': case 'S':
          if (a.restEndsAt) { e.preventDefault(); apply(A.stopRest) }
          break
        case 'ArrowLeft': e.preventDefault(); prev(); break
        case 'ArrowRight': e.preventDefault(); next(); break
        case 'ArrowUp': e.preventDefault(); setSelected((s) => Math.max(0, s - 1)); break
        case 'ArrowDown': e.preventDefault(); setSelected((s) => Math.min(exLog.sets.length - 1, s + 1)); break
        case '+': case '=': e.preventDefault(); edit({ weightKg: Math.min(400, Number((set.weightKg + ex.incrementKg).toFixed(2))) }); break
        case '-': case '_': e.preventDefault(); edit({ weightKg: Math.max(0, Number((set.weightKg - ex.incrementKg).toFixed(2))) }); break
        case ']': e.preventDefault(); edit({ reps: Math.min(100, set.reps + 1) }); break
        case '[': e.preventDefault(); edit({ reps: Math.max(0, set.reps - 1) }); break
      }
    }
  })
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const elapsed = useElapsed(a.startedAt)

  return (
    <div className="match-inner">
      {/* En-tête */}
      <header className="match-top">
        <IconButton icon="chevronDown" label="Réduire le match (Échap)" onClick={() => setWorkoutOpen(false)} />
        <div className="grow">
          <div className="eyebrow accent"><span className="live-dot" /> Match en cours{a.busy ? ' · version courte' : ''}</div>
          <div className="match-head-title">{a.type} — {MODE[a.type].name}</div>
        </div>
        <div className="match-clock">
          <span className="eyebrow">Temps</span>
          <span className="num">{elapsed}</span>
        </div>
        <div className="match-clock">
          <span className="eyebrow">Séries</span>
          <span className="num">{doneSets}<small>/{totalSets}</small></span>
        </div>
        <Button variant={doneSets === totalSets ? 'primary' : 'outline'} icon="flag" kbd={`${MOD}↩`} onClick={() => setMenu(menu === 'quit' ? null : 'quit')}>Terminer</Button>
      </header>

      <div className="match-progress" aria-hidden="true">
        {a.exercises.map((e, i) => {
          const done = e.sets.filter((s) => s.done).length
          return <span key={e.exerciseId} className={`mp-seg ${i === idx ? 'now' : ''}`}><i style={{ width: `${(done / e.sets.length) * 100}%` }} /></span>
        })}
      </div>

      <div className="match-grid">
        {/* Liste des exercices */}
        <aside className="match-exercises" aria-label="Exercices du match">
          {a.exercises.map((e, i) => {
            const x = EXERCISES[e.exerciseId]
            const done = e.sets.filter((s) => s.done).length
            const full = done === e.sets.length
            return (
              <button key={e.exerciseId} className={`mx ${i === idx ? 'on' : ''} ${full ? 'done' : ''}`} onClick={() => apply((d) => A.goToExercise(d, i))}>
                <span className="mx-n num">{full ? <Icon name="check" size={13} weight={2.8} /> : i + 1}</span>
                <span className="grow">
                  <span className="mx-name">{e.alternative ?? x.name}</span>
                  <span className="mx-sub num">{done}/{e.sets.length} séries</span>
                </span>
              </button>
            )
          })}
          <MatchFighter a={a} date={date} />
        </aside>

        {/* Exercice courant */}
        <AnimatePresence mode="wait">
          <motion.section
            key={idx}
            className="match-main"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="row between">
              <span className="eyebrow">{idx + 1} / {a.exercises.length} · {ROLE_LABEL[ex.role]}</span>
              <Button size="sm" variant="quiet" icon="swap" onClick={() => setMenu(menu === 'swap' ? null : 'swap')}>{exLog.alternative ? 'Variante' : 'Machine prise ?'}</Button>
            </div>
            <h2 className="ex-name">{exLog.alternative ?? ex.name}</h2>
            <div className="row wrap" style={{ gap: 6 }}>
              <Tag>{ex.reps[0]}–{ex.reps[1]} reps{ex.perSide ? ' /côté' : ''}</Tag>
              <Tag>RIR {week.rir}</Tag>
              <Tag icon="timer">{fmtRest(restFor(ex, a.busy))}</Tag>
              {ex.perHand && <Tag>par haltère</Tag>}
              {ex.bodyweight && <Tag>lest ajouté</Tag>}
              {deload && <Tag tone="accent">Décharge</Tag>}
            </div>
            <p className="small faint">{ex.cue}</p>

            <AnimatePresence>
              {menu === 'swap' && (
                <motion.div className="sub-card" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <div className="eyebrow" style={{ marginBottom: 6 }}>Remplacer par</div>
                  <div className="alt-list">
                    {[undefined, ...ex.alternatives].map((alt) => (
                      <button key={alt ?? 'orig'} className={`alt ${exLog.alternative === alt ? 'on' : ''}`} onClick={() => { apply((d) => A.setAlternative(d, idx, alt)); setMenu(null) }}>
                        <span className="grow">{alt ?? `${ex.name} (prévu)`}</span>
                        {exLog.alternative === alt && <Icon name="check" size={16} />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
              {menu === 'quit' && (
                <motion.div className="sub-card quit" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <p className="small" style={{ marginBottom: 10 }}>
                    {doneSets} série{doneSets > 1 ? 's' : ''} validée{doneSets > 1 ? 's' : ''} sur {totalSets}. Les séries non validées ne sont pas enregistrées.
                  </p>
                  <div className="row">
                    <Button variant="primary" icon="flag" onClick={end} disabled={doneSets === 0}>Enregistrer la victoire</Button>
                    <Button variant="danger" onClick={() => { apply(A.cancelWorkout); setWorkoutOpen(false); toast('Match abandonné', 'close') }}>Abandonner</Button>
                    <Button variant="quiet" onClick={() => setMenu(null)}>Continuer</Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* À battre */}
            <div className="beat">
              <div className="grow">
                <div className="eyebrow">À battre</div>
                {exLog.alternative ? (
                  <div className="small faint">Variante : pas de comparaison, note simplement tes séries.</div>
                ) : last ? (
                  <div className="num beat-sets">{last.sets.map((s) => `${kg(s.weightKg, 2)}×${s.reps}`).join('  ·  ')}</div>
                ) : (
                  <div className="small faint">Premier match sur cet exercice : garde 2 à 3 répétitions en réserve.</div>
                )}
              </div>
              {!exLog.alternative && suggestion.kind === 'increase' && <Tag tone="win" icon="arrowUp">{kg(suggestion.weightKg, 2)} kg</Tag>}
              {!exLog.alternative && suggestion.kind === 'decrease' && <Tag tone="warn" icon="arrowDown">{kg(suggestion.weightKg, 2)} kg</Tag>}
            </div>
            {!exLog.alternative && last && suggestion.kind !== 'hold' && <p className="tiny faint">{suggestion.message}</p>}

            {/* Séries */}
            <div className="sets" role="listbox" aria-label="Séries">
              {exLog.sets.map((s, j) => (
                <button
                  key={j}
                  role="option"
                  aria-selected={j === selected}
                  className={`set-row ${j === selected ? 'sel' : ''} ${s.done ? 'done' : ''}`}
                  onClick={() => { setSelected(j); sound.tick() }}
                  aria-label={`Série ${j + 1} : ${kg(s.weightKg, 2)} kilos, ${s.reps} répétitions${s.done ? ', validée' : ''}`}
                >
                  <span className="set-n num">{j + 1}</span>
                  <span className="num set-load">{kg(s.weightKg, 2)}<small> kg</small></span>
                  <span className="set-x">×</span>
                  <span className="num set-reps">{s.reps}<small> reps</small></span>
                  <span className="grow" />
                  {s.done ? <span className="set-ok"><Icon name="check" size={14} weight={2.8} /> Validée</span> : j === selected ? <span className="tiny faint">Espace pour valider</span> : null}
                </button>
              ))}
              <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                <Button size="sm" variant="quiet" onClick={() => apply((d) => A.removeSet(d, idx))} disabled={exLog.sets.length <= 1}>− série</Button>
                <Button size="sm" variant="quiet" onClick={() => apply((d) => A.addSet(d, idx))}>+ série</Button>
              </div>
            </div>

            {/* Édition de la série choisie */}
            {set && (
              <div className="set-editor">
                <div className="field">
                  <span className="eyebrow">Charge · série {selected + 1}{ex.perHand ? ' (par haltère)' : ex.bodyweight ? ' (lest)' : ''} <Kbd>+</Kbd><Kbd>−</Kbd></span>
                  <Stepper label="Charge" value={set.weightKg} step={ex.incrementKg} decimals={2} unit="kg" onChange={(v) => edit({ weightKg: v })} max={400} />
                </div>
                <div className="field">
                  <span className="eyebrow">Répétitions{ex.perSide ? ' (par côté)' : ''} <Kbd>[</Kbd><Kbd>]</Kbd></span>
                  <Stepper label="Répétitions" value={set.reps} step={1} unit="reps" onChange={(v) => edit({ reps: v })} max={100} />
                </div>
              </div>
            )}
          </motion.section>
        </AnimatePresence>

        {/* Repos + action principale */}
        <aside className="match-side">
          <RestTimer seconds={restFor(ex, a.busy)} />
          <LiveGoals a={a} date={date} />
          <div className="match-action">
            {allDone ? (
              isLastExercise ? (
                <Button variant="primary" size="xl" block icon="flag" kbd="Espace" onClick={end}>Terminer le match</Button>
              ) : (
                <Button variant="primary" size="xl" block icon="chevronRight" kbd="Espace" onClick={next}>Exercice suivant</Button>
              )
            ) : (
              <Button variant="primary" size="xl" block icon="check" kbd="Espace" onClick={validate}>
                {set?.done ? 'Annuler la validation' : `Valider série ${selected + 1}`}
              </Button>
            )}
            <div className="row" style={{ gap: 8 }}>
              <Button variant="ghost" block icon="chevronLeft" kbd="←" onClick={prev} disabled={idx === 0}>Précédent</Button>
              <Button variant="ghost" block icon="chevronRight" kbd="→" onClick={next} disabled={isLastExercise}>Suivant</Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

/** Durée écoulée « m:ss » mise à jour chaque seconde. */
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
// Minuteur de repos (grand cadran, colonne de droite)
// ---------------------------------------------------------------------------

function RestTimer({ seconds }: { seconds: number }) {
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

  const secs = endsAt ? Math.ceil(remaining / 1000) : seconds
  // La durée totale est fixée à chaque nouveau repos (dans l'effet ci-dessus) ;
  // l'affichage est de toute façon rafraîchi 5 fois par seconde.
  // oxlint-disable-next-line react/refs
  const progress = endsAt ? 1 - remaining / (total.current || 1) : 0
  const R = 96
  const C = 2 * Math.PI * R
  const over = !!endsAt && remaining === 0

  return (
    <div className={`rest ${endsAt ? 'running' : ''} ${over ? 'over' : ''}`} role="timer" aria-live="polite" aria-label={endsAt ? `Repos : ${secs} secondes` : 'Pas de repos en cours'}>
      <div className="eyebrow">{over ? 'C’est reparti' : endsAt ? 'Repos' : 'Repos prévu'}</div>
      <div className="rest-dial">
        <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
          <circle cx="110" cy="110" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="6" />
          {Array.from({ length: 60 }, (_, i) => (
            <line key={i} x1="110" y1="4" x2="110" y2={i % 5 === 0 ? 10 : 7} stroke="var(--line-2)" strokeWidth="1.5" transform={`rotate(${i * 6} 110 110)`} />
          ))}
          <circle cx="110" cy="110" r={R} fill="none" stroke={over ? 'var(--win)' : 'var(--accent)'} strokeWidth="6" strokeLinecap="butt"
            strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90 110 110)" style={{ transition: 'stroke-dashoffset 0.2s linear' }} />
        </svg>
        <div className="rest-label">
          <span className="num rest-time">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</span>
        </div>
      </div>
      <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
        <Button size="sm" variant="ghost" disabled={!endsAt} onClick={() => apply((d) => A.startRest(d, Math.ceil(remaining / 1000) + 15, Date.now()))}>+15 s</Button>
        <Button size="sm" variant="ghost" icon="skip" kbd="S" disabled={!endsAt} onClick={() => apply(A.stopRest)}>Passer</Button>
      </div>
    </div>
  )
}
