/**
 * Équilibre : l'arbre de compétences du handstand (5 niveaux),
 * le chronomètre intégré et la validation d'étape.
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
import { Button, Card, CardHead, Kbd, Pips, Tag } from '../ui/kit'
import { isTyping } from '../hooks/useShortcuts'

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

/** Positions des 5 nœuds de l'arbre (en % de la zone). */
const NODES = [
  { x: 12, y: 72 },
  { x: 30, y: 34 },
  { x: 50, y: 66 },
  { x: 70, y: 30 },
  { x: 88, y: 60 },
]

export function Balance() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { pushFx, toast } = useUI()
  const chrono = useChrono()
  const stageNo = currentStage(data)
  const validated = highestValidated(data)
  const [viewing, setViewing] = useState(stageNo)
  const stage = STAGES[viewing - 1]
  const days = handstandDaysThisWeek(data, d.date)
  const ready = readyToValidate(data)
  const sessionMeets = chrono.holds.length > 0 && meetsGoal({ stage: stageNo, holds: chrono.holds })
  const mastered = isMastered(data)

  useEffect(() => setViewing(stageNo), [stageNo])

  const save = () => {
    const minutes = chrono.sessionStart ? Math.max(1, Math.round((Date.now() - chrono.sessionStart) / 60000)) : 10
    apply((x) => A.logHandstand(x, stageNo, chrono.holds, minutes, d.date))
    chrono.reset()
    sound.done()
    haptic.done()
    toast(sessionMeets ? 'Objectif atteint : tu peux valider le niveau' : 'Séance de handstand enregistrée', 'handstand', 'win')
  }

  const validate = () => {
    const before = useStore.getState().data.badges
    apply((x) => A.validateStage(x, stageNo, d.date))
    const won = Object.keys(useStore.getState().data.badges).filter((id) => !before[id])
    pushFx({ kind: 'stage', stage: stageNo }, ...(won.length ? [{ kind: 'badges' as const, ids: won }] : []))
  }

  // Espace : démarrer / arrêter une tenue (hors saisie, hors fenêtre).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState()
      if (e.key !== ' ' || isTyping(e) || ui.modal || ui.workoutOpen || ui.fx.length) return
      if ((e.target as HTMLElement).tagName === 'BUTTON') return
      e.preventDefault()
      const c = useChrono.getState()
      sound.tick()
      if (c.holdStart) c.stop()
      else c.start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="screen grid-12">
      {/* Arbre de compétences */}
      <Card hud className="span-7 skill-card">
        <CardHead
          icon="handstand"
          eyebrow={mastered ? 'Arbre complet' : `Niveau ${stageNo} / 5`}
          title="Arbre de compétences · handstand"
          action={<div className="col" style={{ alignItems: 'flex-end', gap: 4 }}><Pips value={Math.min(days, HANDSTAND_WEEK.max)} total={HANDSTAND_WEEK.max} tone="gold" /><span className="tiny faint">{days} séance{days > 1 ? 's' : ''} · objectif {HANDSTAND_WEEK.min}–{HANDSTAND_WEEK.max} / sem</span></div>}
        />
        <div className="skill-tree" role="tablist" aria-label="Niveaux du handstand">
          <svg className="skill-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {NODES.slice(1).map((n, i) => {
              const a = NODES[i]
              const lit = i + 1 <= validated
              return (
                <g key={i}>
                  <line x1={a.x} y1={a.y} x2={n.x} y2={n.y} className="link-base" vectorEffect="non-scaling-stroke" />
                  {lit && (
                    <motion.line x1={a.x} y1={a.y} x2={n.x} y2={n.y} className="link-lit" vectorEffect="non-scaling-stroke"
                      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.2 + i * 0.15 }} />
                  )}
                </g>
              )
            })}
          </svg>
          {STAGES.map((s, i) => {
            const state = s.id <= validated ? 'done' : s.id === stageNo ? 'now' : 'locked'
            return (
              <motion.button
                key={s.id}
                role="tab"
                aria-selected={viewing === s.id}
                className={`skill-node ${state} ${viewing === s.id ? 'view' : ''}`}
                style={{ left: `${NODES[i].x}%`, top: `${NODES[i].y}%`, x: '-50%', y: -32 }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.05 + i * 0.06 }}
                onClick={() => { setViewing(s.id); sound.tick() }}
                aria-label={`Niveau ${s.id} : ${s.name}${state === 'done' ? ', validé' : state === 'locked' ? ', verrouillé' : ', en cours'}`}
              >
                <span className="node-hex">
                  {state === 'done' ? <Icon name="check" size={20} weight={2.6} /> : state === 'locked' ? <Icon name="lock" size={17} /> : <span className="num">{s.id}</span>}
                </span>
                <span className="node-name">{s.name}</span>
              </motion.button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={viewing} className="skill-detail" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
            <div className="row between">
              <h3 className="card-title">Niveau {stage.id} · {stage.name}</h3>
              {viewing <= validated ? <Tag tone="gold" icon="check">Validé</Tag> : viewing === stageNo ? <Tag tone="accent">En cours</Tag> : <Tag icon="lock">Verrouillé</Tag>}
            </div>
            <p className="small muted" style={{ marginTop: 6 }}>{stage.how}</p>
            <div className="row" style={{ gap: 24, marginTop: 12 }}>
              <div><div className="eyebrow">Objectif</div><div style={{ fontWeight: 600 }}>{stage.goalLabel}</div></div>
              <div><div className="eyebrow">Meilleure tenue</div><div className="num" style={{ fontWeight: 600, fontSize: 18 }}>{bestHold(data, viewing) ? fmtSeconds(bestHold(data, viewing)) : '—'}</div></div>
            </div>
            <p className="tiny faint" style={{ marginTop: 10 }}><Icon name="info" size={13} style={{ verticalAlign: -2, marginRight: 4, color: 'var(--accent)' }} />{stage.tip}</p>
          </motion.div>
        </AnimatePresence>
      </Card>

      {/* Chronomètre */}
      <div className="span-5 col-stack">
        {ready && (
          <Card tone="gold" hud>
            <CardHead icon="star" eyebrow={<span className="gold">Objectif atteint</span>} title={`Débloquer « ${STAGES[stageNo - 1].name} » ?`} />
            <p className="small muted">Tu as tenu l’objectif. Si la tenue était propre, allume le nœud et passe au niveau suivant.</p>
            <Button variant="gold" size="lg" block icon="star" style={{ marginTop: 14 }} onClick={validate}>Valider le niveau {stageNo}</Button>
          </Card>
        )}
        <Card tone="raised">
          <CardHead icon="timer" eyebrow="Chronomètre" title={STAGES[stageNo - 1].name} action={<span className="tiny faint"><Kbd>Espace</Kbd> démarrer / arrêter</span>} />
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
                  className={`tag num ${h >= STAGES[stageNo - 1].goal.seconds ? 'gold' : ''}`}
                  onClick={() => chrono.remove(i)}
                  aria-label={`Tenue de ${fmtSeconds(h)}, cliquer pour supprimer`}
                >
                  {fmtSeconds(h)} <Icon name="close" size={11} />
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
          <Button variant={chrono.holds.length ? 'primary' : 'ghost'} block icon="check" style={{ marginTop: 14 }} onClick={save} disabled={chrono.holdStart !== null}>
            {chrono.holds.length ? `Enregistrer (${chrono.holds.length} tenue${chrono.holds.length > 1 ? 's' : ''})` : 'Séance faite sans chrono'}
          </Button>
        </Card>
      </div>

      {/* Records par niveau */}
      <Card className="span-12" delay={0.1}>
        <CardHead icon="trophy" eyebrow="Meilleurs temps par niveau" />
        <div className="stage-records">
          {STAGES.map((s) => (
            <div key={s.id} className={`stage-record ${s.id <= validated ? 'done' : ''}`}>
              <span className="num faint">{s.id}</span>
              <span className="grow small">{s.name}</span>
              <span className="num" style={{ fontWeight: 600 }}>{bestHold(data, s.id) ? fmtSeconds(bestHold(data, s.id)) : '—'}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

/** Grand bouton rond : cliquer (ou Espace) pour démarrer / arrêter une tenue. */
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
        whileTap={{ scale: 0.97 }}
        onClick={() => { sound.tick(); if (holdStart) stop(); else start() }}
        aria-label={holdStart ? 'Arrêter la tenue' : 'Démarrer une tenue'}
      >
        <svg width="210" height="210" viewBox="0 0 210 210" aria-hidden="true">
          <circle cx="105" cy="105" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="6" />
          <circle cx="105" cy="105" r={R} fill="none" stroke={reached ? 'var(--gold)' : 'var(--accent)'} strokeWidth="6"
            strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(secs / goal, 1))} transform="rotate(-90 105 105)" />
        </svg>
        <div className="chrono-label">
          <div className="num chrono-time">{secs.toFixed(1).replace('.', ',')}</div>
          <div className="eyebrow">{holdStart ? (reached ? 'Objectif !' : `objectif ${goal} s`) : 'Cliquer pour lancer'}</div>
        </div>
      </motion.button>
    </div>
  )
}
