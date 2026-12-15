/**
 * La Tour : la saison en douze étages, du pied au trône. Chaque semaine
 * complète éclaire son étage (vitraux rouges). L'étage en cours pulse ;
 * un clic montre son boss, son état et la semaine du programme.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { addDays, formatDayMonth } from '../core/dates'
import { CYCLE } from '../core/program'
import { useDerived } from '../hooks/useDerived'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { RANKS } from '../core/xp'
import { CHAPTERS, chaptersUnlocked } from './story'
import { Icon } from '../ui/Icon'
import { Card } from '../ui/kit'
import { Avatar } from './Avatar'
import { bossLook, HIT, seasonBosses, type BossDef, type BossState } from './bosses'
import { ITEM } from './items'
import { useGame } from './useGame'

type Floor = { def: BossDef; weekStart: string; boss: BossState | null; lit: boolean; now: boolean }

const W = 360
const FLOOR_H = 50
const GROUND = 720
const floorY = (i: number) => GROUND - (i + 1) * FLOOR_H
/** La tour se resserre en montant. */
const halfW = (i: number) => 138 - i * 5.5

const STATUS_LABEL: Record<string, string> = {
  fighting: 'Combat en cours',
  down: 'Vaincu',
  fled: 'S’est enfui · il reviendra',
  asleep: 'Endormi · semaine sous bouclier',
  sanctuary: 'Sanctuaire',
  lit: 'Sanctuaire éclairé',
}

function FloorShape({ f, i, selected, onSelect, reduced }: { f: Floor; i: number; selected: boolean; onSelect: () => void; reduced: boolean }) {
  const y = floorY(i)
  const hw = halfW(i)
  const hwTop = halfW(i + 1)
  const cx = W / 2
  const future = !f.boss
  const status = f.boss?.status
  const glass = f.lit ? '#e0233f' : f.now ? '#5b1220' : future ? '#262022' : '#2a1d20'
  const win = (x: number, w: number) => `M${x} ${y + FLOOR_H - 8} V${y + 22} Q${x} ${y + 12} ${x + w / 2} ${y + 9} Q${x + w} ${y + 12} ${x + w} ${y + 22} V${y + FLOOR_H - 8} Z`
  const count = f.def.final ? 1 : 3
  const ww = f.def.final ? 40 : 22
  const xs = f.def.final ? [cx - 20] : [cx - hw * 0.62, cx - 11, cx + hw * 0.62 - 22]
  return (
    <g
      className={`tw-floor ${f.now ? 'is-now' : ''} ${selected ? 'is-sel' : ''} ${future ? 'is-future' : ''} st-${status ?? 'future'}`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-label={`Étage ${i + 1} : ${f.def.name}${status ? `, ${STATUS_LABEL[status]}` : ''}`}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect())}
    >
      <path d={`M${cx - hw} ${y + FLOOR_H} L${cx - hwTop} ${y} L${cx + hwTop} ${y} L${cx + hw} ${y + FLOOR_H} Z`} className="tw-wall" />
      {/* Corniche */}
      <path d={`M${cx - hwTop - 6} ${y} H${cx + hwTop + 6}`} className="tw-ledge" />
      {f.def.sanctuary ? (
        <g>
          <circle cx={cx} cy={y + FLOOR_H / 2 + 2} r="17" fill={glass} className="tw-glass" />
          <path d={`M${cx - 17} ${y + FLOOR_H / 2 + 2} H${cx + 17} M${cx} ${y + FLOOR_H / 2 - 15} V${y + FLOOR_H / 2 + 19} M${cx - 12} ${y + 15} L${cx + 12} ${y + 39} M${cx + 12} ${y + 15} L${cx - 12} ${y + 39}`} stroke="#0b0a0b" strokeWidth="2.5" />
        </g>
      ) : (
        Array.from({ length: count }, (_, k) => (
          <g key={k}>
            <path d={win(xs[k], ww)} fill={glass} className="tw-glass" />
            <path d={`M${xs[k] + ww / 2} ${y + 10} V${y + FLOOR_H - 8}`} stroke="#0b0a0b" strokeWidth="2" />
          </g>
        ))
      )}
      {/* Marques d'état sur le côté droit */}
      {status === 'down' && <path d={`M${cx + hw + 10} ${y + 14} l18 22 M${cx + hw + 28} ${y + 14} l-18 22`} className="tw-mark down" />}
      {status === 'asleep' && <text x={cx + hw + 10} y={y + 33} className="tw-mark zz">z z</text>}
      {status === 'fled' && <path d={`M${cx + hw + 10} ${y + 25} h20 m-6 -6 l6 6 l-6 6`} className="tw-mark fled" />}
      {f.def.final && <path d={`M${cx - 16} ${y + 6} l5 -14 l6 9 l5 -13 l5 13 l6 -9 l5 14 Z`} className="tw-crown" />}
      {/* Numéro d'étage */}
      <text x={cx - hw - 14} y={y + FLOOR_H / 2 + 5} className="tw-num" textAnchor="end">{i + 1}</text>
      {f.now && !reduced && <path d={`M${cx - hw} ${y + FLOOR_H} L${cx - hwTop} ${y} L${cx + hwTop} ${y} L${cx + hw} ${y + FLOOR_H} Z`} className="tw-pulse" />}
    </g>
  )
}

function TowerArt({ floors, selected, onSelect, reduced }: { floors: Floor[]; selected: number; onSelect: (i: number) => void; reduced: boolean }) {
  const top = floorY(11)
  const cx = W / 2
  const hw = halfW(12)
  const nowIdx = floors.findIndex((f) => f.now)
  return (
    <svg viewBox={`0 0 ${W} 760`} className="tower-svg" role="group" aria-label="La Tour de la saison">
      <defs>
        <radialGradient id="tw-moon">
          <stop offset="0" stopColor="#ff4a63" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="#9e1028" stopOpacity="0.5" />
          <stop offset="1" stopColor="#9e1028" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={W * 0.72} cy={90} r={70} fill="url(#tw-moon)" />
      <circle cx={W * 0.72} cy={90} r={34} fill="#e0233f" opacity="0.85" />
      {/* Flèche */}
      <path d={`M${cx - hw - 8} ${top} L${cx} ${top - 110} L${cx + hw + 8} ${top} Z`} className="tw-spire" />
      <path d={`M${cx} ${top - 110} V${top - 140} M${cx - 10} ${top - 128} H${cx + 10}`} className="tw-spire-line" />
      {floors.map((f, i) => <FloorShape key={i} f={f} i={i} selected={selected === i} onSelect={() => onSelect(i)} reduced={reduced} />)}
      {/* Sol et porte */}
      <path d={`M10 ${GROUND} H${W - 10}`} className="tw-ground" />
      <path d={`M${cx - 20} ${GROUND} V${GROUND - 26} Q${cx} ${GROUND - 44} ${cx + 20} ${GROUND - 26} V${GROUND} Z`} fill="#070707" stroke="#3a3536" strokeWidth="2" />
      {/* Tu es ici */}
      {nowIdx >= 0 && (
        <g className="tw-here" transform={`translate(${cx - halfW(nowIdx) - 46} ${floorY(nowIdx) + FLOOR_H / 2})`}>
          <path d="M0 0 l14 -8 v16 Z" fill="#f6f1e8" transform="translate(18 0)" />
        </g>
      )}
    </svg>
  )
}

function FloorDetail({ f, i, reduced }: { f: Floor; i: number; reduced: boolean }) {
  const { look } = useGame()
  const plan = CYCLE[i]
  const b = f.boss
  const sanctuary = !!f.def.sanctuary
  return (
    <motion.div key={i} className="tw-detail" initial={reduced ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
      <div className="tw-detail-head">
        <div>
          <span className="eyebrow accent">Étage {i + 1} · semaine du {formatDayMonth(f.weekStart)}{f.now ? ' · maintenant' : ''}</span>
          <h2 className="tw-boss-name">{f.def.name}</h2>
          <p className="tw-taunt">« {f.def.taunt} »</p>
        </div>
      </div>
      <div className="tw-detail-grid">
        <div className={`tw-portrait st-${b?.status ?? 'future'}`}>
          {sanctuary ? (
            <svg viewBox="0 0 120 140" className="sanctuary-art"><path d="M14 136 V64 Q14 18 60 8 Q106 18 106 64 V136 Z" fill="#0b0a0b" stroke="#f3eee6" strokeWidth="2" /><path d="M30 136 V70 Q30 34 60 26 Q90 34 90 70 V136 Z" fill={b?.status === 'lit' ? '#e0233f' : '#2a0a10'} opacity="0.7" /><path d="M60 30 V136 M30 84 H90" stroke="#0b0a0b" strokeWidth="4" /></svg>
          ) : (
            <Avatar look={bossLook(look, b ?? ({ def: f.def } as BossState))} pose={b?.status === 'down' ? 'tired' : 'guard'} shade={f.def.shade} reduced />
          )}
          {!b && !sanctuary && <span className="tw-veil">?</span>}
          {b?.status === 'down' && <span className="boss-card-stamp">Vaincu</span>}
        </div>
        <div className="tw-info">
          <div className={`tw-status st-${b?.status ?? 'future'}`}>{b ? STATUS_LABEL[b.status] : 'À venir'}</div>
          {b && !sanctuary && b.status !== 'asleep' && (
            <div className="boss-card-hp">
              <div className="boss-hp-track small"><span className="boss-hp-fill" style={{ width: `${(b.hp / b.maxHp) * 100}%` }} /></div>
              <span className="num">{b.hp}<small>/{b.maxHp}</small></span>
            </div>
          )}
          <div className={`boss-card-weak ${b?.weakDone ? 'done' : ''}`}>
            <Icon name={b?.weakDone ? 'check' : sanctuary ? 'flame' : 'target'} size={14} />
            <span>{sanctuary ? f.def.weakLabel : f.def.final ? f.def.weakLabel : `Point faible : ${f.def.weakLabel.charAt(0).toLowerCase()}${f.def.weakLabel.slice(1)}`}</span>
          </div>
          {b && b.hits.length > 0 && !sanctuary && (
            <ul className="tw-hits">
              {b.hits.slice(-5).map((h, k) => <li key={k} className={`k-${h.kind}`}><span>{h.label} · {formatDayMonth(h.date)}</span><b className="num">−{h.amount}</b></li>)}
            </ul>
          )}
          {f.def.title && ITEM[f.def.title] && (
            <p className="tiny faint">Récompense : coffre {f.def.final ? 'légendaire' : 'rare'} + titre <b className={b?.status === 'down' ? 'gold' : ''}>{b?.status === 'down' ? ITEM[f.def.title].name : '???'}</b></p>
          )}
          <div className="tw-program">
            <span>{plan.deload ? 'Décharge' : plan.phase}</span>
            <span>{plan.sets.main} séries principales</span>
            <span>RIR {plan.rir}</span>
          </div>
          {plan.deload && !sanctuary && <p className="tiny faint">Semaine de décharge : le combat ne demande rien de plus que le programme.</p>}
        </div>
      </div>
    </motion.div>
  )
}

export function Tower() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const reduced = useReducedMotion()
  const floors = useMemo<Floor[]>(() => {
    const season = seasonBosses(data, d.date)
    return season.map((x) => {
      const boss = 'future' in x ? null : x
      const lit = d.reg.weeks.some((w) => w.weekStart === x.weekStart && w.status === 'complete')
      return { def: x.def, weekStart: x.weekStart, boss, lit, now: x.weekStart <= d.date && d.date <= addDays(x.weekStart, 6) }
    })
  }, [data, d.date, d.reg.weeks])
  const nowIdx = Math.max(0, floors.findIndex((f) => f.now))
  const [sel, setSel] = useState<number | null>(null)
  const selected = sel ?? nowIdx
  const litCount = floors.filter((f) => f.lit).length
  const downCount = floors.filter((f) => f.boss?.status === 'down').length

  return (
    <Card className="tower-card" delay={0}>
      <div className="tower-left">
        <TowerArt floors={floors} selected={selected} onSelect={setSel} reduced={reduced} />
      </div>
      <div className="tower-right">
        <div className="tower-top">
          <div>
            <span className="eyebrow">Saison {d.plan.cycle} · la Tour</span>
            <h1 className="tower-title">Étage {nowIdx + 1}<small> / 12</small></h1>
          </div>
          <div className="tower-stats">
            <div><span className="eyebrow">Éclairés</span><b className="num">{litCount}</b></div>
            <div><span className="eyebrow">Vaincus</span><b className="num">{downCount}</b></div>
          </div>
        </div>
        <AnimatePresence mode="wait">
          <FloorDetail key={selected} f={floors[selected]} i={selected} reduced={reduced} />
        </AnimatePresence>
        <StoryLine />
        <p className="tiny faint tower-foot">
          Une semaine complète éclaire son étage. Match −{HIT.match} PV au boss, bonne journée −{HIT.day}, point faible −{HIT.weak}. Un boss non vaincu s’enfuit : aucune perte.
        </p>
      </div>
    </Card>
  )
}

/** Le récit, relié à la tour : dernier chapitre ouvert et le suivant. */
function StoryLine() {
  const { elo } = useDerived()
  const openCollection = useUI((s) => s.openCollection)
  const n = chaptersUnlocked(elo)
  const next = CHAPTERS[n]
  return (
    <button className="tower-story" onClick={() => openCollection('story')}>
      <span className="eyebrow">Récit</span>
      <span className="tower-story-ch">Chapitre {n} · {CHAPTERS[n - 1].title}</span>
      <span className="tiny faint grow">{next ? `Chapitre ${n + 1} au rang ${RANKS[next.rank].name}` : 'Tous les chapitres sont ouverts'}</span>
      <span className="tiny tower-story-go">Relire <Icon name="skip" size={12} /></span>
    </button>
  )
}
