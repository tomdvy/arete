/**
 * Célébration : couronne de laurier qui se dessine, explosion de particules
 * dorées, XP qui défile, records, trophées, nouveau rang, citation.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { BADGES } from '../core/badges'
import { STAGES } from '../core/handstand'
import { EXERCISES } from '../core/program'
import type { Quote } from '../data/quotes'
import { haptic, sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { useUI, type Celebration as C } from '../store/ui'
import { Medal } from '../ui/Medal'
import { Button, Counter, QuoteBlock } from '../ui/kit'
import { kg } from '../ui/format'

export function Celebration() {
  const celebration = useUI((s) => s.celebration)
  return (
    <AnimatePresence>
      {celebration && <CelebrationBody key={JSON.stringify(celebration).slice(0, 60)} c={celebration} />}
    </AnimatePresence>
  )
}

function CelebrationBody({ c }: { c: C }) {
  const end = useUI((s) => s.endCelebration)
  const pickQuote = useStore((s) => s.pickQuote)
  const [quote, setQuote] = useState<Quote | null>(null)

  useEffect(() => {
    sound.victory()
    haptic.victory()
    const ctx = c.kind === 'stage' ? 'handstand' : c.kind === 'workout' && c.result.records.length ? 'record' : c.kind === 'workout' && c.result.rankAfter.index > c.result.rankBefore.index ? 'rankUp' : 'workoutDone'
    setQuote(pickQuote(ctx))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const rankUp = c.kind === 'workout' && c.result.rankAfter.index > c.result.rankBefore.index
  const badges = c.kind === 'workout' ? c.result.newBadges : c.kind === 'badge' ? c.badgeIds : []

  return (
    <motion.div
      className="celebration"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4 } }}
      role="dialog"
      aria-modal="true"
      aria-label="Célébration"
    >
      <GoldBurst />
      <div className="celebration-inner">
        <Laurel />

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7 }} style={{ textAlign: 'center' }}>
          {c.kind === 'workout' && (
            <>
              <div className="eyebrow">Gravée dans le marbre</div>
              <h1 className="engraved celebration-title">Séance accomplie</h1>
              <div className="celebration-xp num">+<Counter value={c.result.xp} duration={1.6} /> XP</div>
            </>
          )}
          {c.kind === 'stage' && (
            <>
              <div className="eyebrow">Étape {c.stage} validée</div>
              <h1 className="engraved celebration-title">{STAGES[c.stage - 1].name}</h1>
              <p className="muted" style={{ marginTop: 8 }}>{c.stage < 5 ? `Prochaine marche : ${STAGES[c.stage].name}` : 'Tu maîtrises l’équilibre libre.'}</p>
            </>
          )}
          {c.kind === 'badge' && (
            <>
              <div className="eyebrow">Nouveau trophée</div>
              <h1 className="engraved celebration-title">Salle des trophées</h1>
            </>
          )}
        </motion.div>

        {rankUp && c.kind === 'workout' && (
          <motion.div className="celebration-card gold" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.6, type: 'spring' }}>
            <div className="eyebrow">Nouveau rang</div>
            <div className="engraved" style={{ fontSize: 22, marginTop: 6 }}>{c.result.rankAfter.label}</div>
            <div className="tiny muted" style={{ marginTop: 4 }}>{c.result.rankAfter.rank.motto}</div>
          </motion.div>
        )}

        {c.kind === 'workout' && c.result.records.length > 0 && (
          <motion.div className="celebration-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Record{c.result.records.length > 1 ? 's' : ''} battu{c.result.records.length > 1 ? 's' : ''}</div>
            {c.result.records.map((r) => (
              <div key={r.exerciseId + r.kind} className="row between small" style={{ padding: '4px 0' }}>
                <span>{EXERCISES[r.exerciseId].name}</span>
                <span className="num" style={{ fontWeight: 700, color: 'var(--gold-light)' }}>
                  {r.kind === '1rm' ? `1RM ${kg(r.value)} kg` : `${kg(r.value, 2)} kg`} <span className="muted" style={{ fontWeight: 500 }}>(+{kg(r.value - r.previous)})</span>
                </span>
              </div>
            ))}
          </motion.div>
        )}

        {badges.length > 0 && (
          <motion.div className="row" style={{ justifyContent: 'center', gap: 14, flexWrap: 'wrap' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
            {badges.map((id, i) => {
              const b = BADGES.find((x) => x.id === id)
              if (!b) return null
              return (
                <motion.div key={id} style={{ textAlign: 'center', width: 96 }} initial={{ rotateY: 180, scale: 0 }} animate={{ rotateY: 0, scale: 1 }} transition={{ delay: 1.9 + i * 0.15, type: 'spring', stiffness: 90, damping: 11 }}>
                  <Medal tier={b.tier} shape={b.shape} size={78} />
                  <div className="tiny" style={{ marginTop: 4, fontWeight: 600 }}>{b.name}</div>
                </motion.div>
              )
            })}
          </motion.div>
        )}

        {quote && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2, duration: 1 }} style={{ textAlign: 'center', maxWidth: 420 }}>
            <QuoteBlock quote={quote} />
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }} style={{ width: '100%', maxWidth: 380 }}>
          <Button variant="primary" size="lg" block onClick={end}>Continuer</Button>
        </motion.div>
      </div>
    </motion.div>
  )
}

/** Couronne de laurier : la tige se trace, puis les feuilles éclosent une à une. */
function Laurel() {
  const leaves = Array.from({ length: 9 }, (_, i) => i)
  return (
    <svg width="190" height="160" viewBox="-100 -90 200 170" aria-hidden="true" className="laurel">
      <defs>
        <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe7b0" />
          <stop offset="0.5" stopColor="#d4af63" />
          <stop offset="1" stopColor="#8a6524" />
        </linearGradient>
      </defs>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <motion.path
            d="M-6 70 C-60 55 -86 10 -74 -52"
            fill="none"
            stroke="url(#leaf)"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          />
          {leaves.map((i) => {
            const t = i / (leaves.length - 1)
            // Position le long de la courbe (approximation) et orientation.
            const x = -6 + (-74 + 6) * Math.sin(t * Math.PI * 0.5) - 20 * Math.sin(t * Math.PI)
            const y = 70 - 122 * t
            const angle = -40 - t * 70
            return (
              <motion.g key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.25 + i * 0.07, type: 'spring', stiffness: 260, damping: 14 }} style={{ originX: `${x}px`, originY: `${y}px` }}>
                <path d={`M${x} ${y} q-9 -10 -2 -24 q9 12 2 24Z`} transform={`rotate(${angle} ${x} ${y})`} fill="url(#leaf)" />
                <path d={`M${x} ${y} q10 -2 18 -14 q-14 -2 -18 14Z`} transform={`rotate(${angle + 30} ${x} ${y})`} fill="url(#leaf)" opacity="0.85" />
              </motion.g>
            )
          })}
        </g>
      ))}
    </svg>
  )
}

/** Explosion de particules dorées (canvas 2D, ~180 étincelles avec gravité). */
function GoldBurst() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = (canvas.width = window.innerWidth * dpr)
    const h = (canvas.height = window.innerHeight * dpr)
    const cx = w / 2
    const cy = h * 0.3
    const colors = ['#fff3c9', '#ebd39a', '#d4af63', '#c08552', '#ffffff']
    const parts = Array.from({ length: 180 }, () => {
      const a = Math.random() * Math.PI * 2
      const v = (2 + Math.random() * 9) * dpr
      return {
        x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * dpr,
        r: (1 + Math.random() * 2.6) * dpr, c: colors[(Math.random() * colors.length) | 0],
        life: 1, decay: 0.006 + Math.random() * 0.012, tw: Math.random() * Math.PI * 2,
      }
    })
    let raf = 0
    const loop = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      let alive = 0
      for (const p of parts) {
        if (p.life <= 0) continue
        alive++
        p.vx *= 0.985
        p.vy = p.vy * 0.985 + 0.12 * dpr
        p.x += p.vx
        p.y += p.vy
        p.life -= p.decay
        p.tw += 0.3
        ctx.globalAlpha = Math.max(p.life, 0) * (0.6 + 0.4 * Math.sin(p.tw))
        ctx.fillStyle = p.c
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      if (alive) raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="burst" aria-hidden="true" />
}
