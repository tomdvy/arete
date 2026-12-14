/**
 * Le coffre : un reliquaire de fer et de bois noir, couvercle bombé,
 * serrure en « A ». La lueur de la fente annonce la rareté.
 */
import { motion } from 'motion/react'
import type { Rarity } from './items'
import { RARITY_HEX } from './palette'

export function ChestArt({ rarity, open, shaking, reduced }: { rarity: Rarity; open: boolean; shaking: boolean; reduced?: boolean }) {
  const c = RARITY_HEX[rarity]
  return (
    <svg viewBox="0 0 300 260" className={`chest-art ${shaking && !reduced ? `shake-${rarity}` : ''}`} aria-hidden="true">
      <defs>
        <radialGradient id={`chest-glow-${rarity}`}>
          <stop offset="0" stopColor={c} stopOpacity="0.55" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="150" cy="232" rx="140" ry="26" fill={`url(#chest-glow-${rarity})`} />
      {/* Caisse */}
      <path d="M44 132 L256 132 L246 232 L54 232 Z" fill="#151213" stroke="#f3eee6" strokeWidth="2.5" />
      <path d="M44 132 L256 132 L246 232 L54 232 Z" fill="none" stroke="#e0233f" strokeWidth="2" transform="translate(5 4)" opacity="0.5" />
      {[88, 212].map((x) => <path key={x} d={`M${x - 9} 132 h18 l-2 100 h-14 Z`} fill="#2b2829" stroke="#f3eee6" strokeWidth="1.5" />)}
      <path d="M50 178 L250 178 L249 192 L51 192 Z" fill="#2b2829" stroke="#f3eee6" strokeWidth="1.5" />
      {[60, 116, 184, 240].map((x) => <circle key={x} cx={x} cy={185} r="2.4" fill="#f3eee6" />)}
      {/* Pointes aux coins */}
      {[[44, 232, -1], [256, 232, 1]].map(([x, y, s]) => <path key={x} d={`M${x} ${y} l${s * 14} 8 l${-s * 8} -16 Z`} fill="#f3eee6" />)}
      {/* Couvercle */}
      <motion.g
        initial={false}
        animate={open ? { y: -150, rotate: -24, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 14 }}
        style={{ transformOrigin: '150px 130px' }}
      >
        <path d="M40 132 Q40 58 150 52 Q260 58 260 132 Z" fill="#1a1617" stroke="#f3eee6" strokeWidth="2.5" />
        {[88, 212].map((x) => <path key={x} d={`M${x - 9} 132 Q${x - 9} ${x < 150 ? 70 : 70} ${x + (x < 150 ? 12 : -12)} 62 l8 2 Q${x + 9} 74 ${x + 9} 132 Z`} fill="#2b2829" stroke="#f3eee6" strokeWidth="1.5" />)}
        {/* Serrure */}
        <path d="M134 112 h32 v34 l-16 10 l-16 -10 Z" fill="#2b2829" stroke="#f3eee6" strokeWidth="2" />
        <path d="M143 140 L150 120 L157 140 M146 133 h8" stroke={c} strokeWidth="2.4" fill="none" />
      </motion.g>
      {/* Fente lumineuse : la rareté se devine avant l'ouverture */}
      <motion.g
        initial={{ opacity: 0.5 }}
        animate={{ opacity: shaking ? [0.55, 1, 0.65, 1] : open ? 0 : 0.6 }}
        transition={shaking ? { duration: 0.45, repeat: Infinity } : { duration: 0.3 }}
        style={{ filter: `drop-shadow(0 0 6px ${c}) drop-shadow(0 0 16px ${c})` }}
      >
        <rect x="44" y="129" width="212" height="5" fill={c} />
        {shaking && !reduced && [70, 118, 182, 230].map((x, i) => (
          <path key={x} d={`M${x - 6} 131 L${x + (i - 1.5) * 26} 60 L${x + 6 + (i - 1.5) * 26} 60 L${x + 6} 131 Z`} fill={c} opacity="0.35" />
        ))}
      </motion.g>
    </svg>
  )
}
