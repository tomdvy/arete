/**
 * Fonds de l'accueil (à gagner dans les coffres). SVG léger, animé en CSS,
 * figé en mouvement réduit.
 */
import { useId } from 'react'

const W = 1200
const H = 460

function Rain({ dense = 1 }: { dense?: number }) {
  const n = Math.round(70 * dense)
  return (
    <g className="bd-rain" stroke="#f3eee6" strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => {
        const x = (i * 97) % W
        const y = (i * 53) % H
        const l = 18 + ((i * 7) % 26)
        return <line key={i} x1={x} y1={y} x2={x - l * 0.35} y2={y + l} strokeWidth={i % 5 ? 1 : 1.6} opacity={0.08 + ((i * 13) % 10) / 60} style={{ animationDelay: `${-((i * 0.137) % 1.2)}s` }} />
      })}
    </g>
  )
}

function Moon({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r * 1.9} fill="#e0233f" opacity="0.08" />
      <circle cx={cx} cy={cy} r={r * 1.35} fill="#e0233f" opacity="0.12" />
      <circle cx={cx} cy={cy} r={r} fill="#c8162f" />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.2} r={r * 0.18} fill="#9e1028" opacity="0.6" />
      <circle cx={cx + r * 0.25} cy={cy + r * 0.3} r={r * 0.12} fill="#9e1028" opacity="0.5" />
      <path d={`M${cx - r * 1.6} ${cy + r * 0.4} q ${r * 0.8} -${r * 0.3} ${r * 1.6} 0 t ${r * 1.6} 0`} stroke="#070707" strokeWidth={r * 0.18} fill="none" opacity="0.85" />
    </g>
  )
}

function City() {
  const blocks = [[0, 220, 90], [80, 170, 70], [140, 250, 110], [240, 190, 60], [290, 280, 100], [880, 260, 90], [960, 190, 120], [1070, 230, 80], [1140, 170, 70]]
  return (
    <g>
      {blocks.map(([x, h, w], i) => (
        <g key={i}>
          <rect x={x} y={H - h} width={w} height={h} fill="#0b0a0b" stroke="#2a2526" />
          {Array.from({ length: 6 }, (_, k) => (
            <rect key={k} x={x + 12 + (k % 3) * (w / 3.4)} y={H - h + 24 + Math.floor(k / 3) * 40} width="8" height="12" fill={(i + k) % 4 ? '#1a1516' : '#e0233f'} opacity={(i + k) % 4 ? 1 : 0.55} />
          ))}
        </g>
      ))}
      <line x1="820" y1={H} x2="820" y2="150" stroke="#2a2526" strokeWidth="6" />
      <path d="M820 150 h-40" stroke="#2a2526" strokeWidth="5" />
      <circle cx="780" cy="160" r="70" fill="#f3eee6" opacity="0.05" />
      <path d="M770 156 h20 l-4 10 h-12 Z" fill="#f3eee6" opacity="0.7" />
    </g>
  )
}

function Cathedral() {
  const arch = (x: number, w: number, h: number) => `M${x} ${H} V${H - h + w / 2} Q${x} ${H - h} ${x + w / 2} ${H - h - w * 0.3} Q${x + w} ${H - h} ${x + w} ${H - h + w / 2} V${H} Z`
  return (
    <g>
      {[60, 220, 860, 1020].map((x, i) => (
        <g key={x}>
          <path d={arch(x, 120, 380 - (i % 2) * 40)} fill="#0b0a0b" stroke="#2a2526" strokeWidth="3" />
          <path d={arch(x + 22, 76, 300 - (i % 2) * 40)} fill="#e0233f" opacity="0.16" />
          <path d={`M${x + 60} ${H - 320 + (i % 2) * 40} V${H - 20} M${x + 22} ${H - 180} H${x + 98} M${x + 22} ${H - 100} H${x + 98}`} stroke="#0b0a0b" strokeWidth="5" />
          <circle cx={x + 60} cy={H - 250 + (i % 2) * 40} r="22" fill="none" stroke="#e0233f" strokeOpacity="0.4" strokeWidth="3" />
        </g>
      ))}
      <path d={`M0 ${H - 10} H${W}`} stroke="#2a2526" strokeWidth="2" />
    </g>
  )
}

function Embers() {
  return (
    <g className="bd-embers">
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 131) % W} cy={H - ((i * 71) % H)} r={1 + (i % 3)} fill={i % 3 ? '#ff6a3d' : '#ffe2b0'} style={{ animationDelay: `${-((i * 0.41) % 6)}s`, animationDuration: `${5 + (i % 5)}s` }} />
      ))}
    </g>
  )
}

export function Backdrop({ id, className = '', align = 'xMidYMid' }: { id: string; className?: string; align?: 'xMidYMid' | 'xMinYMid' }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg className={`backdrop bd-${id} ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={`${align} slice`} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-v`} cx="35%" cy="60%" r="75%">
          <stop offset="0" stopColor="#3a0a12" stopOpacity={id === 'brasier' ? 0.9 : 0.55} />
          <stop offset="0.6" stopColor="#120708" stopOpacity="0.4" />
          <stop offset="1" stopColor="#070707" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-fire`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff6a3d" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#e0233f" stopOpacity="0.35" />
          <stop offset="1" stopColor="#070707" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${uid}-ht`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
          <circle cx="3.5" cy="3.5" r="1.1" fill="#e0233f" opacity="0.35" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#080707" />
      <rect width={W} height={H} fill={`url(#${uid}-v)`} />
      {id === 'brasier' && <rect width={W} height={H} fill={`url(#${uid}-fire)`} />}
      {id === 'lune' && <Moon cx={930} cy={130} r={86} />}
      {id === 'ruelle' && <City />}
      {id === 'cathedrale' && <Cathedral />}
      {(id === 'pluie' || id === 'ruelle') && <Rain dense={id === 'pluie' ? 1.4 : 0.8} />}
      {id === 'brasier' && <Embers />}
      {/* Trame et lignes de vitesse communes */}
      <rect x={W * 0.55} width={W * 0.45} height={H} fill={`url(#${uid}-ht)`} opacity="0.5" />
      <g stroke="#f3eee6" opacity="0.05">
        {Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * Math.PI * 2
          return <line key={i} x1={W * 0.3 + Math.cos(a) * 180} y1={H * 0.55 + Math.sin(a) * 180} x2={W * 0.3 + Math.cos(a) * 900} y2={H * 0.55 + Math.sin(a) * 900} strokeWidth={i % 3 ? 1 : 3} />
        })}
      </g>
    </svg>
  )
}
