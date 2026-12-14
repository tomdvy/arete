/**
 * Écrans d'animation, un par type d'événement. Tous reçoivent :
 * - `skip` : l'utilisateur a cliqué / appuyé sur Échap → aller à l'état final ;
 * - `reduced` : mouvement réduit → version sobre (fondus, pas de particules) ;
 * - `onIdle` : l'animation est finie, le prochain clic ferme ;
 * - `onClose` : fermer (bouton Continuer).
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { WorkoutResult } from '../core/actions'
import { BADGES, badgeContext } from '../core/badges'
import type { EloFrame } from '../core/elo'
import { STAGES } from '../core/handstand'
import { EXERCISES } from '../core/program'
import { TIERS } from '../core/xp'
import { useDerived } from '../hooks/useDerived'
import { sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { Flame, RankTitle } from '../screens/shared'
import { TrophyCard } from '../screens/Trophies'
import { kg } from '../ui/format'
import { milestones, modeLabel, rankColor } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Button, Kbd } from '../ui/kit'
import { Emblem } from '../ui/Emblem'
import { Embers } from './Embers'
import { PrMeter } from './PrMeter'
import { netDelta } from './sequence'

export interface FxProps {
  skip: boolean
  reduced: boolean
  onIdle: () => void
  onClose: () => void
}

/** Lance `fn` après `ms`, sauf si on passe (alors tout de suite). */
function useAfter(ms: number, skip: boolean, fn: () => void) {
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  useEffect(() => {
    if (skip) {
      ref.current()
      return
    }
    const id = setTimeout(() => ref.current(), ms)
    return () => clearTimeout(id)
  }, [ms, skip])
}

/** Phases successives d'une animation (0, 1, 2…) selon un calendrier en ms. */
function usePhases(times: number[], skip: boolean, reduced: boolean): number {
  const [phase, setPhase] = useState(reduced ? times.length : 0)
  useEffect(() => {
    if (skip || reduced) {
      setPhase(times.length)
      return
    }
    const ids = times.map((t, i) => setTimeout(() => setPhase((p) => Math.max(p, i + 1)), t))
    return () => ids.forEach(clearTimeout)
    // Le calendrier est constant pour un écran donné.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, reduced])
  return phase
}

function Continue({ onClose, label = 'Continuer', show = true }: { onClose: () => void; label?: string; show?: boolean }) {
  return (
    <motion.div className="fx-actions" initial={{ opacity: 0, y: 8 }} animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }} transition={{ duration: 0.25 }}>
      <Button variant="primary" size="lg" kbd="Entrée" onClick={(e) => { e.stopPropagation(); onClose() }} disabled={!show}>{label}</Button>
      <span className="tiny faint"><Kbd>Échap</Kbd> passer</span>
    </motion.div>
  )
}

const signedPr = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n)} PR`

// ---------------------------------------------------------------------------
// Variation d'elo (gain, perte, bouclier, division)
// ---------------------------------------------------------------------------

export function EloFx({ frames, nextHint, streak, skip, reduced, onIdle, onClose }: FxProps & { frames: EloFrame[]; nextHint?: string; streak: number }) {
  const d = useDerived()
  const [step, setStep] = useState(reduced || skip ? frames.length - 1 : -1)
  const [idle, setIdle] = useState(false)
  const net = netDelta(frames)
  const shieldOnly = frames.every((f) => f.kind === 'shield' || f.protectedDrop)
  const week = frames.some((f) => f.kind === 'weekBonus')
  const series = d.rank.xpReady && d.rank.blockedBy.length > 0
  const title = shieldOnly ? 'Rang protégé' : net > 0 ? 'Progression' : net < 0 ? 'Points perdus' : 'Classement'
  const done = () => {
    setStep(frames.length - 1)
    setIdle(true)
    onIdle()
  }

  return (
    <div className={`fx-panel ${net < 0 ? 'is-loss' : ''}`} onClick={(e) => e.stopPropagation()}>
      <div className="eyebrow">{net < 0 ? 'Classement · défaite' : 'Classement'}</div>
      <motion.h1 className="fx-h goth-title" initial={reduced ? false : { opacity: 0, y: -12, scale: 1.08 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35 }}>
        {title}
        <span className={`fx-net num ${net > 0 ? 'win' : net < 0 ? 'loss' : ''}`}>{signedPr(net)}</span>
      </motion.h1>

      <PrMeter frames={frames} skip={skip} reduced={reduced} onDone={done} onFrame={setStep} />

      <ul className="fx-steps">
        {frames.map((f, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={i <= step ? { opacity: 1, x: 0 } : { opacity: 0.25, x: 0 }}>
            <span>{f.kind === 'shield' ? <><Icon name="shield" size={13} /> {f.label}</> : f.label}</span>
            <span className={`num ${f.delta > 0 ? 'win' : f.delta < 0 ? 'loss' : 'muted'}`}>{signedPr(f.delta)}</span>
          </motion.li>
        ))}
      </ul>

      {week && (
        <motion.div className="fx-streak" initial={{ opacity: 0 }} animate={{ opacity: idle ? 1 : 0.4 }}>
          <motion.div animate={idle && !reduced ? { scale: [1, 1.35, 1.1], filter: ['brightness(1)', 'brightness(1.8)', 'brightness(1.2)'] } : undefined} transition={{ duration: 0.8 }}>
            <Flame streak={Math.max(streak, 1)} size={54} />
          </motion.div>
          <div>
            <div className="fx-streak-n"><b className="num">{streak}</b> semaine{streak > 1 ? 's' : ''} complète{streak > 1 ? 's' : ''} d’affilée</div>
            <div className="tiny faint">La flamme grandit à chaque semaine pleine.</div>
          </div>
        </motion.div>
      )}

      {series && (
        <div className="fx-series">
          <span className="eyebrow gold">Série de promotion</span>
          <div className="row wrap" style={{ gap: 8 }}>
            {d.rank.blockedBy.map(({ trial, progress }, i) => (
              <motion.span key={i} className={`promo-trial ${progress >= 1 ? 'ok' : ''}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.15 }}>
                <span className={`promo-dot ${progress >= 1 ? 'on' : ''}`}>{progress >= 1 ? '✓' : '○'}</span>{trial.label} · <span className="num">{Math.round(progress * 100)} %</span>
              </motion.span>
            ))}
          </div>
        </div>
      )}

      {nextHint && idle && (
        <motion.p className="fx-hint" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <Icon name="bolt" size={15} /> {nextHint}
        </motion.p>
      )}
      <Continue onClose={onClose} show={idle} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Fin de match : VICTOIRE
// ---------------------------------------------------------------------------

export function MatchEndFx({ result, frames, streak, skip, reduced, onIdle, onClose }: FxProps & { result: WorkoutResult; frames: EloFrame[]; streak: number }) {
  const pickQuote = useStore((s) => s.pickQuote)
  // La phrase est tirée après l'affichage (tirer modifie la rotation du store).
  const [quote, setQuote] = useState<ReturnType<typeof pickQuote> | null>(null)
  useEffect(() => {
    setQuote(pickQuote(result.records.length ? 'record' : 'workoutDone'))
  }, [pickQuote, result.records.length])
  const [meterDone, setMeterDone] = useState(frames.length === 0)
  const w = result.workout
  const minutes = Math.max(1, Math.round(((w.finishedAt ?? w.startedAt) - w.startedAt) / 60000))
  const sets = w.exercises.reduce((s, e) => s + e.sets.length, 0)
  const volume = w.exercises.reduce((s, e) => s + e.sets.reduce((v, x) => v + x.weightKg * x.reps, 0), 0)
  const net = netDelta(frames)
  const week = frames.some((f) => f.kind === 'weekBonus')

  // MVP : le plus gros progrès relatif sur un record, sinon le plus gros volume.
  const mvp = useMemo(() => {
    const best = [...result.records].sort((a, b) => b.value / Math.max(b.previous, 1) - a.value / Math.max(a.previous, 1))[0]
    if (best) return { id: best.exerciseId, text: `${kg(best.previous)} → ${kg(best.value)} kg${best.kind === '1rm' ? ' (1RM estimé)' : ''}` }
    const top = [...w.exercises].map((e) => ({ id: e.exerciseId, v: e.sets.reduce((s, x) => s + x.weightKg * x.reps, 0) })).sort((a, b) => b.v - a.v)[0]
    return top ? { id: top.id, text: `${kg(top.v, 0)} kg soulevés` } : null
  }, [result, w])

  useEffect(() => {
    if (!skip) sound.victory()
  }, [skip])
  useEffect(() => {
    if (!result.records.length || skip || reduced) return
    const id = setTimeout(() => sound.record(), 1300)
    return () => clearTimeout(id)
  }, [result.records.length, skip, reduced])
  useEffect(() => {
    if (meterDone) onIdle()
  }, [meterDone, onIdle])

  return (
    <div className="me" onClick={(e) => e.stopPropagation()}>
      {!reduced && !skip && <motion.div className="fx-flash" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />}
      <header className="me-head">
        <motion.h1
          className="me-title goth-title"
          initial={reduced ? false : { scale: 1.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        >
          Victoire
        </motion.h1>
        <motion.div className="me-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 0.35 }}>
          <span className="eyebrow">Match {modeLabel(w.type)}</span>
          <div className="me-stats">
            <div><span className="eyebrow">Durée</span><b className="num">{minutes} min</b></div>
            <div><span className="eyebrow">Séries</span><b className="num">{sets}</b></div>
            <div><span className="eyebrow">Volume</span><b className="num">{kg(volume / 1000, 1)} t</b></div>
            <div><span className="eyebrow">Records</span><b className={`num ${result.records.length ? 'gold' : ''}`}>{result.records.length}</b></div>
          </div>
        </motion.div>
      </header>

      <div className="me-grid">
        <section className="me-col">
          <div className="me-card">
            <div className="row between"><span className="eyebrow">PR gagnés</span><b className={`num me-net ${net >= 0 ? 'win' : 'loss'}`}>{signedPr(net)}</b></div>
            {frames.length > 0 ? (
              <PrMeter frames={frames} skip={skip} reduced={reduced} onDone={() => setMeterDone(true)} />
            ) : (
              <p className="small muted">Classement à jour.</p>
            )}
          </div>
          <motion.div className="me-card me-streak" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 0.6 }}>
            <motion.div animate={week && meterDone && !reduced ? { scale: [1, 1.4, 1.1] } : undefined} transition={{ duration: 0.8 }}>
              <Flame streak={streak} size={50} />
            </motion.div>
            <div>
              <div className="eyebrow">{week ? 'Semaine complète' : 'Série'}</div>
              <div className="fx-streak-n"><b className="num">{streak}</b> semaine{streak > 1 ? 's' : ''} d’affilée</div>
            </div>
          </motion.div>
        </section>

        <section className="me-col">
          {mvp && (
            <motion.div className="me-card me-mvp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduced ? 0 : 0.8 }}>
              <span className="me-mvp-tag">MVP</span>
              <div>
                <div className="eyebrow">Meilleur exercice</div>
                <div className="me-mvp-name">{EXERCISES[mvp.id]?.name ?? mvp.id}</div>
                <div className="small muted num">{mvp.text}</div>
              </div>
            </motion.div>
          )}
          {result.records.slice(0, 4).map((r, i) => (
            <motion.div key={`${r.exerciseId}-${r.kind}`} className="record-banner" initial={reduced ? false : { opacity: 0, x: 60, skewX: -12 }} animate={{ opacity: 1, x: 0, skewX: 0 }} transition={{ delay: reduced ? 0 : 1.2 + i * 0.22, type: 'spring', stiffness: 300, damping: 24 }}>
              <span className="record-tag">Nouveau record</span>
              <span className="record-name">{EXERCISES[r.exerciseId]?.name ?? r.exerciseId}</span>
              <span className="record-vals num"><s>{kg(r.previous)}</s> → <b>{kg(r.value)} kg</b></span>
            </motion.div>
          ))}
          {result.records.length > 4 && <p className="tiny faint">+ {result.records.length - 4} autre{result.records.length > 5 ? 's' : ''} record{result.records.length > 5 ? 's' : ''}</p>}
          {quote && (
            <motion.blockquote className="me-quote" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 1.6 }}>
              « {quote.text} »
              <footer>{quote.author ? <><b>{quote.author}</b>{quote.source && <> · {quote.source}</>}</> : <b>Arétè</b>}</footer>
            </motion.blockquote>
          )}
        </section>
      </div>
      <Continue onClose={onClose} show={meterDone} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Promotion : l'ancien emblème éclate, le nouveau naît dans la lumière
// ---------------------------------------------------------------------------

const SHARDS = Array.from({ length: 9 }, (_, i) => {
  const a0 = (i / 9) * Math.PI * 2
  const a1 = ((i + 1) / 9) * Math.PI * 2
  const p = (a: number) => `${50 + Math.cos(a) * 75}% ${50 + Math.sin(a) * 75}%`
  return { clip: `polygon(50% 50%, ${p(a0)}, ${p(a1)})`, angle: (a0 + a1) / 2 }
})
const PROMO_EMBERS = ['#e6b45a', '#fff3d6', '#e0233f', '#ff6a3d']

export function PromotionFx({ fromTier, toTier, skip, reduced, onIdle, onClose }: FxProps & { fromTier: number; toTier: number }) {
  const from = TIERS[fromTier]
  const to = TIERS[toTier]
  const color = rankColor(to.rankIndex)
  // 0 tension → 1 éclatement → 2 révélation → 3 nom → 4 fin
  const phase = usePhases([1100, 1350, 1900, 2900], skip, reduced)
  useEffect(() => {
    if (!skip && !reduced) sound.promotion()
    else if (reduced) sound.division()
  }, [skip, reduced])
  useAfter(reduced ? 0 : 2900, skip, onIdle)

  return (
    <div className="promo-fx" style={{ '--rank': color } as React.CSSProperties} onClick={(e) => e.stopPropagation()}>
      <div className="speed-lines" aria-hidden="true" />
      <div className="promo-stage">
        {phase >= 2 && !reduced && <div className="promo-rays" aria-hidden="true" />}
        {phase === 0 && (
          <motion.div className="promo-old" animate={{ x: [0, -2, 3, -4, 5, -6, 6, -7, 0], scale: [1, 1.02, 1.05], filter: ['brightness(1)', 'brightness(1.6)', 'brightness(2.4)'] }} transition={{ duration: 1.1, ease: 'easeIn' }}>
            <Emblem tier={from} size={220} />
          </motion.div>
        )}
        {phase === 1 && SHARDS.map((s, i) => (
          <motion.div key={i} className="promo-shard" style={{ clipPath: s.clip }} initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: Math.cos(s.angle) * 340, y: Math.sin(s.angle) * 340, rotate: (i % 2 ? 1 : -1) * 70, opacity: 0 }} transition={{ duration: 0.7, ease: [0.1, 0.8, 0.3, 1] }}>
            <Emblem tier={from} size={220} />
          </motion.div>
        ))}
        {phase === 1 && <motion.div className="fx-flash" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />}
        {phase >= 2 && (
          <motion.div className="promo-new" initial={reduced ? { opacity: 0 } : { scale: 0.3, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={reduced ? { duration: 0.4 } : { type: 'spring', stiffness: 180, damping: 12 }}>
            <Emblem tier={to} size={250} />
          </motion.div>
        )}
        {phase >= 2 && !reduced && !skip && <Embers colors={PROMO_EMBERS} count={170} />}
      </div>
      <AnimatePresence>
        {phase >= 3 && (
          <motion.div className="promo-text" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="eyebrow gold">Promotion</div>
            <h1 className="promo-name goth-title"><RankTitle tier={to} /></h1>
            <p className="muted">{to.rank.motto}</p>
            <p className="tiny faint">Rang protégé 14 jours : une mauvaise semaine ne te fera pas redescendre tout de suite.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <Continue onClose={onClose} show={phase >= 4} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Rétrogradation : sobre, courte, et qui finit sur l'objectif
// ---------------------------------------------------------------------------

export function DemotionFx({ fromTier, toTier, skip, reduced, onIdle, onClose }: FxProps & { fromTier: number; toTier: number }) {
  const d = useDerived()
  const from = TIERS[fromTier]
  const to = TIERS[toTier]
  const phase = usePhases([700, 1500], skip, reduced)
  useEffect(() => {
    if (!skip) sound.demotion()
  }, [skip])
  useAfter(reduced ? 0 : 1500, skip, onIdle)
  const next = d.plan.workout && !d.plan.workoutDone ? 'aujourd’hui' : d.plan.nextWorkout ? 'au prochain match' : 'la semaine prochaine'

  return (
    <div className="fx-panel demo-fx" onClick={(e) => e.stopPropagation()}>
      <div className="demo-emblems">
        <motion.div animate={phase >= 1 ? { opacity: 0.25, y: 24, filter: 'grayscale(1)' } : {}} transition={{ duration: 0.6 }}>
          <Emblem tier={from} size={130} />
        </motion.div>
        <Icon name="chevronRight" size={22} className="faint" />
        <motion.div initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: phase >= 1 ? 1 : 0 }}>
          <Emblem tier={to} size={130} />
        </motion.div>
      </div>
      <div className="eyebrow loss">Rétrogradation</div>
      <h1 className="fx-h goth-title"><RankTitle tier={to} /></h1>
      <motion.p className="muted" initial={{ opacity: 0 }} animate={{ opacity: phase >= 2 ? 1 : 0 }}>
        Tu redescends d’un rang : ça arrive, et ça se reprend.
      </motion.p>
      <motion.p className="fx-hint" initial={{ opacity: 0 }} animate={{ opacity: phase >= 2 ? 1 : 0 }}>
        <Icon name="target" size={15} /> Objectif : revenir en <b>{from.label}</b> — ça commence {next}.
      </motion.p>
      <Continue onClose={onClose} label="Reprendre" show={phase >= 2} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Trophées : cartes retournées une à une
// ---------------------------------------------------------------------------

export function BadgesFx({ ids, skip, reduced, onIdle, onClose }: FxProps & { ids: string[] }) {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const badges = ids.map((id) => BADGES.find((b) => b.id === id)).filter((b): b is NonNullable<typeof b> => Boolean(b)).slice(0, 4)
  const ctx = badgeContext(data, d.date)
  const step = 0.55
  useEffect(() => {
    if (skip || reduced) return
    const ids2 = badges.map((_, i) => setTimeout(() => sound.flip(), 300 + i * step * 1000))
    return () => ids2.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, reduced])
  useAfter(reduced ? 0 : 400 + badges.length * step * 1000, skip, onIdle)

  return (
    <div className="fx-panel wide" onClick={(e) => e.stopPropagation()}>
      <div className="eyebrow gold">Trophée{badges.length > 1 ? 's' : ''} débloqué{badges.length > 1 ? 's' : ''}</div>
      <h1 className="fx-h goth-title">{badges.length > 1 ? 'Nouveaux trophées' : 'Nouveau trophée'}</h1>
      <div className="flip-row">
        {badges.map((b, i) => (
          <div key={b.id} className="flip">
            <motion.div
              className="flip-inner"
              initial={{ rotateY: reduced || skip ? 0 : 180 }}
              animate={{ rotateY: 0 }}
              transition={{ delay: reduced || skip ? 0 : 0.3 + i * step, duration: 0.7, ease: [0.3, 0.7, 0.2, 1] }}
            >
              <div className="flip-face"><TrophyCard badge={b} on date={d.date} progress={b.progress(ctx)} size="lg" /></div>
              <div className="flip-face flip-back" aria-hidden="true"><span className="goth-title">A</span></div>
            </motion.div>
          </div>
        ))}
      </div>
      <Continue onClose={onClose} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Série perdue : la flamme s'éteint
// ---------------------------------------------------------------------------

export function StreakLostFx({ best, lost, skip, reduced, onIdle, onClose }: FxProps & { best: number; lost: number }) {
  const phase = usePhases([900], skip, reduced)
  useEffect(() => {
    if (phase === 1 && !skip && !reduced) sound.fizzle()
  }, [phase, skip, reduced])
  useAfter(reduced ? 0 : 1300, skip, onIdle)
  return (
    <div className="fx-panel" onClick={(e) => e.stopPropagation()}>
      <div className="streak-out">
        <Flame streak={phase >= 1 ? 0 : lost} size={110} />
        {phase >= 1 && !reduced && [0, 1, 2].map((i) => (
          <motion.span key={i} className="smoke" initial={{ opacity: 0.5, y: 0, scale: 0.6 }} animate={{ opacity: 0, y: -90, scale: 1.8, x: (i - 1) * 18 }} transition={{ duration: 1.4, delay: i * 0.15 }} />
        ))}
      </div>
      <div className="eyebrow loss">Série terminée</div>
      <h1 className="fx-h goth-title">La flamme s’est éteinte</h1>
      <p className="muted">Ta série de <b className="num">{lost}</b> semaine{lost > 1 ? 's' : ''} complète{lost > 1 ? 's' : ''} s’arrête. Meilleure série : <b className="num gold">{best}</b>.</p>
      <p className="fx-hint"><Icon name="flame" size={15} /> Une semaine pleine (3 matchs) suffit pour la rallumer.</p>
      <Continue onClose={onClose} label="Rallumer" />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Palier de la quête principale (58 / 60 / 62 kg)
// ---------------------------------------------------------------------------

export function WeightFx({ milestone, skip, reduced, onIdle, onClose }: FxProps & { milestone: number }) {
  const p = useStore((s) => s.data.profile)
  const marks = milestones(p.startWeightKg, p.goalWeightKg)
  const goal = milestone >= p.goalWeightKg
  const pct = Math.min(1, (milestone - p.startWeightKg) / Math.max(p.goalWeightKg - p.startWeightKg, 0.1)) * 100
  useEffect(() => {
    if (!skip) (goal ? sound.promotion : sound.division)()
  }, [skip, goal])
  useAfter(reduced ? 0 : 1400, skip, onIdle)
  return (
    <div className="fx-panel" onClick={(e) => e.stopPropagation()}>
      <div className="eyebrow gold">{goal ? 'Quête principale accomplie' : 'Palier de la quête principale'}</div>
      <motion.h1 className="weight-big goth-title" initial={reduced ? false : { scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
        {kg(milestone)} kg
      </motion.h1>
      <div className="weight-track">
        <motion.div className="weight-fill" initial={{ width: reduced ? `${pct}%` : '0%' }} animate={{ width: `${pct}%` }} transition={{ duration: 1.1, delay: 0.3, ease: [0.3, 0.7, 0.2, 1] }} />
        {marks.map((m) => (
          <span key={m} className={`weight-mark ${m <= milestone ? 'on' : ''}`} style={{ left: `${((m - p.startWeightKg) / (p.goalWeightKg - p.startWeightKg)) * 100}%` }}>
            <i /> <span className="num">{m}</span>
          </span>
        ))}
      </div>
      <p className="muted">{goal ? `De ${kg(p.startWeightKg)} à ${kg(p.goalWeightKg)} kg : reconstruit.` : `Moyenne de la semaine au-dessus de ${kg(milestone)} kg. Prochain palier : ${marks.find((m) => m > milestone) ?? p.goalWeightKg} kg.`}</p>
      {!reduced && !skip && goal && <Embers colors={PROMO_EMBERS} count={120} />}
      <Continue onClose={onClose} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Quêtes du jour bouclées : le sceau
// ---------------------------------------------------------------------------

export function QuestsFx({ skip, reduced, onIdle, onClose }: FxProps) {
  useEffect(() => {
    if (!skip) sound.seal()
  }, [skip])
  useAfter(reduced ? 0 : 700, skip, onIdle)
  // Petite récompense : se ferme seule.
  useAfter(2600, false, onClose)
  return (
    <div className="seal-wrap" onClick={(e) => { e.stopPropagation(); onClose() }}>
      <motion.svg className="seal" viewBox="0 0 200 200" width="220" height="220" initial={reduced ? false : { scale: 2.4, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }} aria-hidden="true">
        <g fill="none" stroke="currentColor">
          <circle cx="100" cy="100" r="88" strokeWidth="6" />
          <circle cx="100" cy="100" r="74" strokeWidth="2" />
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2
            return <path key={i} d={`M${100 + Math.cos(a) * 88} ${100 + Math.sin(a) * 88} L${100 + Math.cos(a + 0.07) * 98} ${100 + Math.sin(a + 0.07) * 98}`} strokeWidth="4" />
          })}
        </g>
        <path d="M62 102l26 26 52-56" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="square" />
      </motion.svg>
      {!reduced && <motion.div className="fx-flash soft" initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.5, delay: 0.12 }} />}
      <motion.div className="seal-text" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.35 }}>
        <div className="goth-title seal-title">Quêtes bouclées</div>
        <div className="small muted">Protéines, shake, sommeil, handstand : la journée est gagnée.</div>
      </motion.div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Handstand : un nœud de l'arbre s'allume
// ---------------------------------------------------------------------------

export function StageFx({ stage, skip, reduced, onIdle, onClose }: FxProps & { stage: number }) {
  const s = STAGES[stage - 1]
  useEffect(() => {
    if (!skip) sound.division()
  }, [skip])
  useAfter(reduced ? 0 : 1200, skip, onIdle)
  return (
    <div className="fx-panel" onClick={(e) => e.stopPropagation()}>
      <div className="stage-node">
        <motion.div className="stage-hex" initial={reduced ? false : { scale: 0.4, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
          <motion.div className="stage-hex-fill" initial={{ clipPath: reduced ? 'inset(0 0 0 0)' : 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)' }} transition={{ duration: 0.8, delay: 0.3 }} />
          <span className="goth-title">{stage}</span>
        </motion.div>
      </div>
      <div className="eyebrow gold">Arbre de compétences · niveau {stage} validé</div>
      <h1 className="fx-h goth-title">{s?.name}</h1>
      {stage < STAGES.length && <p className="muted">Niveau suivant débloqué : <b>{STAGES[stage].name}</b>.</p>}
      <Continue onClose={onClose} />
    </div>
  )
}
