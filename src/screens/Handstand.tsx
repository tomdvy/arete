/**
 * Handstand : 5 étapes, chronomètre intégré, validation d'étape.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import * as A from '../core/actions'
import { bestHold, currentStage, fmtSeconds, handstandDaysThisWeek, HANDSTAND_WEEK, highestValidated, isMastered, meetsGoal, readyToValidate, STAGES } from '../core/handstand'
import { haptic, sound } from '../lib/feedback'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, Dots, Panel, PanelTitle } from '../ui/kit'
import { ScreenHeader } from './shared'

/** Chronomètre gardé hors du composant : il survit à un changement d'onglet. */
const useChrono = create<{
  sessionStart: number | null
  holdStart: number | null
  holds: number[]
  start: () => void
  stop: () => void
  remove: (i: number) => void
  reset: () => void
}>((set, get) => ({
  sessionStart: null,
  holdStart: null,
  holds: [],
  start: () => set({ holdStart: Date.now(), sessionStart: get().sessionStart ?? Date.now() }),
  stop: () => {
    const { holdStart, holds } = get()
    if (!holdStart) return
    set({ holdStart: null, holds: [...holds, Math.round((Date.now() - holdStart) / 100) / 10] })
  },
  remove: (i) => set((s) => ({ holds: s.holds.filter((_, j) => j !== i) })),
  reset: () => set({ sessionStart: null, holdStart: null, holds: [] }),
}))

export function Handstand() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { celebrate, toast } = useUI()
  const chrono = useChrono()
  const stageNo = currentStage(data)
  const validated = highestValidated(data)
  const [viewing, setViewing] = useState(stageNo)
  const stage = STAGES[viewing - 1]
  const days = handstandDaysThisWeek(data, d.date)
  const ready = readyToValidate(data)
  const sessionMeets = chrono.holds.length > 0 && meetsGoal({ stage: stageNo, holds: chrono.holds })

  useEffect(() => setViewing(stageNo), [stageNo])

  const save = () => {
    const minutes = chrono.sessionStart ? Math.max(1, Math.round((Date.now() - chrono.sessionStart) / 60000)) : 10
    apply((x) => A.logHandstand(x, stageNo, chrono.holds, minutes, d.date))
    chrono.reset()
    sound.done()
    haptic.done()
    toast(sessionMeets ? 'Objectif atteint : tu peux valider l’étape' : 'Séance de handstand enregistrée', 'handstand')
  }

  const validate = () => {
    apply((x) => A.validateStage(x, stageNo, d.date))
    celebrate({ kind: 'stage', stage: stageNo })
  }

  return (
    <>
      <ScreenHeader
        eyebrow={isMastered(data) ? 'Maîtrise' : `Étape ${stageNo} / 5`}
        title="Handstand"
        sub={`${days} séance${days > 1 ? 's' : ''} cette semaine · objectif ${HANDSTAND_WEEK.min} à ${HANDSTAND_WEEK.max}`}
      />

      {/* Échelle des 5 étapes : des colonnes de plus en plus hautes */}
      <Panel delay={0.05}>
        <div className="stage-ladder" role="tablist" aria-label="Étapes du handstand">
          {STAGES.map((s) => {
            const state = s.id <= validated ? 'done' : s.id === stageNo ? 'now' : 'locked'
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={viewing === s.id}
                className={`stage-col ${state} ${viewing === s.id ? 'view' : ''}`}
                onClick={() => { setViewing(s.id); sound.tick() }}
              >
                <motion.span
                  className="stage-shaft"
                  initial={{ height: 0 }}
                  animate={{ height: 28 + s.id * 16 }}
                  transition={{ delay: 0.1 + s.id * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
                <span className="stage-num">{state === 'done' ? <Icon name="check" size={14} weight={2.6} /> : s.id}</span>
              </button>
            )
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={viewing} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            <div className="divider" />
            <div className="row between">
              <h3 className="engraved" style={{ fontSize: 17, letterSpacing: "0.08em", lineHeight: 1.2 }}>{stage.name}</h3>
              {viewing <= validated ? <span className="chip gold">Validée</span> : viewing === stageNo ? <span className="chip blue">En cours</span> : <span className="chip"><Icon name="lock" size={12} /> À venir</span>}
            </div>
            <p className="small" style={{ marginTop: 8, color: 'var(--marble-2)' }}>{stage.how}</p>
            <div className="grid-2" style={{ marginTop: 12 }}>
              <div className="stat" style={{ padding: 12 }}>
                <div className="stat-label">Objectif</div>
                <div style={{ fontWeight: 650, fontSize: 14.5 }}>{stage.goalLabel}</div>
              </div>
              <div className="stat" style={{ padding: 12 }}>
                <div className="stat-label">Meilleure tenue</div>
                <div className="num" style={{ fontWeight: 700, fontSize: 20 }}>{bestHold(data, viewing) ? fmtSeconds(bestHold(data, viewing)) : '—'}</div>
              </div>
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}><Icon name="info" size={13} style={{ verticalAlign: -2, marginRight: 4, color: 'var(--gold)' }} />{stage.tip}</p>
          </motion.div>
        </AnimatePresence>
      </Panel>

      {/* Validation d'étape */}
      {ready && (
        <Panel className="gold" delay={0}>
          <PanelTitle eyebrow="Objectif atteint" title={`Valider « ${STAGES[stageNo - 1].name} » ?`} />
          <p className="small muted">Tu as tenu l’objectif. Si la tenue était propre, monte d’une marche.</p>
          <Button variant="primary" size="lg" block icon="laurel" style={{ marginTop: 14 }} onClick={validate}>Valider l’étape {stageNo}</Button>
        </Panel>
      )}

      {/* Chronomètre */}
      <Panel delay={0.1}>
        <PanelTitle eyebrow="Chronomètre" title={STAGES[stageNo - 1].name} action={<Dots value={Math.min(days, HANDSTAND_WEEK.max)} total={HANDSTAND_WEEK.max} />} />
        <ChronoButton goal={STAGES[stageNo - 1].goal.seconds} />
        <div className="holds">
          <AnimatePresence>
            {chrono.holds.map((h, i) => (
              <motion.button
                key={`${i}-${h}`}
                layout
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                className={`chip num ${h >= STAGES[stageNo - 1].goal.seconds ? 'gold' : ''}`}
                onClick={() => chrono.remove(i)}
                aria-label={`Tenue de ${fmtSeconds(h)}, toucher pour supprimer`}
              >
                {fmtSeconds(h)} <Icon name="close" size={11} />
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <Button variant={chrono.holds.length ? 'primary' : 'ghost'} className="grow" icon="check" onClick={save} disabled={chrono.holdStart !== null}>
            {chrono.holds.length ? `Enregistrer (${chrono.holds.length} tenue${chrono.holds.length > 1 ? 's' : ''})` : 'Séance faite sans chrono'}
          </Button>
        </div>
      </Panel>

      {/* Records par étape */}
      <Panel delay={0.15}>
        <PanelTitle eyebrow="Meilleurs temps" />
        <div className="list">
          {STAGES.map((s) => (
            <div key={s.id} className="list-item" style={{ minHeight: 46 }}>
              <span className="set-n">{s.id}</span>
              <span className="grow" style={{ fontWeight: 550, fontSize: 14.5 }}>{s.name}</span>
              <span className="num" style={{ fontWeight: 700, color: bestHold(data, s.id) ? 'var(--marble)' : 'var(--marble-4)' }}>{bestHold(data, s.id) ? fmtSeconds(bestHold(data, s.id)) : '—'}</span>
            </div>
          ))}
        </div>
      </Panel>
    </>
  )
}

/** Gros bouton rond : toucher pour démarrer / arrêter une tenue. */
function ChronoButton({ goal }: { goal: number }) {
  const { holdStart, start, stop } = useChrono()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!holdStart) return
    let raf = 0
    const loop = () => { setNow(Date.now()); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [holdStart])
  const secs = holdStart ? (now - holdStart) / 1000 : 0
  const reached = secs >= goal
  const R = 92
  const C = 2 * Math.PI * R

  // Petit signal quand l'objectif est atteint pendant la tenue.
  useEffect(() => {
    if (holdStart && reached) { sound.done(); haptic.done() }
  }, [reached, holdStart])

  return (
    <div className="chrono">
      <motion.button
        className={`chrono-btn ${holdStart ? 'running' : ''} ${reached ? 'reached' : ''}`}
        whileTap={{ scale: 0.95 }}
        onClick={() => { haptic.tap(); sound.tick(); if (holdStart) stop(); else start() }}
        aria-label={holdStart ? 'Arrêter la tenue' : 'Démarrer une tenue'}
      >
        <svg width="210" height="210" viewBox="0 0 210 210" aria-hidden="true">
          <circle cx="105" cy="105" r={R} fill="none" stroke="rgba(242,238,230,0.08)" strokeWidth="6" />
          <circle cx="105" cy="105" r={R} fill="none" stroke="var(--gold)" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(secs / goal, 1))} transform="rotate(-90 105 105)" />
        </svg>
        <div className="chrono-label">
          <div className="num" style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.03em' }}>{secs.toFixed(1).replace('.', ',')}</div>
          <div className="tiny" style={{ color: 'var(--marble-3)', textTransform: 'uppercase', letterSpacing: '0.14em', marginTop: 2 }}>
            {holdStart ? (reached ? 'Objectif !' : `objectif ${goal} s`) : 'Toucher pour lancer'}
          </div>
        </div>
      </motion.button>
    </div>
  )
}
