/**
 * Dessin de l'équipement sur l'avatar. Chaque objet est placé à partir des
 * points d'ancrage du squelette : il suit donc la carrure et la pose.
 */
import type { GearSlot } from './items'
import { poly, pt, smooth, type Arm, type P, type Rig } from './rig'

type Layer = 'body' | 'head' | 'arm' | 'hand' | 'front'
type Gear = Partial<Record<GearSlot, string>>

const RED = '#e0233f'
const BONE = '#f3eee6'
const IRON = '#8f8a86'
const INK = '#0d0c0d'

const along = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const off = (p: P, d: P, k: number): P => ({ x: p.x + d.x * k, y: p.y + d.y * k })
const nrm = (a: P, b: P): P => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return { x: -dy / l, y: dx / l } }

/** Demi-largeur du torse à une hauteur donnée (approximation du contour). */
function torsoHalf(rig: Rig, y: number): number {
  const { shoulderY, shoulderW, latW, waistY, waistW, hipW } = rig.at
  const stops: [number, number][] = [[shoulderY, shoulderW - 12], [222, shoulderW - 14], [258, latW], [296, latW - 7], [waistY, waistW], [372, hipW]]
  if (y <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    if (y <= stops[i][0]) {
      const [y0, w0] = stops[i - 1]
      const [y1, w1] = stops[i]
      return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0)
    }
  }
  return hipW
}

function Headband({ rig, color }: { rig: Rig; color: string }) {
  const { cx, cy } = rig.head
  const y = cy - 15
  const dark = color === INK
  return (
    <g className="gear-band">
      <path d={poly([pt(cx - 35, y + 1), pt(cx + 35, y - 2), pt(cx + 36, y + 8), pt(cx - 34, y + 10)])} fill={color} stroke={dark ? BONE : '#070707'} strokeWidth="1.6" />
      <g className="gear-sway" style={{ transformOrigin: `${cx + 34}px ${y + 4}px` }}>
        <path d={smooth([pt(cx + 34, y + 1), pt(cx + 52, y + 2), pt(cx + 66, y - 5), pt(cx + 86, y + 3), pt(cx + 82, y + 11), pt(cx + 64, y + 5), pt(cx + 50, y + 11), pt(cx + 35, y + 9)], true, 0.5)} fill={color} stroke={dark ? BONE : '#070707'} strokeWidth="1.4" />
        <path d={smooth([pt(cx + 35, y + 6), pt(cx + 48, y + 18), pt(cx + 58, y + 34), pt(cx + 74, y + 44), pt(cx + 66, y + 49), pt(cx + 52, y + 38), pt(cx + 44, y + 22), pt(cx + 33, y + 11)], true, 0.5)} fill={color} stroke={dark ? BONE : '#070707'} strokeWidth="1.4" />
      </g>
    </g>
  )
}

function Chain({ d, w = 4.5, color = IRON }: { d: string; w?: number; color?: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke="#070707" strokeWidth={w + 3} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeDasharray="7 3" strokeLinecap="round" />
    </g>
  )
}

function bodyLayer(rig: Rig, gear: Gear) {
  const out: React.ReactNode[] = []
  const { neckBase, neckW, shoulderW, latW, waistY } = rig.at
  const [ra, la] = rig.arms
  const cx = 200

  if (gear.cou === 'chaine-cou') {
    out.push(<Chain key="cc" d={smooth([pt(cx - neckW / 2 + 2, 160), pt(cx - 14, 196), pt(cx, 206), pt(cx + 14, 196), pt(cx + neckW / 2 - 2, 160)])} w={3} />)
    out.push(<path key="cp" d={poly([pt(cx - 8, 206), pt(cx + 8, 206), pt(cx, 224)])} fill={RED} stroke="#070707" strokeWidth="1.5" />)
  }
  if (gear.cou === 'collier') {
    const y = 162
    const spikes: P[] = []
    for (let i = 0; i <= 8; i++) {
      const x = cx - neckW / 2 - 4 + ((neckW + 8) * i) / 8
      spikes.push(pt(x, y + 4), pt(x + (neckW + 8) / 16, i % 2 ? y - 10 : y + 16))
    }
    out.push(<path key="col-s" d={poly(spikes.slice(0, -1), false)} fill="none" stroke={RED} strokeWidth="2" />)
    out.push(<path key="col" d={poly([pt(cx - neckW / 2 - 4, y), pt(cx + neckW / 2 + 4, y), pt(cx + neckW / 2 + 4, y + 8), pt(cx - neckW / 2 - 4, y + 8)])} fill={INK} stroke={BONE} strokeWidth="1.6" />)
  }
  if (gear.torse === 'bandages') {
    for (let i = 0; i < 4; i++) {
      const y = 286 + i * 15
      const w0 = torsoHalf(rig, y)
      const w1 = torsoHalf(rig, y + 10)
      out.push(<path key={`bd${i}`} d={poly([pt(cx - w0, y + 6), pt(cx + w0, y - 2), pt(cx + w1, y + 9), pt(cx - w1, y + 16)])} fill={BONE} opacity="0.92" stroke="#070707" strokeWidth="1.2" />)
      out.push(<path key={`bl${i}`} d={poly([pt(cx - w0 + 10, y + 10), pt(cx + w0 - 14, y + 4)], false)} stroke="#8a847b" strokeWidth="0.8" />)
    }
  }
  if (gear.torse === 'harnais') {
    const ring = pt(cx, 246)
    for (const a of rig.arms) {
      const top = pt(a.shoulder.x - a.side * 18, rig.at.shoulderY - 2)
      out.push(<path key={`h${a.side}`} d={poly([top, pt(top.x + a.side * 10, top.y), pt(ring.x + a.side * 6, ring.y), pt(ring.x - a.side * 4, ring.y)])} fill="#2a1a17" stroke={BONE} strokeWidth="1.4" />)
    }
    out.push(<path key="hd" d={poly([pt(cx - 5, ring.y), pt(cx + 5, ring.y), pt(cx + 5, waistY + 30), pt(cx - 5, waistY + 30)])} fill="#2a1a17" stroke={BONE} strokeWidth="1.4" />)
    out.push(<circle key="hr" cx={ring.x} cy={ring.y} r="10" fill="none" stroke={IRON} strokeWidth="4" />)
  }
  if (gear.torse === 'chaines-x') {
    out.push(<Chain key="x1" d={smooth([pt(ra.shoulder.x + 8, rig.at.shoulderY + 4), pt(cx - 10, 262), pt(cx + latW - 8, 330)])} />)
    out.push(<Chain key="x2" d={smooth([pt(la.shoulder.x - 8, rig.at.shoulderY + 4), pt(cx + 10, 262), pt(cx - latW + 8, 330)])} />)
  }
  if (gear.peau === 'balafre') {
    const d = poly([pt(cx - latW + 18, 222), pt(cx + 24, 300)], false)
    out.push(<path key="bf" d={d} stroke={RED} strokeWidth="3" opacity="0.85" />)
    for (let i = 1; i < 6; i++) {
      const p = along(pt(cx - latW + 18, 222), pt(cx + 24, 300), i / 6)
      out.push(<path key={`bs${i}`} d={poly([pt(p.x - 5, p.y + 4), pt(p.x + 5, p.y - 4)], false)} stroke={BONE} strokeWidth="1.2" />)
    }
  }
  if (gear.peau === 'sceau') {
    out.push(
      <g key="sc" className="gear-sigil">
        <circle cx={cx} cy={222} r="17" fill="none" stroke={RED} strokeWidth="2.5" />
        <circle cx={cx} cy={222} r="22" fill="none" stroke={RED} strokeWidth="1" strokeDasharray="3 4" />
        <path d={poly([pt(cx - 9, 232), pt(cx, 208), pt(cx + 9, 232)], false)} fill="none" stroke="#fff6f2" strokeWidth="2.4" />
        <path d={poly([pt(cx - 5, 225), pt(cx + 5, 225)], false)} stroke="#fff6f2" strokeWidth="2" />
      </g>,
    )
  }
  void shoulderW
  void neckBase
  return out
}

function headLayer(rig: Rig, gear: Gear) {
  const out: React.ReactNode[] = []
  const { cx, cy } = rig.head
  if (gear.tete === 'bandeau-rouge') out.push(<Headband key="b" rig={rig} color={RED} />)
  if (gear.tete === 'bandeau-noir') out.push(<Headband key="b" rig={rig} color={INK} />)
  if (gear.tete === 'bandeau-blanc') out.push(<Headband key="b" rig={rig} color={BONE} />)
  if (gear.tete === 'masque') {
    out.push(<path key="m" d={poly([pt(cx - 33, cy + 15), pt(cx + 33, cy + 15), pt(cx + 30, cy + 28), pt(cx + 15, cy + 49), pt(cx, cy + 57), pt(cx - 15, cy + 49), pt(cx - 30, cy + 28)])} fill="#2b2829" stroke={BONE} strokeWidth="1.8" />)
    for (let i = -2; i <= 2; i++) out.push(<path key={`mg${i}`} d={poly([pt(cx + i * 8, cy + 30), pt(cx + i * 7, cy + 46)], false)} stroke="#070707" strokeWidth="2.2" />)
    out.push(<circle key="mr1" cx={cx - 26} cy={cy + 19} r="1.8" fill={BONE} />, <circle key="mr2" cx={cx + 26} cy={cy + 19} r="1.8" fill={BONE} />)
  }
  if (gear.tete === 'couronne') {
    const pts: P[] = []
    for (let i = 0; i <= 12; i++) {
      const x = cx - 38 + (76 * i) / 12
      const y = cy - 24 - Math.sin((Math.PI * i) / 12) * 10
      pts.push(pt(x, i % 2 ? y - 16 : y))
    }
    out.push(<path key="cr" className="gear-crown" d={poly(pts, false)} fill="none" stroke={RED} strokeWidth="3" strokeLinejoin="miter" />)
    out.push(<path key="cr2" d={smooth([pt(cx - 38, cy - 22), pt(cx, cy - 32), pt(cx + 38, cy - 22)])} fill="none" stroke="#070707" strokeWidth="5" />)
    out.push(<path key="cr3" d={smooth([pt(cx - 38, cy - 22), pt(cx, cy - 32), pt(cx + 38, cy - 22)])} fill="none" stroke={RED} strokeWidth="2" strokeDasharray="4 3" />)
  }
  if (gear.peau === 'cicatrice-joue') {
    out.push(<path key="sj" d={poly([pt(cx - 25, cy + 4), pt(cx - 13, cy + 26)], false)} stroke={RED} strokeWidth="2.2" />)
    out.push(<path key="sj2" d={poly([pt(cx - 23, cy + 15), pt(cx - 14, cy + 12)], false)} stroke={BONE} strokeWidth="1.2" />)
  }
  if (gear.cou === 'echarpe') {
    const y = 158
    out.push(
      <g key="e">
        <path d={smooth([pt(cx - rig.at.neckW / 2 - 8, y - 2), pt(cx, y + 12), pt(cx + rig.at.neckW / 2 + 8, y - 2)]) + ` L${cx + rig.at.neckW / 2 + 6} ${y + 12} ` + `L${cx - rig.at.neckW / 2 - 6} ${y + 12} Z`} fill={RED} stroke="#070707" strokeWidth="1.6" />
        <g className="gear-sway" style={{ transformOrigin: `${cx + 20}px ${y + 8}px` }}>
          <path d={poly([pt(cx + 14, y + 6), pt(cx + 32, y + 10), pt(cx + 58, y + 66), pt(cx + 48, y + 60), pt(cx + 44, y + 76), pt(cx + 34, y + 58), pt(cx + 22, y + 62)])} fill={RED} stroke="#070707" strokeWidth="1.6" />
        </g>
      </g>,
    )
  }
  return out
}

function armLayer(rig: Rig, gear: Gear, a: Arm) {
  const out: React.ReactNode[] = []
  if (gear.mains === 'brassards') {
    const p0 = along(a.elbow, a.wrist, 0.42)
    const p1 = along(a.elbow, a.wrist, 0.98)
    const n = nrm(a.elbow, a.wrist)
    const w0 = 16 + rig.look.mass * 3
    const w1 = 12 + rig.look.mass * 2
    out.push(<path key="br" d={poly([off(p0, n, w0), off(p1, n, w1), off(p1, n, -w1), off(p0, n, -w0)])} fill="#2b2829" stroke={BONE} strokeWidth="1.6" />)
    for (const t of [0.55, 0.8]) {
      const p = along(a.elbow, a.wrist, t)
      out.push(<circle key={`r${t}`} cx={p.x} cy={p.y} r="2" fill={BONE} />)
    }
  }
  if (gear.peau === 'ronces' && a.side === -1) {
    const pts: P[] = []
    const n = nrm(a.shoulder, a.elbow)
    for (let i = 0; i <= 10; i++) {
      const t = 0.12 + (i / 10) * 0.8
      pts.push(off(along(a.shoulder, a.elbow, t), n, Math.sin(i * 1.3) * 11))
    }
    out.push(<path key="ro" d={smooth(pts)} fill="none" stroke={RED} strokeWidth="2" />)
    pts.filter((_, i) => i % 2).forEach((p, i) => out.push(<path key={`rt${i}`} d={poly([p, off(p, n, i % 2 ? 6 : -6), off(p, { x: n.y, y: -n.x }, 4)])} fill={RED} />))
  }
  if (gear.peau === 'flammes' && a.side === 1) {
    const n = nrm(a.elbow, a.wrist)
    for (let k = -1; k <= 1; k++) {
      const base = off(along(a.elbow, a.wrist, 0.92), n, k * 6)
      const tip = off(along(a.elbow, a.wrist, 0.2 + Math.abs(k) * 0.12), n, k * 9)
      out.push(<path key={`fl${k}`} d={smooth([base, off(along(base, tip, 0.5), n, k * 5 + 4), tip])} fill="none" stroke={RED} strokeWidth="2.2" strokeLinecap="round" />)
    }
  }
  return out
}

function handLayer(gear: Gear, a: Arm) {
  const out: React.ReactNode[] = []
  const wrap = gear.mains === 'bandes' ? BONE : gear.mains === 'bandes-rouges' ? RED : null
  const n = { x: -a.foreDir.y, y: a.foreDir.x }
  if (wrap) {
    for (const k of [-0.55, -0.1, 0.35]) {
      const c = off(a.fist, a.foreDir, a.fistR * k)
      out.push(<path key={`w${k}`} d={poly([off(c, n, a.fistR * 1.02), off(c, n, -a.fistR * 1.02)], false)} stroke={wrap} strokeWidth="4" />)
    }
    const wr = off(a.wrist, a.foreDir, -4)
    out.push(<path key="ww" d={poly([off(wr, n, 9 + a.fistR * 0.3), off(wr, n, -9 - a.fistR * 0.3)], false)} stroke={wrap} strokeWidth="7" />)
  }
  if (gear.mains === 'gantelets') {
    const c = a.fist
    out.push(<circle key="g" cx={c.x} cy={c.y} r={a.fistR * 1.08} fill="#2b2829" stroke={BONE} strokeWidth="1.8" />)
    for (let i = -1; i <= 1; i++) {
      const k = off(off(c, a.foreDir, a.fistR * 0.8), n, i * a.fistR * 0.55)
      out.push(<path key={`s${i}`} d={poly([off(k, n, 3), off(k, a.foreDir, 9), off(k, n, -3)])} fill={BONE} />)
    }
  }
  return out
}

/** Équipement de devant, par couche (appelé plusieurs fois par Avatar). */
export function Gear({ rig, gear, layer, arm }: { rig: Rig; gear: Gear; layer: Layer; arm?: Arm }) {
  let nodes: React.ReactNode[] = []
  if (layer === 'body') nodes = bodyLayer(rig, gear)
  else if (layer === 'head') nodes = headLayer(rig, gear)
  else if (layer === 'arm' && arm) nodes = armLayer(rig, gear, arm)
  else if (layer === 'hand' && arm) nodes = handLayer(gear, arm)
  return nodes.length ? <g className={`gear gear-${layer}`}>{nodes}</g> : null
}

/** Équipement de dos (cape, manteau, ailes), dessiné derrière le corps. */
export function GearBack({ rig, gear }: { rig: Rig; gear: Gear }) {
  const d = gear.dos
  if (!d) return null
  const { shoulderY, shoulderW } = rig.at
  const cx = 200
  if (d === 'ailes') {
    const wing = (s: -1 | 1) => {
      const pts: P[] = [pt(cx + s * 30, shoulderY + 10)]
      pts.push(pt(cx + s * 120, shoulderY - 110), pt(cx + s * 196, shoulderY - 150), pt(cx + s * 186, shoulderY - 70))
      for (let i = 0; i < 5; i++) {
        const x = cx + s * (182 - i * 30)
        const y = shoulderY - 40 + i * 50
        pts.push(pt(x, y + 46), pt(x - s * 12, y + 10))
      }
      pts.push(pt(cx + s * 40, shoulderY + 140))
      return poly(pts)
    }
    return (
      <g className="gear-wings">
        {([-1, 1] as const).map((s) => (
          <g key={s}>
            <path d={wing(s)} fill="#070707" stroke={RED} strokeWidth="2.4" strokeLinejoin="round" />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={smooth([pt(cx + s * 40, shoulderY + 20 + i * 10), pt(cx + s * (100 + i * 18), shoulderY - 60 + i * 30), pt(cx + s * (170 - i * 20), shoulderY - 40 + i * 52)])} fill="none" stroke={RED} strokeWidth="1.2" opacity="0.6" />
            ))}
          </g>
        ))}
      </g>
    )
  }
  const long = d === 'manteau'
  const w = shoulderW + (long ? 26 : 14)
  const bottom = long ? 498 : 470
  const tear: P[] = []
  const n = 9
  for (let i = 0; i <= n; i++) {
    const x = cx + w + 18 - ((2 * w + 36) * i) / n
    tear.push(pt(x, bottom - (i % 2 ? 26 + ((i * 17) % 20) : 0)))
  }
  const path = poly([pt(cx - shoulderW + 4, shoulderY - 8), pt(cx + shoulderW - 4, shoulderY - 8), pt(cx + w + 18, bottom), ...tear.slice(1, -1), pt(cx - w - 18, bottom)])
  return (
    <g className="gear-cape gear-sway-soft" style={{ transformOrigin: `200px ${shoulderY}px` }}>
      <path d={path} fill={long ? '#120d0e' : '#170a0d'} stroke={long ? BONE : RED} strokeWidth="2" strokeLinejoin="round" />
      {long && <path d={poly([pt(cx - 40, shoulderY - 6), pt(cx - 46, 112), pt(cx - 20, 150), pt(cx + 20, 150), pt(cx + 46, 112), pt(cx + 40, shoulderY - 6)])} fill="#120d0e" stroke={BONE} strokeWidth="2" />}
    </g>
  )
}
