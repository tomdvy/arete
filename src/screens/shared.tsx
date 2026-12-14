/**
 * Morceaux d'écran partagés : carte de rang, mini-courbe d'elo, flamme de série,
 * proposition de replanification après un match manqué.
 */
import { motion } from 'motion/react'
import { useId } from 'react'
import { addDays } from '../core/dates'
import { eloHistory } from '../core/elo'
import { useDerived, type Derived } from '../hooks/useDerived'
import { useUI } from '../store/ui'
import { Emblem } from '../ui/Emblem'
import { rankColor } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Bar, Card, Delta, Tag } from '../ui/kit'

/** Carte de rang : emblème, division, barre de PR, bilan de la semaine. */
export function RankCard({ delay = 0 }: { delay?: number }) {
  const d = useDerived()
  const setTab = useUI((s) => s.setTab)
  const { elo, rank } = d
  const color = rankColor(elo.tier.rankIndex)
  return (
    <Card tone="raised" hud delay={delay} className="rank-card" style={{ '--rank': color } as React.CSSProperties}>
      <div className="row" style={{ gap: 16 }}>
        <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 16, delay: delay + 0.1 }}>
          <Emblem tier={elo.tier} size={104} />
        </motion.div>
        <div className="grow">
          <div className="eyebrow">Classement</div>
          <div className="rank-name" style={{ color }}><RankTitle tier={elo.tier} /></div>
          <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            {elo.week.gained > 0 && <Delta value={elo.week.gained} />}
            {elo.week.lost > 0 && <Delta value={-elo.week.lost} />}
            {elo.week.gained === 0 && elo.week.lost === 0 && <span className="tiny faint">Aucune variation cette semaine</span>}
            {elo.protectionLeft > 0 && <Tag tone="accent" icon="shield">Protégé {elo.protectionLeft} j</Tag>}
          </div>
        </div>
      </div>
      <div className="row between" style={{ marginTop: 16, marginBottom: 6 }}>
        <span className="small"><b className="num" style={{ fontSize: 18 }}>{elo.current.pr}</b> <span className="faint">/ 100 PR</span></span>
        {rank.next && <span className="tiny faint">→ {rank.next.label}</span>}
      </div>
      <Bar value={elo.current.pr / 100} tone="rank" color={color} label="Points de rang dans la division" glow />
      {rank.blockedBy.length > 0 && rank.next && (
        <div className="promo">
          <div className="eyebrow" style={{ color: 'var(--gold)' }}>Série de promotion · {rank.next.rank.name}</div>
          {rank.blockedBy.map(({ trial, progress }) => (
            <div key={trial.label} className="promo-row">
              <span className={`promo-dot ${progress >= 1 ? 'on' : ''}`}>{progress >= 1 ? '✓' : '○'}</span>
              <span className="grow small">{trial.label}</span>
              <span className="tiny faint num">{Math.round(progress * 100)} %</span>
            </div>
          ))}
        </div>
      )}
      <button className="card-link" onClick={() => setTab('career')}>Carrière et historique d’elo <Icon name="chevronRight" size={14} /></button>
    </Card>
  )
}

/** Mini-courbe d'elo (8 dernières semaines). */
export function EloSpark({ d, days = 56 }: { d: Derived; days?: number }) {
  const hist = eloHistory(d.elo, d.date).filter((p) => p.date >= addDays(d.date, -days))
  if (hist.length < 2) return <p className="tiny faint">La courbe apparaît après ton premier match.</p>
  const W = 300
  const H = 64
  const lo = Math.min(...hist.map((h) => h.elo))
  const hi = Math.max(...hist.map((h) => h.elo))
  const span = Math.max(hi - lo, 10)
  const pts = hist.map((h, i) => [(i / (hist.length - 1)) * W, H - 6 - ((h.elo - lo) / span) * (H - 12)] as const)
  const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" role="img" aria-label={`Elo sur ${days} jours : de ${hist[0].elo} à ${hist.at(-1)!.elo}`}>
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path}L${W},${H}L0,${H}Z`} fill="url(#spark)" />
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

/** Flamme de série : plus la série est longue, plus elle est grande et vive. */
export function Flame({ streak, size = 44 }: { streak: number; size?: number }) {
  const heat = Math.min(streak / 12, 1)
  const lit = streak > 0
  // Identifiant propre à chaque flamme : sinon toutes partagent le premier dégradé de la page.
  const gid = `flame-${useId().replace(/:/g, '')}`
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`flame ${lit ? 'lit' : 'out'}`}
      animate={lit ? { scale: [1, 1.04 + heat * 0.04, 1] } : { scale: 1 }}
      transition={{ duration: 1.6 - heat * 0.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={lit ? '#e0233f' : '#2e2a2a'} />
          <stop offset="0.6" stopColor={lit ? '#ff6a3d' : '#3b3636'} />
          <stop offset="1" stopColor={lit ? '#ffe2b0' : '#5f5a55'} />
        </linearGradient>
      </defs>
      <path d="M24 45c8.5 0 14-5.6 14-13.2 0-8.4-6.9-13.6-9.3-22.3-5 3.6-7.4 8.7-7.1 13.6-2.8-1.3-4.6-3.9-5-6.7C12.4 19.8 10 24.6 10 31.8 10 39.4 15.5 45 24 45Z" fill={`url(#${gid})`} />
      {lit && <path d="M24 44c4 0 6.6-2.6 6.6-6.2 0-4-3.3-6.4-4.4-10.5-2.3 1.7-3.4 4-3.3 6.3-1.3-.6-2.1-1.8-2.3-3.1-1.6 2.3-2.6 4.4-2.6 7.3 0 3.6 2.6 6.2 6 6.2Z" fill="#fff6dc" opacity={0.5 + heat * 0.4} />}
    </motion.svg>
  )
}

/**
 * Nom de rang : le nom en gothique, la division (III, II, I) en capitales
 * droites — les chiffres romains sont illisibles en écriture gothique.
 */
export function RankTitle({ tier }: { tier: { rank: { name: string }; division: string | null } }) {
  return (
    <>
      {tier.rank.name}
      {tier.division && <span className="rank-div">{tier.division}</span>}
    </>
  )
}
