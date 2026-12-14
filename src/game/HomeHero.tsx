/**
 * Accueil : l'avatar en grand, comme l'écran de sélection d'un jeu de combat.
 * Il suit la souris du regard, s'embrase au survol, répond au clic avec un
 * geste et une réplique.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDerived } from '../hooks/useDerived'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Button } from '../ui/kit'
import { currentWeight } from '../core/weight'
import { kg } from '../ui/format'
import { Avatar } from './Avatar'
import { Backdrop } from './Backdrop'
import { isBloodMoon } from './moon'
import { challengeOf } from './objectives'
import { Icon } from '../ui/Icon'
import { LINES } from './lines'
import type { PoseName } from './rig'
import { useGame } from './useGame'

/** Le regard suit la souris (variables CSS, sans re-rendu React). */
function useLook(ref: React.RefObject<HTMLDivElement | null>, off: boolean) {
  useEffect(() => {
    if (off) return
    let raf = 0
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ref.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height * 0.25
        const lx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth / 2)))
        const ly = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 2)))
        el.style.setProperty('--lx', lx.toFixed(2))
        el.style.setProperty('--ly', ly.toFixed(2))
      })
    }
    window.addEventListener('mousemove', onMove)
    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [ref, off])
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function Meter({ label, value, detail, ratio }: { label: string; value: string; detail?: string; ratio: number }) {
  return (
    <div className="hero-meter">
      <div className="row between">
        <span className="eyebrow">{label}</span>
        <span className="num hero-meter-val">{value}{detail && <small> {detail}</small>}</span>
      </div>
      <div className="hero-meter-track"><span style={{ width: `${Math.max(3, Math.min(100, ratio * 100))}%` }} /></div>
    </div>
  )
}

export function HomeHero() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const ui = useUI()
  const reduced = useReducedMotion()
  const { look, gear, title, background, emotes } = useGame()
  const stage = useRef<HTMLDivElement>(null)
  useLook(stage, reduced)

  const pool = d.plan.workout && d.plan.workoutDone ? LINES.done : d.plan.workout ? [...LINES.matchDay, ...LINES[look.mood]] : LINES[look.mood]
  const [lineIdx, setLineIdx] = useState(() => hash(d.date) % pool.length)
  const [emote, setEmote] = useState<{ pose: PoseName; n: number } | null>(null)
  const [hover, setHover] = useState(false)
  const line = pool[lineIdx % pool.length]

  useEffect(() => {
    if (!emote) return
    const t = setTimeout(() => setEmote(null), 1700)
    return () => clearTimeout(t)
  }, [emote])

  const poke = () => {
    const e = emotes[(emote?.n ?? hash(d.date)) % Math.max(1, emotes.length)]
    setEmote({ pose: (e?.pose as PoseName) ?? 'flex', n: (emote?.n ?? 0) + 1 })
    setLineIdx((i) => i + 1)
    sound.flip()
  }

  const doneToday = data.workouts.some((w) => w.date === d.date)
  const moon = !doneToday && isBloodMoon(d.date, data.profile)
  const challenge = useMemo(() => (doneToday ? null : challengeOf(data, d.date)), [data, d.date, doneToday])

  const basePose: PoseName = look.mood === 'las' ? 'tired' : 'stand'
  const kgNow = currentWeight(data.weights, data.profile.startWeightKg)
  const { startWeightKg: start, goalWeightKg: goal } = data.profile

  return (
    <section className={`hero bg-${background} ${moon ? 'is-moon' : ''}`} aria-label="Ton combattant">
      <Backdrop id={background} />
      <div className="hero-slash" aria-hidden="true" />
      <div
        ref={stage}
        className="hero-stage"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={poke}
        role="button"
        tabIndex={0}
        aria-label="Faire réagir ton avatar"
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), poke())}
      >
        <Avatar look={look} gear={gear} pose={emote?.pose ?? basePose} boost={hover || emote ? 0.6 : 0} reduced={reduced} />
        <AnimatePresence mode="wait">
          <motion.div
            key={line}
            className="speech"
            initial={{ opacity: 0, scale: 0.85, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            {line}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="hero-info">
        <div className="eyebrow accent">Combattant · {d.elo.tier.label}</div>
        <h1 className="hero-name">{data.profile.name}</h1>
        <div className={`hero-title ${title ? `r-${title.rarity}` : ''}`}>
          {title ? title.name : 'Sans titre · les coffres en cachent'}
        </div>
        {(moon || challenge) && (
          <div className="hero-today">
            {moon && (
              <div className="hero-event moon">
                <Icon name="moon" size={16} />
                <div><b>Lune de sang</b><span>Le match d’aujourd’hui rapporte deux coffres.</span></div>
              </div>
            )}
            {challenge && (
              <div className="hero-event defi">
                <Icon name="sparkle" size={16} />
                <div><b>Défi surprise</b><span>{challenge.label}. Réussi : coffre épique minimum.</span></div>
              </div>
            )}
          </div>
        )}
        <div className="hero-meters">
          <Meter label="Carrure" value={kg(kgNow)} detail={`/ ${goal} kg`} ratio={look.mass} />
          <Meter label="Force" value={`+${Math.round(look.strength * 50)} %`} detail="1RM" ratio={look.strength} />
          <Meter label="Cou" value={`+${Math.round(look.neck * 60)} %`} ratio={look.neck} />
        </div>
        <div className="row hero-actions">
          {d.plan.workout && !d.plan.workoutDone && !data.active && (
            <Button variant="primary" size="lg" icon="play" kbd="L" onClick={() => ui.openModal({ id: 'lobby' })}>Lancer le match</Button>
          )}
          <Button variant="ghost" icon="eye" onClick={() => ui.openModal({ id: 'beforeAfter' })}>Avant / Maintenant</Button>
        </div>
        <p className="tiny faint hero-foot">
          {kgNow > start ? `+${(kgNow - start).toFixed(1).replace('.', ',')} kg depuis le début` : 'Ta silhouette suit ton poids, tes records et ton rang.'}
        </p>
      </div>
    </section>
  )
}
