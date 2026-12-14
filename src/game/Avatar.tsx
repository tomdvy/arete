/**
 * L'avatar à l'encre : silhouette noire, contours blancs lumineux, ombre
 * rouge décalée (comme une impression mal calée), trame sur le côté ombré.
 * Tout est calculé à partir du Look (données de Tom) et d'une pose.
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Gear, GearBack } from './GearArt'
import type { GearSlot } from './items'
import type { Look } from './look'
import { auraColors } from './palette'
import { buildRig, mixPose, POSES, pt, smooth, poly, type Pose, type PoseName, type Rig } from './rig'

export interface AvatarProps {
  look: Look
  pose?: PoseName
  /** Équipement porté (identifiants d'objets par emplacement). */
  gear?: Partial<Record<GearSlot, string>>
  /** 0 → 1 : sueur (pendant le match). */
  sweat?: number
  /** Surcroît d'aura (survol, effort, record). */
  boost?: number
  /** Ombre (boss) : encre rouge, yeux multiples… */
  shade?: ShadeStyle
  reduced?: boolean
  className?: string
  style?: CSSProperties
  /** Contenu ajouté par-dessus (bulle, onomatopée…). */
  children?: ReactNode
  title?: string
}

export interface ShadeStyle {
  horns?: number
  mask?: boolean
  eyes?: number
  chains?: boolean
  crown?: boolean
  spikes?: boolean
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** Passe d'une pose à l'autre en douceur (instantané en mouvement réduit). */
function usePose(name: PoseName, reduced?: boolean): Pose {
  const [pose, setPose] = useState<Pose>(POSES[name])
  const cur = useRef(pose)
  useEffect(() => {
    const from = cur.current
    const to = POSES[name]
    if (reduced) {
      cur.current = to
      setPose(to)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 340)
      const p = mixPose(from, to, easeOut(t))
      cur.current = p
      setPose(p)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [name, reduced])
  return pose
}

/** Langues de flammes de l'aura, autour des épaules et de la tête. */
function Aura({ rig, look, boost = 0, gid }: { rig: Rig; look: Look; boost?: number; gid: string }) {
  const c = auraColors(look.rank)
  const power = Math.min(1, look.aura * 0.85 + 0.15 + boost * 0.4)
  const n = 7 + Math.round(power * 8)
  const tongues = useMemo(() => {
    const out: { d: string; delay: number; dur: number }[] = []
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1)
      const x = 200 + (t - 0.5) * (rig.at.shoulderW * 2.6)
      const edge = Math.abs(t - 0.5) * 2
      const base = 330 - (1 - edge) * 40
      const h = (150 + (1 - edge) * 210) * (0.55 + power * 0.55) * (0.85 + ((i * 37) % 10) / 40)
      const w = 26 + power * 22
      const lean = (t - 0.5) * 50
      out.push({
        d: smooth([pt(x - w, base), pt(x - w * 0.55 + lean * 0.3, base - h * 0.45), pt(x + lean, base - h), pt(x + w * 0.5 + lean * 0.4, base - h * 0.5), pt(x + w, base)], false) + ' Z',
        delay: -((i * 0.37) % 1.6),
        dur: 1.3 + ((i * 53) % 7) / 10,
      })
    }
    return out
  }, [n, power, rig.at.shoulderW])
  return (
    <g className="av-aura" style={{ opacity: 0.25 + power * 0.7 }}>
      <ellipse cx="200" cy="250" rx={rig.at.shoulderW * 1.7} ry="230" fill={`url(#${gid}-glow)`} />
      {tongues.map((t, i) => (
        <path key={i} d={t.d} fill={`url(#${gid}-flame)`} className="av-flame" style={{ animationDelay: `${t.delay}s`, animationDuration: `${t.dur}s` }} />
      ))}
      {look.rank >= 5 && <ellipse cx="200" cy="300" rx={rig.at.shoulderW * 0.9} ry="150" fill={c.core} opacity="0.08" />}
    </g>
  )
}

/** Silhouette complète, dans l'ordre de superposition (pour l'ombre rouge). */
function silhouette(rig: Rig): string[] {
  const out = [rig.pants, rig.neck, rig.torso, rig.head.face, rig.head.hair]
  for (const a of rig.arms) out.push(a.upper, a.fore, a.fistPath, a.delt)
  return out
}

/** Un morceau d'encre : halo, aplat noir, contour blanc. */
function Ink({ d, w = 2.4, glow = true, fill = 'var(--av-ink)' }: { d: string; w?: number; glow?: boolean; fill?: string }) {
  return (
    <>
      {glow && <path d={d} fill="none" stroke="var(--av-glow)" strokeWidth={w * 3.4} strokeLinejoin="round" />}
      <path d={d} fill={fill} stroke="var(--av-line)" strokeWidth={w} strokeLinejoin="round" />
    </>
  )
}

function Face({ rig, look, shade }: { rig: Rig; look: Look; shade?: ShadeStyle }) {
  const { cx, cy } = rig.head
  const c = auraColors(look.rank)
  const las = look.mood === 'las'
  const fier = look.mood === 'fier'
  const eyes = shade?.eyes ?? 2
  const eye = (side: -1 | 1, dy = 0, scale = 1) => poly([
    pt(cx + side * 24 * scale, cy + 8 + dy), pt(cx + side * 8, cy + 5 + dy), pt(cx + side * 7, cy + 10 + dy), pt(cx + side * 21 * scale, cy + 12 + dy),
  ])
  const brow = (side: -1 | 1) => las
    ? poly([pt(cx + side * 27, cy - 1), pt(cx + side * 7, cy - 5), pt(cx + side * 7, cy - 1), pt(cx + side * 26, cy + 3)])
    : poly([pt(cx + side * 28, cy - 5), pt(cx + side * 6, cy + 2), pt(cx + side * 7, cy + 6), pt(cx + side * 27, cy - 1)])
  const eyeFill = shade ? '#ff2a48' : c.eye
  return (
    <g className="av-face">
      {!shade?.mask && (
        <>
          {[-1, 1].map((s) => <path key={s} d={brow(s as -1 | 1)} fill="var(--av-line)" />)}
          <path d={poly([pt(cx - 1, cy + 12), pt(cx - 4, cy + 27), pt(cx + 3, cy + 28)], false)} fill="none" stroke="var(--av-line)" strokeWidth="1.6" strokeLinejoin="round" />
          <path
            d={fier ? smooth([pt(cx - 10, cy + 39), pt(cx + 2, cy + 40), pt(cx + 11, cy + 35)]) : las ? smooth([pt(cx - 9, cy + 40), pt(cx, cy + 38), pt(cx + 9, cy + 40)]) : poly([pt(cx - 10, cy + 39), pt(cx + 9, cy + 38)], false)}
            fill="none" stroke="var(--av-line)" strokeWidth="2" strokeLinecap="round"
          />
          {/* Traits de joue, typiques de l'encre manga */}
          {[-1, 1].map((s) => (
            <path key={`c${s}`} d={poly([pt(cx + s * 22, cy + 22), pt(cx + s * 17, cy + 31)], false)} stroke="var(--av-line)" strokeWidth="1.2" opacity="0.6" />
          ))}
        </>
      )}
      {shade?.mask && <path d={poly([pt(cx - 32, cy + 16), pt(cx + 32, cy + 16), pt(cx + 15, cy + 50), pt(cx, cy + 58), pt(cx - 15, cy + 50)])} fill="#140708" stroke="#e0233f" strokeWidth="2" />}
      {[-1, 1].map((s) => (
        <g key={`e${s}`}>
          <path d={eye(s as -1 | 1)} fill={eyeFill} className="av-eye" />
          {!shade && <rect className="av-pupil" x={cx + s * 15 - 1.6} y={cy + 6.5} width="3.4" height="5" fill="#070707" />}
        </g>
      ))}
      {eyes > 2 && [-1, 1].map((s) => <path key={`x${s}`} d={eye(s as -1 | 1, -13, 0.8)} fill={eyeFill} className="av-eye" />)}
    </g>
  )
}

function Sweat({ rig, amount }: { rig: Rig; amount: number }) {
  if (amount <= 0) return null
  const { cx, cy } = rig.head
  const drops = [[-28, -2], [30, 6], [-20, 30], [24, 26], [-34, 18]].slice(0, Math.ceil(amount * 5))
  return (
    <g className="av-sweat">
      {drops.map(([x, y], i) => (
        <path key={i} d={`M${cx + x} ${cy + y} q-4 8 0 11 q4 -3 0 -11 Z`} fill="#dff2ff" opacity="0.85" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
    </g>
  )
}

function ShadeExtras({ rig, shade }: { rig: Rig; shade: ShadeStyle }) {
  const { cx, cy } = rig.head
  const horns = shade.horns ?? 0
  return (
    <g>
      {horns > 0 && [-1, 1].map((s) => (
        <path key={s} d={smooth([pt(cx + s * 22, cy - 30), pt(cx + s * (40 + horns * 10), cy - 60 - horns * 12), pt(cx + s * (34 + horns * 22), cy - 100 - horns * 26)], false) + ` L${cx + s * 34} ${cy - 24} Z`} fill="#140708" stroke="#e0233f" strokeWidth="2.2" />
      ))}
      {shade.crown && <path d={poly([pt(cx - 34, cy - 30), pt(cx - 30, cy - 62), pt(cx - 16, cy - 42), pt(cx, cy - 74), pt(cx + 16, cy - 42), pt(cx + 30, cy - 62), pt(cx + 34, cy - 30)])} fill="#140708" stroke="#e6b45a" strokeWidth="2.4" />}
      {shade.spikes && rig.arms.map((a) => (
        <path key={a.side} d={poly([pt(a.shoulder.x - 10 * a.side, a.shoulder.y - 18), pt(a.shoulder.x + 8 * a.side, a.shoulder.y - 56), pt(a.shoulder.x + 14 * a.side, a.shoulder.y - 14), pt(a.shoulder.x + 30 * a.side, a.shoulder.y - 40), pt(a.shoulder.x + 26 * a.side, a.shoulder.y)])} fill="#140708" stroke="#e0233f" strokeWidth="2" />
      ))}
      {shade.chains && <path d={smooth([pt(rig.arms[0].shoulder.x, rig.arms[0].shoulder.y + 4), pt(200, 300), pt(rig.arms[1].shoulder.x, rig.arms[1].shoulder.y + 4)])} fill="none" stroke="#b9b2a8" strokeWidth="5" strokeDasharray="9 4" />}
    </g>
  )
}

export function Avatar({ look, pose = 'stand', gear = {}, sweat = 0, boost = 0, shade, reduced, className = '', style, children, title }: AvatarProps) {
  const uid = useId().replace(/:/g, '')
  const p = usePose(pose, reduced)
  const rig = useMemo(() => buildRig(look, p), [look, p])
  const c = auraColors(look.rank)
  const shadeStyle = shade
    ? ({ '--av-ink': '#0c0506', '--av-line': '#ff3b55', '--av-glow': 'rgba(224,35,63,.28)', '--av-shadow': '#000' } as CSSProperties)
    : ({ '--av-ink': '#0a0909', '--av-line': '#f6f1e8', '--av-glow': 'rgba(255,255,255,.13)', '--av-shadow': '#e0233f' } as CSSProperties)
  const absOpacity = 0.3 + look.strength * 0.5 + Math.max(0, 0.4 - look.mass * 0.2)

  return (
    <svg
      viewBox="0 0 400 500"
      className={`avatar ${shade ? 'is-shade' : ''} ${reduced ? 'is-reduced' : ''} ${className}`}
      style={{ ...shadeStyle, ...style }}
      role="img"
      aria-label={title ?? 'Ton avatar'}
    >
      <defs>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor={c.mid} stopOpacity="0.55" />
          <stop offset="0.6" stopColor={c.outer} stopOpacity="0.18" />
          <stop offset="1" stopColor={c.outer} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-flame`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={c.outer} stopOpacity="0" />
          <stop offset="0.35" stopColor={c.mid} stopOpacity="0.55" />
          <stop offset="0.8" stopColor={c.core} stopOpacity="0.2" />
          <stop offset="1" stopColor={c.core} stopOpacity="0" />
        </linearGradient>
        <pattern id={`${uid}-dots`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="3" cy="3" r="1.25" fill={shade ? '#e0233f' : '#f6f1e8'} />
        </pattern>
        <linearGradient id={`${uid}-side`} x1="0" x2="1">
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id={`${uid}-mask`}>
          <rect x="0" y="0" width="400" height="500" fill={`url(#${uid}-side)`} />
        </mask>
        <linearGradient id={`${uid}-fadeg`} gradientUnits="userSpaceOnUse" x1="0" y1="400" x2="0" y2="496">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${uid}-fade`}>
          <rect x="-200" y="-200" width="800" height="900" fill={`url(#${uid}-fadeg)`} />
        </mask>
        <clipPath id={`${uid}-torso`}>
          <path d={rig.torso} />
        </clipPath>
      </defs>

      {!shade && <Aura rig={rig} look={look} boost={boost} gid={uid} />}
      {shade && <ellipse cx="200" cy="260" rx="190" ry="240" fill={`url(#${uid}-glow)`} />}

      <g mask={`url(#${uid}-fade)`}>
      <g className="av-body">
        <GearBack rig={rig} gear={gear} />

        {/* Ombre rouge décalée */}
        <g transform="translate(8 5)" fill="var(--av-shadow)" opacity="0.62">
          {silhouette(rig).map((d, i) => <path key={i} d={d} />)}
        </g>

        <Ink d={rig.pants} />
        <path d="M188 420 l-6 50 M214 410 l4 60" stroke="var(--av-line)" strokeWidth="1" opacity="0.35" />
        <Ink d={rig.neck} w={2} />
        <Ink d={rig.torso} />
        <path d={rig.belt} fill="#1a1819" stroke="var(--av-line)" strokeWidth="1.6" />
        <rect x="190" y="367" width="20" height="14" fill="none" stroke="var(--av-line)" strokeWidth="1.6" />
        <g clipPath={`url(#${uid}-torso)`}>
          <rect x="200" y="140" width="200" height="360" fill={`url(#${uid}-dots)`} mask={`url(#${uid}-mask)`} opacity="0.32" />
        </g>
        <g fill="none" stroke="var(--av-line)" strokeLinecap="round">
          {rig.lines.map((d, i) => <path key={i} d={d} strokeWidth="1.7" opacity="0.85" />)}
          {rig.abs.map((d, i) => <path key={`a${i}`} d={d} strokeWidth="1.5" opacity={Math.min(0.9, absOpacity)} />)}
        </g>

        <Gear rig={rig} gear={gear} layer="body" />

        {/* Tête */}
        {rig.head.ears.map((d, i) => <Ink key={i} d={d} w={1.8} glow={false} />)}
        <Ink d={rig.head.face} />
        <Face rig={rig} look={look} shade={shade} />
        <Ink d={rig.head.hair} />
        <path d={rig.head.bangs} fill="var(--av-ink)" />
        <path d={rig.head.bangsEdge} fill="none" stroke="var(--av-line)" strokeWidth="2" strokeLinejoin="miter" />
        <Gear rig={rig} gear={gear} layer="head" />
        {shade && <ShadeExtras rig={rig} shade={shade} />}
        <Sweat rig={rig} amount={sweat} />

        {/* Bras (devant le torse) */}
        {rig.arms.map((a) => (
          <g key={a.side}>
            <Ink d={a.fore} />
            <Ink d={a.upper} />
            <Gear rig={rig} gear={gear} layer="arm" arm={a} />
            <Ink d={a.fistPath} w={2.2} />
            <path d={a.delt} fill="var(--av-ink)" />
            <path d={a.deltLine} fill="none" stroke="var(--av-glow)" strokeWidth="8" strokeLinecap="round" />
            <path d={a.deltLine} fill="none" stroke="var(--av-line)" strokeWidth="2.4" strokeLinecap="round" />
            <g fill="none" stroke="var(--av-line)" strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
              {a.lines.map((d, i) => <path key={i} d={d} />)}
            </g>
            <Gear rig={rig} gear={gear} layer="hand" arm={a} />
          </g>
        ))}
        <Gear rig={rig} gear={gear} layer="front" />
      </g>
      </g>
      {children}
    </svg>
  )
}
