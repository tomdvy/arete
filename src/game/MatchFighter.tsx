/**
 * L'avatar pendant le match : en garde entre les séries, il frappe à chaque
 * série validée, sue à mesure que le match avance, et son aura monte avec le
 * combo. Un record fait « CRACK ». Rien ne pousse à écourter le repos : une
 * série plus rapide ne rapporte pas plus de combo.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EXERCISES } from '../core/program'
import { bodyweightAt, effectiveLoad, estimate1RM, exerciseHistory } from '../core/progression'
import type { ActiveWorkout, ISODate } from '../core/types'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { Avatar } from './Avatar'
import { combo } from './combo'
import { activeAsMatch } from './objectives'
import type { PoseName } from './rig'
import { useGame } from './useGame'

type Beat = { kind: 'hit' | 'record' | 'break'; n: number; id: number }

export function MatchFighter({ a, date }: { a: ActiveWorkout; date: ISODate }) {
  const data = useStore((s) => s.data)
  const reduced = useReducedMotion()
  const { look, gear } = useGame()
  const m = useMemo(() => activeAsMatch(a, date), [a, date])
  const c = useMemo(() => combo(m), [m])
  const cur = c.current
  const done = m.exercises.reduce((n, e) => n + e.sets.length, 0)
  const total = a.exercises.reduce((n, e) => n + e.sets.length, 0)

  // Dernière série validée (la plus récente) : est-ce un record ?
  const last = useMemo(() => {
    let best: { exerciseId: string; at: number; weightKg: number; reps: number; alt?: string } | null = null
    for (const e of a.exercises) for (const s of e.sets) if (s.done && typeof s.at === 'number' && (!best || s.at > best.at)) best = { exerciseId: e.exerciseId, at: s.at, weightKg: s.weightKg, reps: s.reps, alt: e.alternative }
    return best
  }, [a.exercises])
  const isRecord = useMemo(() => {
    if (!last || last.alt) return false
    const ex = EXERCISES[last.exerciseId]
    const h = exerciseHistory(data, last.exerciseId)
    if (!ex || !h.length) return false
    const prev = Math.max(...h.map((x) => x.best1RM))
    const bw = bodyweightAt(data.weights, date, data.profile.startWeightKg)
    return estimate1RM(effectiveLoad(ex, last, bw), last.reps) > prev * 1.005
  }, [last, data, date])

  const [beat, setBeat] = useState<Beat | null>(null)
  const prev = useRef({ done, combo: c.current, id: 0 })
  useEffect(() => {
    const p = prev.current
    if (done > p.done) {
      const broke = cur <= 1 && p.combo >= 3
      const kind: Beat['kind'] = isRecord ? 'record' : broke ? 'break' : 'hit'
      setBeat({ kind, n: cur, id: ++p.id })
      if (!broke && cur >= 2) sound.combo(cur)
    }
    prev.current = { done, combo: cur, id: p.id }
  }, [done, cur, isRecord])
  useEffect(() => {
    if (!beat) return
    const t = setTimeout(() => setBeat(null), beat.kind === 'record' ? 1800 : 1300)
    return () => clearTimeout(t)
  }, [beat])

  const pose: PoseName = beat?.kind === 'record' ? 'victory' : beat?.kind === 'hit' ? (c.current >= 4 ? 'roar' : 'crack') : beat?.kind === 'break' ? 'tired' : 'guard'
  const sweat = total ? Math.min(1, (done / total) * 1.2) : 0
  const boost = Math.min(1, c.current / 8)

  return (
    <section className={`fighter ${c.current >= 4 ? 'is-hot' : ''}`} aria-label="Ton combattant pendant le match">
      <div className="fighter-stage">
        <Avatar look={look} gear={gear} pose={pose} sweat={sweat} boost={boost} reduced={reduced} />
      </div>
      <AnimatePresence>
        {beat && !reduced && (
          <motion.div
            key={beat.id}
            className={`fighter-sfx k-${beat.kind}`}
            initial={{ scale: 2, opacity: 0, rotate: beat.kind === 'break' ? 0 : -10 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: 'spring', stiffness: 520, damping: 22 }}
          >
            {beat.kind === 'record' ? 'CRACK' : beat.kind === 'break' ? 'Combo brisé' : c.current >= 4 ? 'DOOM' : 'TCHAK'}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="fighter-combo" title="Une série dans la fourchette de reps, sans dépasser le repos prévu de plus de 2 min : +1. Aller plus vite ne rapporte rien.">
        <span className="eyebrow">Combo</span>
        <motion.b key={c.current} className="num fighter-n" initial={reduced ? false : { scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
          ×{c.current}
        </motion.b>
        <span className="tiny faint">Meilleur ×{c.max}</span>
      </div>
    </section>
  )
}
