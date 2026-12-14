/**
 * Jauge de PR animée : rejoue une suite de variations d'elo.
 *
 * - Gain : un segment blanc « fantôme » apparaît, puis la barre le remplit ;
 *   si elle atteint 100, la division change (impulsion + éclat + son).
 * - Perte : la barre se vide d'un coup, le segment perdu reste en rouge puis
 *   s'efface ; léger tremblement et son grave.
 * - Bouclier / rang protégé : un sceau « Rang protégé » apparaît.
 *
 * `skip` saute directement à l'état final. `reduced` (mouvement réduit) :
 * pas de remplissage ni de tremblement, juste l'état final en fondu.
 */
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { EloFrame } from '../core/elo'
import { TIERS } from '../core/xp'
import { sound } from '../lib/feedback'
import { rankColor } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Emblem } from '../ui/Emblem'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function PrMeter({ frames, skip, reduced, onDone, emblem = true, onFrame }: {
  frames: EloFrame[]
  skip: boolean
  reduced: boolean
  onDone: () => void
  emblem?: boolean
  /** Appelé au début de chaque variation (pour la liste à côté). */
  onFrame?: (index: number) => void
}) {
  const first = frames[0]
  const last = frames.at(-1)
  const [tier, setTier] = useState(first?.from.tierIndex ?? 0)
  const [frame, setFrame] = useState(-1)
  const [ghost, setGhost] = useState<{ from: number; to: number; tone: 'win' | 'loss' } | null>(null)
  const [pulse, setPulse] = useState(0)
  const [shake, setShake] = useState(0)
  const [shield, setShield] = useState(false)
  const pr = useMotionValue(first?.from.pr ?? 0)
  const width = useTransform(pr, (v) => `${Math.max(0, Math.min(100, v))}%`)
  const shown = useTransform(pr, (v) => Math.round(Math.max(0, Math.min(100, v))))
  const done = useRef(false)

  // Rejoue la séquence ; s'arrête net si on passe.
  useEffect(() => {
    if (!first || !last) return
    let cancelled = false
    const finish = () => {
      if (done.current) return
      done.current = true
      setTier(last.to.tierIndex)
      pr.set(last.to.pr)
      setGhost(null)
      onDone()
    }
    if (skip || reduced) {
      if (!skip && reduced) setFrame(frames.length - 1)
      finish()
      return
    }
    const run = async () => {
      await wait(450)
      for (let i = 0; i < frames.length; i++) {
        if (cancelled) return
        const f = frames[i]
        setFrame(i)
        onFrame?.(i)
        if (f.kind === 'shield' || f.protectedDrop) {
          setShield(true)
          sound.shield()
          await wait(900)
        }
        if (f.delta > 0) sound.gain()
        else if (f.delta < 0) {
          sound.loss()
          setShake((s) => s + 1)
        }
        await tween(f)
        if (cancelled) return
        await wait(380)
      }
      finish()
    }

    /** Anime une variation, division par division. */
    const tween = async (f: EloFrame) => {
      let cur = f.from.tierIndex
      const up = f.to.elo > f.from.elo
      const dur = (d: number) => Math.min(Math.max(Math.abs(d) * 0.022, 0.45), 1.1)
      while (!cancelled && cur !== f.to.tierIndex) {
        const target = up ? 100 : 0
        setGhost({ from: pr.get(), to: target, tone: up ? 'win' : 'loss' })
        await animate(pr, target, { duration: dur(target - pr.get()), ease: [0.3, 0.7, 0.2, 1] })
        if (cancelled) return
        cur += up ? 1 : -1
        setTier(cur)
        setPulse((p) => p + 1)
        if (up) sound.division()
        pr.set(up ? 0 : 100)
        await wait(260)
      }
      if (cancelled) return
      setGhost({ from: pr.get(), to: f.to.pr, tone: up ? 'win' : 'loss' })
      if (!up) {
        // Perte : la barre descend d'un coup, le segment rouge s'efface ensuite.
        pr.set(f.to.pr)
        await wait(700)
      } else {
        await wait(180)
        await animate(pr, f.to.pr, { duration: dur(f.to.pr - pr.get()), ease: [0.3, 0.7, 0.2, 1] })
      }
      setGhost(null)
    }

    void run()
    return () => {
      cancelled = true
    }
    // La séquence ne dépend que des images et du saut.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frames, skip, reduced])

  if (!first || !last) return null
  const t = TIERS[tier]
  const color = rankColor(t.rankIndex)
  const f = frames[Math.max(frame, 0)]
  const lo = ghost ? Math.min(ghost.from, ghost.to) : 0
  const hi = ghost ? Math.max(ghost.from, ghost.to) : 0

  return (
    <motion.div
      className="prm"
      style={{ '--rank': color } as React.CSSProperties}
      key={`shake-${shake}`}
      animate={shake ? { x: [0, -7, 6, -4, 3, 0] } : undefined}
      transition={{ duration: 0.42 }}
    >
      {emblem && (
        <motion.div key={`em-${pulse}`} className="prm-emblem" initial={pulse ? { scale: 1.25, filter: 'brightness(2)' } : false} animate={{ scale: 1, filter: 'brightness(1)' }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
          <Emblem tier={t} size={120} />
        </motion.div>
      )}
      <div className="prm-body">
        <div className="prm-head">
          <motion.span key={`t-${pulse}`} className="prm-tier" initial={pulse ? { opacity: 0, y: 10 } : false} animate={{ opacity: 1, y: 0 }}>
            {t.rank.name}{t.division && <span className="rank-div">{t.division}</span>}
          </motion.span>
          <span className="prm-pr num"><motion.b>{shown}</motion.b> / 100 PR</span>
        </div>
        <div className="prm-track">
          <motion.div className="prm-fill" style={{ width }} />
          {ghost && (
            <motion.div
              className={`prm-ghost ${ghost.tone}`}
              style={{ left: `${lo}%`, width: `${hi - lo}%` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: ghost.tone === 'loss' ? [1, 1, 0] : 1 }}
              transition={{ duration: ghost.tone === 'loss' ? 0.8 : 0.15 }}
            />
          )}
          {pulse > 0 && <motion.div key={`flash-${pulse}`} className="prm-flash" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />}
          <div className="prm-ticks" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        </div>
        <div className="prm-foot">
          {frame >= 0 && (
            <motion.span key={`d-${frame}`} className={`prm-delta num ${f.delta > 0 ? 'win' : f.delta < 0 ? 'loss' : 'muted'}`} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}>
              {f.delta > 0 ? '+' : f.delta < 0 ? '−' : '±'}{Math.abs(f.delta)} PR
            </motion.span>
          )}
          {frame >= 0 && <span className="prm-label">{f.label}</span>}
          {shield && (
            <motion.span className="prm-shield" initial={{ scale: 2, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
              <Icon name="shield" size={14} /> Rang protégé
            </motion.span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
