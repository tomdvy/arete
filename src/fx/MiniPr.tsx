/**
 * Petit gain du quotidien (case cochée, pesée, handstand) : une vignette
 * non bloquante en bas de l'écran, avec la jauge de PR qui se remplit.
 * Ne capte pas la souris et disparaît seule.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { TIERS } from '../core/xp'
import { sound } from '../lib/feedback'
import { useUI } from '../store/ui'
import { rankColor } from '../ui/game'
import { netDelta } from './sequence'

export function MiniPr() {
  const mini = useUI((s) => s.mini)
  const net = mini ? netDelta(mini.frames) : 0
  useEffect(() => {
    if (!mini) return
    if (net > 0) sound.gain()
    else if (net < 0) sound.loss()
  }, [mini, net])

  const first = mini?.frames[0]
  const last = mini?.frames.at(-1)
  const tier = last ? TIERS[last.to.tierIndex] : null
  return (
    <div className="mini-pr-zone" aria-live="polite">
      <AnimatePresence>
        {mini && first && last && tier && (
          <motion.div
            key={mini.id}
            className={`mini-pr ${net < 0 ? 'is-loss' : ''}`}
            style={{ '--rank': rankColor(tier.rankIndex) } as React.CSSProperties}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            <motion.b className={`mini-pr-delta num ${net > 0 ? 'win' : net < 0 ? 'loss' : ''}`} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 16, delay: 0.1 }}>
              {net > 0 ? '+' : net < 0 ? '−' : '±'}{Math.abs(net)} PR
            </motion.b>
            <div className="mini-pr-body">
              <div className="row between tiny">
                <span>{last.label}</span>
                <span className="faint num">{tier.label} · {last.to.pr}/100</span>
              </div>
              <div className="mini-pr-track">
                <motion.i initial={{ width: `${first.from.pr}%` }} animate={{ width: `${last.to.pr}%` }} transition={{ duration: 0.7, delay: 0.25, ease: [0.3, 0.7, 0.2, 1] }} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
