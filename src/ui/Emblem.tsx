/**
 * Emblèmes de rang : dessins SVG originaux, un par rang.
 *
 * La silhouette se complexifie en montant (bouclier → ailes → couronne →
 * cristal → gemme → flamme → étoile) et la division se lit aux chevrons :
 * 1 chevron = III, 2 = II, 3 = I. Le rang final (Arétè) n'a pas de division.
 */
import { useId } from 'react'
import { RANKS, TIERS, type Tier } from '../core/xp'
import { rankColor, shade } from './game'

const SHIELD = 'M0 -40 L32 -28 L32 6 Q32 28 0 44 Q-32 28 -32 6 L-32 -28 Z'
const SHIELD_SHARP = 'M0 -42 L33 -30 L33 4 Q30 26 0 46 Q-30 26 -33 4 L-33 -30 Z'
const CRYSTAL = 'M0 -46 L28 -24 L28 20 L0 46 L-28 20 L-28 -24 Z'
const GEM = 'M-32 -12 L-17 -34 L17 -34 L32 -12 L0 46 Z'
const STAR = (() => {
  // Étoile à 8 branches, longues et courtes en alternance.
  const pts: string[] = []
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2
    const r = i % 2 === 0 ? (i % 4 === 0 ? 48 : 38) : 20
    pts.push(`${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`)
  }
  return `M${pts.join(' L')} Z`
})()

const BODY = [SHIELD, SHIELD, SHIELD_SHARP, SHIELD_SHARP, CRYSTAL, GEM, SHIELD_SHARP, STAR]

/** Ailes latérales : nombre de lames par rang. */
const WING_BLADES = [0, 1, 2, 2, 3, 3, 4, 4]

export function Emblem({
  tier, rankIndex: ri, division, size = 96, glow = true, locked, className,
}: {
  tier?: Tier
  rankIndex?: number
  division?: string | null
  size?: number
  glow?: boolean
  locked?: boolean
  className?: string
}) {
  const uid = useId().replace(/:/g, '')
  const rankIndex = tier?.rankIndex ?? ri ?? 0
  const div = tier ? tier.division : division ?? null
  const base = locked ? '#3a4458' : rankColor(rankIndex)
  const light = shade(base, 0.55)
  const dark = shade(base, -0.55)
  const chevrons = div === 'I' ? 3 : div === 'II' ? 2 : div === 'III' ? 1 : 0
  const blades = WING_BLADES[rankIndex]
  const body = BODY[rankIndex]

  return (
    <svg
      width={size}
      height={size}
      viewBox="-60 -60 120 120"
      className={`emblem ${className ?? ''}`}
      role="img"
      aria-label={locked ? 'Rang non atteint' : `Emblème ${RANKS[rankIndex].name}${div ? ` ${div}` : ''}`}
    >
      <defs>
        <linearGradient id={`b${uid}`} x1="0" y1="-1" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`i${uid}`} x1="0" y1="-1" x2="0" y2="1">
          <stop offset="0" stopColor={shade(base, -0.35)} />
          <stop offset="1" stopColor={shade(base, -0.78)} />
        </linearGradient>
        <radialGradient id={`g${uid}`}>
          <stop offset="0" stopColor={base} stopOpacity="0.45" />
          <stop offset="1" stopColor={base} stopOpacity="0" />
        </radialGradient>
      </defs>

      {glow && !locked && <circle r="58" fill={`url(#g${uid})`} />}

      {/* Halo et rayons des derniers rangs */}
      {rankIndex >= 5 && !locked && (
        <circle r="53" fill="none" stroke={base} strokeOpacity="0.35" strokeWidth="1" strokeDasharray={rankIndex >= 7 ? '2 3' : '10 4'} />
      )}
      {rankIndex >= 7 && !locked && Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="0" y1="-50" x2="0" y2="-57" stroke={light} strokeWidth="1.5" transform={`rotate(${i * 30})`} />
      ))}

      {/* Ailes : lames symétriques */}
      {blades > 0 && [-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {Array.from({ length: blades }, (_, i) => {
            const y = -18 + i * 13
            const len = 20 + (blades - i) * 4 + (rankIndex >= 6 ? 4 : 0)
            return (
              <path
                key={i}
                d={`M26 ${y} L${26 + len} ${y - 10 + i * 2} L${26 + len - 6} ${y + 2} L26 ${y + 8} Z`}
                fill={`url(#b${uid})`}
                stroke={dark}
                strokeWidth="0.8"
                opacity={1 - i * 0.12}
              />
            )
          })}
        </g>
      ))}

      {/* Couronne (Or) / flamme (Olympien) au sommet */}
      {rankIndex === 3 && (
        <path d="M-20 -30 L-20 -46 L-10 -38 L0 -52 L10 -38 L20 -46 L20 -30 Z" fill={`url(#b${uid})`} stroke={dark} strokeWidth="1" />
      )}
      {rankIndex === 6 && (
        <path d="M0 -60 C10 -48 14 -42 8 -34 C14 -36 16 -40 16 -44 C22 -36 20 -28 12 -24 L-12 -24 C-20 -28 -22 -36 -16 -44 C-16 -40 -14 -36 -8 -34 C-14 -42 -10 -48 0 -60 Z" fill={`url(#b${uid})`} stroke={dark} strokeWidth="1" />
      )}

      {/* Corps */}
      <path d={body} fill={`url(#b${uid})`} stroke={light} strokeOpacity="0.7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={body} transform="scale(0.78)" fill={`url(#i${uid})`} stroke={base} strokeOpacity="0.8" strokeWidth="1.2" strokeLinejoin="round" />

      {/* Facettes (cristal, gemme) */}
      {rankIndex === 4 && <path d="M0 -36 L0 36 M-22 -18 L22 18 M22 -18 L-22 18" stroke={light} strokeOpacity="0.18" strokeWidth="1" />}
      {rankIndex === 5 && <path d="M-25 -10 L25 -10 M-13 -26 L-6 -10 L0 34 L6 -10 L13 -26" stroke={light} strokeOpacity="0.25" strokeWidth="1" fill="none" />}

      {/* Marque centrale : un Λ (le A d'Arétè sans barre) */}
      <path d="M-11 4 L0 -18 L11 4" fill="none" stroke={locked ? '#55627a' : light} strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" />

      {/* Chevrons de division */}
      {Array.from({ length: chevrons }, (_, i) => (
        <path key={i} d={`M-10 ${12 + i * 8} L0 ${18 + i * 8} L10 ${12 + i * 8}`} fill="none" stroke={locked ? '#55627a' : light} strokeWidth="2.6" strokeLinecap="square" />
      ))}
    </svg>
  )
}

/** Emblème d'un palier par son index (0 = Fer III). */
export function TierEmblem({ index, ...rest }: { index: number } & Omit<Parameters<typeof Emblem>[0], 'tier'>) {
  return <Emblem tier={TIERS[Math.max(0, Math.min(index, TIERS.length - 1))]} {...rest} />
}
