/**
 * Médaille en SVG : disque métallique (bronze, argent, or, olympien)
 * avec un motif grec gravé au centre.
 */
import type { BadgeShape, BadgeTier } from '../core/badges'

const METAL: Record<BadgeTier, [string, string, string, string]> = {
  // clair, moyen, sombre, gravure
  bronze: ['#f0b98a', '#b8743f', '#6b3d1a', '#4a2a10'],
  argent: ['#ffffff', '#c9ccd2', '#7d828c', '#4b4f57'],
  or: ['#fff0bf', '#e3b85c', '#94692a', '#5e3f12'],
  olympien: ['#e9f6ff', '#86c3ec', '#2f6f9f', '#123a59'],
}

/** Motifs gravés, dessinés dans un carré de 40 × 40 centré en 0. */
const SHAPES: Record<BadgeShape, string> = {
  laurel: 'M0 16c-9-3-13-11-12-20M0 16c9-3 13-11 12-20M-10 6c-4 0-6-2-7-5 3 0 6 1 7 5ZM-12-3c-3-1-5-4-4-7 3 1 4 4 4 7ZM-10-11c-2-2-2-5 0-8 2 2 2 5 0 8ZM10 6c4 0 6-2 7-5-3 0-6 1-7 5ZM12-3c3-1 5-4 4-7-3 1-4 4-4 7ZM10-11c2-2 2-5 0-8-2 2-2 5 0 8Z',
  wreath: 'M0-15a15 15 0 1 0 .1 0M-6-13l-3-4M6-13l3-4M-13-6l-5-1M13-6l5-1M-13 6l-5 2M13 6l5 2M-6 13l-3 4M6 13l3 4M0 4l-3-6h6Z',
  amphora: 'M-5-16h10M-4-16v5c-7 3-9 9-7 16 2 7 6 11 11 11s9-4 11-11c2-7 0-13-7-16v-5M-4-11c-6-1-9 2-8 6M4-11c6-1 9 2 8 6M-9 2h18',
  discus: 'M0-15a15 15 0 1 0 .1 0M0-7a7 7 0 1 0 .1 0M-15 0h-3M15 0h3',
  torch: 'M-4 16h8l2-18h-12ZM-7-2h14M0-6c-5-3-4-8 0-12 1 3 4 4 4 8 0 3-2 4-4 4Z',
  helmet: 'M-13 10V-2c0-8 6-14 13-14s13 6 13 14v12h-6V2h-14v8ZM-7 2v-6h14v6M0-16v-4M-4-20h8',
  owl: 'M-11 12V-6c0-6 5-10 11-10s11 4 11 10v18ZM-5-4a3 3 0 1 0 .1 0M5-4a3 3 0 1 0 .1 0M0 1l-2 3h4ZM-11-14l4 5M11-14l-4 5',
  column: 'M-12-14h24M-10-11h20M-7-11v21M-2.5-11v21M2.5-11v21M7-11v21M-10 10h20M-12 14h24',
}

export function Medal({ tier, shape, locked, size = 76, progress = 0 }: { tier: BadgeTier; shape: BadgeShape; locked?: boolean; size?: number; progress?: number }) {
  const [light, mid, dark, engrave] = locked ? ['#4a4640', '#34312c', '#211f1c', '#191714'] : METAL[tier]
  const id = `m-${tier}-${shape}-${locked ? 'l' : 'u'}`
  const R = 46
  const C = 2 * Math.PI * R
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-face`} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={dark} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
      </defs>
      {/* Anneau de progression pour les médailles verrouillées */}
      {locked && progress > 0 && (
        <circle r={R} fill="none" stroke="var(--gold)" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90)" />
      )}
      <circle r="40" fill={`url(#${id}-rim)`} />
      <circle r="35" fill={`url(#${id}-face)`} />
      {/* Perles du rebord */}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2
        return <circle key={i} cx={Math.cos(a) * 37.5} cy={Math.sin(a) * 37.5} r="0.9" fill={engrave} opacity="0.5" />
      })}
      <path d={SHAPES[shape]} fill="none" stroke={engrave} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity={locked ? 0.7 : 0.85} />
      {/* Reflet */}
      {!locked && <ellipse cx="-12" cy="-18" rx="14" ry="6" fill="#fff" opacity="0.18" transform="rotate(-30 -12 -18)" />}
    </svg>
  )
}
