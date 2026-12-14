/**
 * Combat contre le boss de la semaine : chaque coup est une entaille
 * d'encre avec son onomatopée, la barre de vie fond. Le coup final coupe
 * l'ombre en deux et tamponne VAINCU.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { Continue } from '../fx/Continue'
import { usePhases, type FxProps } from '../fx/timing'
import { sound } from '../lib/feedback'
import { Avatar } from './Avatar'
import { bossLook, type BossHit, type BossState } from './bosses'
import { useGame } from './useGame'

const SFX: Record<BossHit['kind'], string> = { match: 'SLASH', weak: 'CRACK', day: 'TCHAK', season: 'DOOM' }
const HIT_MS = 720
const MAX_SHOWN = 4

/** Les coups montrés un par un (au-delà de 4, les premiers sont regroupés). */
function groupHits(hits: BossHit[]): BossHit[] {
  if (hits.length <= MAX_SHOWN) return hits
  const head = hits.slice(0, hits.length - MAX_SHOWN + 1)
  const merged: BossHit = { ...head[head.length - 1], amount: head.reduce((s, h) => s + h.amount, 0), label: `${head.length} coups` }
  return [merged, ...hits.slice(hits.length - MAX_SHOWN + 1)]
}

/** Tracé d'une entaille (varie selon le coup). */
const slashPath = (i: number) => {
  const flip = i % 2 ? -1 : 1
  return `M${200 - 170 * flip} ${110 + i * 40} Q200 ${230 + i * 12} ${200 + 170 * flip} ${300 + i * 26}`
}

export function BossFx({ boss, from, hits, skip, reduced, onIdle, onClose }: FxProps & { boss: BossState; from: number; hits: BossHit[] }) {
  const { look } = useGame()
  const shown = useMemo(() => groupHits(hits), [hits])
  const down = boss.status === 'down' && boss.hp === 0
  const times = useMemo(() => {
    const t = shown.map((_, i) => 650 + i * HIT_MS)
    if (down) t.push(650 + shown.length * HIT_MS + 250, 650 + shown.length * HIT_MS + 900)
    else t.push(650 + shown.length * HIT_MS + 200)
    return t
  }, [shown, down])
  const phase = usePhases(times, skip, reduced)
  const hitsDone = Math.min(phase, shown.length)
  const hp = Math.max(0, from - shown.slice(0, hitsDone).reduce((s, h) => s + h.amount, 0))
  const current = hitsDone > 0 && phase <= shown.length ? shown[hitsDone - 1] : null
  const broken = down && phase >= shown.length + 1
  const stamped = down && phase >= shown.length + 2
  const end = phase >= times.length

  useEffect(() => {
    if (skip || reduced || !current) return
    sound.slash()
  }, [current, skip, reduced])
  useEffect(() => {
    if (!skip && !reduced && stamped) sound.seal()
  }, [stamped, skip, reduced])
  useEffect(() => {
    if (end) onIdle()
  }, [end, onIdle])

  const blook = bossLook(look, boss)
  const pct = (hp / boss.maxHp) * 100
  const ghost = (from / boss.maxHp) * 100

  return (
    <div className={`boss-fx ${broken ? 'is-broken' : ''}`}>
      <div className="boss-info">
        <span className="eyebrow accent">Boss de la semaine · étage {boss.def.week}</span>
        <h1 className="goth-title boss-name">{boss.def.name}</h1>
        <p className="boss-taunt">« {boss.def.taunt} »</p>
        <div className="boss-hp" aria-label={`Vie du boss : ${hp} sur ${boss.maxHp}`}>
          <div className="row between">
            <span className="eyebrow">Vie</span>
            <span className="num boss-hp-n">{hp}<small> / {boss.maxHp}</small></span>
          </div>
          <div className="boss-hp-track">
            <motion.span className="boss-hp-ghost" initial={{ width: `${ghost}%` }} animate={{ width: `${end ? pct : ghost}%` }} transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : 0.3 }} />
            <motion.span className="boss-hp-fill" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: reduced ? 0 : 0.35, ease: [0.2, 0.8, 0.2, 1] }} />
          </div>
        </div>
        <ul className="boss-log">
          {shown.map((h, i) => (
            <motion.li key={i} initial={false} animate={{ opacity: i < hitsDone ? 1 : 0.25, x: i < hitsDone ? 0 : -6 }} className={`k-${h.kind}`}>
              <span>{h.label}</span>
              <b className="num">−{h.amount}</b>
            </motion.li>
          ))}
        </ul>
        {!down && end && <p className="small muted boss-left">Encore {hp} PV. Le prochain match lui en retire {boss.def.final ? 12 : 30}.</p>}
      </div>

      <div className="boss-stage" aria-hidden="true">
        <motion.div
          className="boss-body"
          key={`shake-${hitsDone}`}
          initial={false}
          animate={current && !reduced ? { x: [0, -16, 12, -6, 0], rotate: [0, -2, 1.5, 0, 0] } : { x: 0 }}
          transition={{ duration: 0.35 }}
        >
          {broken ? (
            <>
              <motion.div className="boss-half top" initial={{ x: 0, y: 0, rotate: 0 }} animate={reduced ? { opacity: 0.25 } : { x: -40, y: -30, rotate: -8, opacity: 0.35 }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}>
                <Avatar look={blook} pose="tired" shade={boss.def.shade} reduced />
              </motion.div>
              <motion.div className="boss-half bottom" initial={{ x: 0, y: 0, rotate: 0 }} animate={reduced ? { opacity: 0.25 } : { x: 30, y: 26, rotate: 6, opacity: 0.35 }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}>
                <Avatar look={blook} pose="tired" shade={boss.def.shade} reduced />
              </motion.div>
            </>
          ) : (
            <Avatar look={blook} pose={current ? 'tired' : 'guard'} shade={boss.def.shade} reduced={reduced} />
          )}
        </motion.div>

        {/* Entailles d'encre */}
        <svg className="boss-slashes" viewBox="0 0 400 500">
          {shown.slice(0, hitsDone).map((h, i) => (
            <motion.path
              key={i}
              d={slashPath(i)}
              fill="none"
              stroke={h.kind === 'weak' ? '#e6b45a' : '#f6f1e8'}
              strokeWidth={h.kind === 'match' || h.kind === 'weak' ? 7 : 4}
              strokeLinecap="round"
              initial={reduced || skip ? false : { pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: i === hitsDone - 1 && !broken ? 1 : 0.35 }}
              transition={{ duration: 0.18 }}
              style={{ filter: 'drop-shadow(0 0 6px #e0233f)' }}
            />
          ))}
          {broken && <motion.path d="M20 300 L380 180" stroke="#fff" strokeWidth="10" strokeLinecap="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1, opacity: [1, 1, 0.6] }} transition={{ duration: 0.25 }} />}
        </svg>

        <AnimatePresence>
          {current && !reduced && (
            <motion.div key={hitsDone} className={`boss-sfx k-${current.kind}`} initial={{ scale: 2.2, opacity: 0, rotate: hitsDone % 2 ? 10 : -12 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
              {SFX[current.kind]}
              <small className="num">−{current.amount}</small>
            </motion.div>
          )}
        </AnimatePresence>

        {stamped && (
          <motion.div className="boss-stamp" initial={reduced ? false : { scale: 3, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }}>
            Vaincu
          </motion.div>
        )}
      </div>
      <Continue onClose={onClose} show={end} label={down ? 'Ouvrir son coffre' : 'Continuer'} />
    </div>
  )
}
