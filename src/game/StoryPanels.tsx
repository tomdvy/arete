/**
 * Pages du récit : des cases de manga en biais, ton avatar (avec ton
 * équipement) et son ombre, un décor, un récitatif, parfois une onomatopée.
 */
import { motion } from 'motion/react'
import { Avatar } from './Avatar'
import { Backdrop } from './Backdrop'
import type { Chapter, Panel as PanelT, Prop } from './story'
import { useGame } from './useGame'

function PropArt({ prop }: { prop: Prop }) {
  return (
    <svg className={`st-prop p-${prop}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {prop === 'lit' && (
        <g fill="none" stroke="#f3eee6" strokeWidth="3" strokeLinejoin="round">
          <path d="M10 230 H250 V270 H10 Z" fill="#f3eee6" fillOpacity="0.92" stroke="#070707" />
          <path d="M14 230 V180 M14 205 H60 V230" />
          <path d="M20 270 V292 M240 270 V292" />
          <path d="M60 225 Q120 200 250 222" stroke="#cfc8bd" />
        </g>
      )}
      {prop === 'porte' && (
        <g>
          <path d="M240 300 V140 Q240 60 310 40 Q380 60 380 140 V300 Z" fill="#0b0a0b" stroke="#f3eee6" strokeWidth="3" />
          <path d="M262 300 V146 Q262 84 310 68 Q358 84 358 146 V300 Z" fill="#e0233f" fillOpacity="0.35" />
          <path d="M310 68 V300 M262 180 H358" stroke="#0b0a0b" strokeWidth="5" />
        </g>
      )}
      {prop === 'escalier' && (
        <g fill="#0b0a0b" stroke="#3a3536" strokeWidth="2">
          {Array.from({ length: 7 }, (_, i) => <rect key={i} x={i * 58} y={280 - i * 26} width={400 - i * 58} height="26" />)}
        </g>
      )}
      {prop === 'trone' && (
        <g>
          <path d="M140 300 V120 L160 60 L180 100 L200 40 L220 100 L240 60 L260 120 V300 Z" fill="#140708" stroke="#e6b45a" strokeWidth="3" />
          <path d="M120 300 V210 H280 V300" fill="#1a0b0d" stroke="#e6b45a" strokeWidth="3" />
        </g>
      )}
    </svg>
  )
}

/**
 * Place le récitatif et l'onomatopée loin de la tête du personnage
 * principal : à droite s'il est à gauche, en bas s'il est centré en buste
 * ou en pied dans une case étroite.
 */
function layout(p: PanelT, wide: boolean): { cap: string; sfx: string } {
  const x = p.frame ? (p.x ?? 0.5) : (p.shade?.x ?? 0.5)
  const frame = p.frame ?? p.shade?.frame ?? 'full'
  const centered = x > 0.38 && x < 0.62
  // Face-à-face : les deux têtes occupent le haut, le texte descend.
  if (p.frame && p.shade) return { cap: 'cap-bl', sfx: 'sfx-c' }
  const cap = x <= 0.38 ? 'cap-tr' : centered && !wide && frame !== 'visage' ? 'cap-bl' : 'cap-tl'
  const sfx = x < 0.5 ? 'sfx-r' : centered ? 'sfx-rb' : 'sfx-l'
  return { cap, sfx }
}

export function PanelView({ p, i, reduced, delay = 0, wide = false }: { p: PanelT; i: number; reduced?: boolean; delay?: number; wide?: boolean }) {
  const { look, gear } = useGame()
  const pos = layout(p, wide)
  const shadeLook = { ...look, mass: Math.min(1.2, look.mass + 0.25), strength: 1, neck: 1, aura: 1 }
  return (
    <motion.figure
      className={`st-panel n-${i}`}
      initial={reduced ? false : { opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: reduced ? 0 : delay, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <Backdrop id={p.bg} />
      {p.prop && <PropArt prop={p.prop} />}
      {p.shade && (
        <div className={`st-fig fr-${p.shade.frame ?? 'full'} is-shade`} style={{ left: `${p.shade.x * 100}%` }}>
          <Avatar look={shadeLook} pose={p.shade.pose} shade={{ horns: p.shade.crown ? 2 : 1, crown: p.shade.crown, eyes: 2 }} reduced />
        </div>
      )}
      {p.frame && (
        <div className={`st-fig fr-${p.frame}`} style={{ left: `${(p.x ?? 0.5) * 100}%` }}>
          <Avatar look={look} gear={gear} pose={p.pose ?? 'stand'} reduced={reduced} />
        </div>
      )}
      {p.sfx && <span className={`st-sfx ${pos.sfx}`}>{p.sfx}</span>}
      <figcaption className={`st-cap ${pos.cap}`}>{p.text}</figcaption>
    </motion.figure>
  )
}

/** Une page : titre du chapitre puis ses cases. */
export function ChapterPage({ ch, index, reduced, stagger = 0.5 }: { ch: Chapter; index: number; reduced?: boolean; stagger?: number }) {
  return (
    <article className={`st-page panels-${ch.panels.length}`} aria-label={`Chapitre ${index + 1} : ${ch.title}`}>
      <header className="st-head">
        <span className="eyebrow accent">Chapitre {index + 1}</span>
        <h2 className="st-title">{ch.title}</h2>
      </header>
      <div className="st-grid">
        {ch.panels.map((p, i) => <PanelView key={i} p={p} i={i} reduced={reduced} delay={0.15 + i * stagger} wide={i === 0 && ch.panels.length === 3} />)}
      </div>
    </article>
  )
}
