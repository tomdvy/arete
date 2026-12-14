/**
 * Squelette de l'avatar : à partir de l'apparence (Look) et d'une pose, on
 * calcule les contours (chemins SVG) du torse, des bras, de la tête…
 * Repère : viewBox 0 0 400 500, axe du corps en x = 200.
 */
import type { Look } from './look'

export interface P { x: number; y: number }

/**
 * Pose : angle de chaque segment de bras, mesuré depuis la verticale vers le bas,
 * positif vers l'extérieur du corps (90 = horizontal, 180 = vers le haut,
 * au-delà = vers le haut et vers l'intérieur).
 */
export interface Pose {
  /** Bras droit du personnage (à gauche de l'écran) : bras, avant-bras. */
  ru: number
  rf: number
  /** Bras gauche du personnage (à droite de l'écran). */
  lu: number
  lf: number
  /** Épaules affaissées (0 → 1). */
  slump: number
  /** Inclinaison de la tête vers le bas (0 → 1). */
  nod: number
  /** Buste gonflé (0 → 1). */
  chest: number
}

export type PoseName = 'stand' | 'flex' | 'guard' | 'victory' | 'tired' | 'crack' | 'roar' | 'salute'

export const POSES: Record<PoseName, Pose> = {
  stand: { ru: 12, rf: 9, lu: 12, lf: 9, slump: 0, nod: 0, chest: 0.2 },
  flex: { ru: 98, rf: 196, lu: 98, lf: 196, slump: 0, nod: 0, chest: 1 },
  guard: { ru: 24, rf: 205, lu: 24, lf: 205, slump: 0.1, nod: 0.25, chest: 0.5 },
  victory: { ru: 162, rf: 176, lu: 16, lf: 12, slump: 0, nod: 0, chest: 0.9 },
  tired: { ru: 5, rf: 2, lu: 5, lf: 2, slump: 1, nod: 1, chest: 0 },
  crack: { ru: 30, rf: 150, lu: 12, lf: 8, slump: 0, nod: 0.5, chest: 0.4 },
  roar: { ru: 32, rf: 44, lu: 32, lf: 44, slump: 0, nod: -0.4, chest: 1 },
  salute: { ru: 150, rf: 200, lu: 13, lf: 8, slump: 0, nod: 0, chest: 0.5 },
}

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const m = (k: keyof Pose) => a[k] + (b[k] - a[k]) * t
  return { ru: m('ru'), rf: m('rf'), lu: m('lu'), lf: m('lf'), slump: m('slump'), nod: m('nod'), chest: m('chest') }
}

// ---------------------------------------------------------------------------
// Outils géométriques
// ---------------------------------------------------------------------------

const f = (n: number) => Math.round(n * 10) / 10
const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y })
const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y })
const mul = (a: P, k: number): P => ({ x: a.x * k, y: a.y * k })
const lerp = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const len = (a: P) => Math.hypot(a.x, a.y)
const norm = (a: P): P => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l } }
const perp = (a: P): P => ({ x: -a.y, y: a.x })
export const pt = (x: number, y: number): P => ({ x, y })

/** Courbe lisse (Catmull-Rom → Bézier) passant par tous les points. */
export function smooth(points: P[], closed = false, tension = 1): string {
  if (points.length < 2) return ''
  const pts = closed ? [points[points.length - 1], ...points, points[0], points[1]] : [points[0], ...points, points[points.length - 1]]
  let d = `M${f(pts[1].x)} ${f(pts[1].y)}`
  for (let i = 1; i < pts.length - 2; i++) {
    const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2]
    const c1 = add(p1, mul(sub(p2, p0), tension / 6))
    const c2 = sub(p2, mul(sub(p3, p1), tension / 6))
    d += ` C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`
  }
  return closed ? d + ' Z' : d
}

export const poly = (points: P[], closed = true) =>
  points.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join(' ') + (closed ? ' Z' : '')

/** Direction d'un segment de bras (côté écran : -1 à gauche, +1 à droite). */
function dir(angleDeg: number, side: -1 | 1): P {
  const a = (angleDeg * Math.PI) / 180
  return { x: side * Math.sin(a), y: Math.cos(a) }
}

/**
 * Membre fuselé de a à b : largeur w(t) le long de l'axe, renflement plus
 * marqué d'un côté (biceps quand le bras est plié).
 */
function limb(a: P, b: P, width: (t: number) => number, bulge: (t: number) => number, bulgeSide: 1 | -1): string {
  const axis = sub(b, a)
  const n = norm(perp(axis))
  const ts = [0, 0.18, 0.38, 0.58, 0.8, 1]
  const left: P[] = []
  const right: P[] = []
  for (const t of ts) {
    const c = lerp(a, b, t)
    const w = width(t) / 2
    const bl = bulgeSide === 1 ? bulge(t) : 0
    const br = bulgeSide === -1 ? bulge(t) : 0
    left.push(add(c, mul(n, w + bl)))
    right.push(sub(c, mul(n, w + br)))
  }
  // Bout arrondi en b, côté a ouvert (caché sous l'épaule ou le coude).
  const tip = add(b, mul(norm(axis), width(1) * 0.42))
  return smooth([...left, tip, ...right.reverse()], true, 1)
}

// ---------------------------------------------------------------------------
// Le corps
// ---------------------------------------------------------------------------

export interface Arm {
  shoulder: P
  elbow: P
  wrist: P
  fist: P
  /** Direction de l'avant-bras (pour orienter le poing). */
  foreDir: P
  upper: string
  fore: string
  fistPath: string
  delt: string
  /** Bord extérieur du deltoïde (seul trait visible). */
  deltLine: string
  /** Lignes de détail (biceps, avant-bras, jointures). */
  lines: string[]
  side: -1 | 1
  fistR: number
}

export interface Rig {
  look: Look
  pose: Pose
  neck: string
  torso: string
  pants: string
  belt: string
  head: { cx: number; cy: number; face: string; hair: string; bangs: string; bangsEdge: string; ears: string[] }
  arms: [Arm, Arm]
  /** Lignes de muscles du torse et du cou. */
  lines: string[]
  /** Lignes d'abdominaux (plus visibles avec la force). */
  abs: string[]
  /** Points d'ancrage pour l'équipement. */
  at: {
    neckBase: P
    neckW: number
    chest: P
    shoulderY: number
    shoulderW: number
    latW: number
    waistY: number
    waistW: number
    hipW: number
    forehead: P
  }
}

export function buildRig(look: Look, pose: Pose): Rig {
  const m = Math.min(look.mass, 1.2)
  const s = look.strength
  const nk = look.neck
  const sl = pose.slump * 7
  const cx = 200

  const neckW = 33 + nk * 15 + m * 5
  const shoulderW = 74 + m * 15 + s * 9 + pose.chest * 2
  const shoulderY = 186 + sl
  const latW = 56 + m * 15 + s * 6 + pose.chest * 4
  const waistW = 44 + m * 6
  const hipW = 49 + m * 5
  const waistY = 338

  // Torse (contour fermé, symétrique).
  const half = (side: -1 | 1): P[] => [
    pt(cx + side * (neckW / 2), 150 + sl * 0.3),
    pt(cx + side * (neckW / 2 + 12 + nk * 6), 166 - nk * 5 + sl * 0.6),
    pt(cx + side * (shoulderW - 20), shoulderY - 6),
    pt(cx + side * (shoulderW - 6), shoulderY + 6),
    pt(cx + side * (shoulderW - 14), 222 + sl),
    pt(cx + side * latW, 258),
    pt(cx + side * (latW - 7 - m * 2), 296),
    pt(cx + side * waistW, waistY),
    pt(cx + side * hipW, 372),
    pt(cx + side * hipW, 384),
  ]
  const L = half(-1)
  const R = half(1).reverse()
  const torso = smooth([...L, ...R], true, 0.9)

  // Cou : passe sous la tête, élargi par le travail du cou.
  const neck = poly([pt(cx - neckW / 2 + 3, 112), pt(cx - neckW / 2, 168), pt(cx + neckW / 2, 168), pt(cx + neckW / 2 - 3, 112)])

  // Pantalon et ceinture.
  const pants = poly([pt(cx - hipW - 2, 372), pt(cx - hipW - 9, 440), pt(cx - hipW - 12, 520), pt(cx + hipW + 12, 520), pt(cx + hipW + 9, 440), pt(cx + hipW + 2, 372)])
  const belt = poly([pt(cx - hipW - 1, 366), pt(cx + hipW + 1, 366), pt(cx + hipW + 2, 382), pt(cx - hipW - 2, 382)])

  // Muscles du torse.
  const pec = 0.6 + m * 0.4 + s * 0.3 + pose.chest * 0.15
  const pecW = (latW - 10) * (0.92 + 0.08 * pose.chest)
  const pecY = 248 + m * 6 + s * 3
  const lines: string[] = []
  for (const side of [-1, 1] as const) {
    // Clavicule
    lines.push(smooth([pt(cx + side * 8, 176 + sl * 0.5), pt(cx + side * (shoulderW * 0.45), 172 + sl * 0.7), pt(cx + side * (shoulderW - 22), 178 + sl)]))
    // Pectoral (bord inférieur, bombé)
    lines.push(smooth([pt(cx + side * 3, 200), pt(cx + side * 4, pecY - 8), pt(cx + side * (pecW * 0.5), pecY + 4 * pec), pt(cx + side * (pecW - 4), pecY - 10), pt(cx + side * (shoulderW - 18), 214 + sl)]))
    // Oblique / dentelé
    lines.push(smooth([pt(cx + side * (latW - 12), 272), pt(cx + side * (waistW + 2), 318), pt(cx + side * (waistW - 6), 352)]))
    if (s > 0.35) {
      for (let i = 0; i < 3; i++) {
        const y = 266 + i * 11
        lines.push(poly([pt(cx + side * (latW - 16 - i * 2), y), pt(cx + side * (latW - 26 - i * 2), y + 5)], false))
      }
    }
    // Sterno-cléido-mastoïdien (cou)
    lines.push(poly([pt(cx + side * (neckW / 2 - 6), 124), pt(cx + side * 5, 168)], false))
    // Trapèze : ligne du cou à l'épaule quand le cou est travaillé
    if (nk > 0.25) lines.push(smooth([pt(cx + side * (neckW / 2 - 2), 140), pt(cx + side * (neckW / 2 + 10), 158), pt(cx + side * (neckW / 2 + 26), 168)]))
  }
  // Sternum
  lines.push(poly([pt(cx, 196), pt(cx, pecY - 4)], false))

  // Abdominaux : ligne blanche + 3 rangées.
  const abs: string[] = [poly([pt(cx, pecY + 10), pt(cx, waistY + 14)], false)]
  for (let i = 0; i < 3; i++) {
    const y = pecY + 26 + i * 22
    const w = 20 - i * 1.5 + m * 2
    for (const side of [-1, 1] as const) abs.push(smooth([pt(cx + side * 3, y), pt(cx + side * (w * 0.6), y + 2), pt(cx + side * w, y - 3)]))
  }
  abs.push(smooth([pt(cx - 22, waistY + 4), pt(cx, waistY + 20), pt(cx + 22, waistY + 4)]))

  // Bras.
  const arm = (side: -1 | 1, uAng: number, fAng: number): Arm => {
    const shoulder = pt(cx + side * (shoulderW - 12), shoulderY + 10)
    const upperLen = 92 + m * 3
    const foreLen = 84 + m * 2
    const elbow = add(shoulder, mul(dir(uAng, side), upperLen))
    const foreDir = dir(fAng, side)
    const wrist = add(elbow, mul(foreDir, foreLen))
    const fistR = 12.5 + m * 1.6 + s * 0.8
    const fist = add(wrist, mul(foreDir, fistR * 0.9))
    // Côté du renflement : vers où l'avant-bras se replie.
    const ud = dir(uAng, side)
    const cross = ud.x * foreDir.y - ud.y * foreDir.x
    const bend = Math.min(1, Math.abs(fAng - uAng) / 110)
    const bulgeSide: 1 | -1 = cross >= 0 ? 1 : -1
    const wU0 = 34 + m * 9 + s * 6
    const wU1 = 22 + m * 4
    const biceps = 6 + m * 5 + s * 7
    const upper = limb(shoulder, elbow,
      (t) => wU0 + (wU1 - wU0) * t + Math.sin(Math.PI * Math.min(1, t * 1.1)) * (4 + m * 3),
      (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 1.6) * biceps * (0.35 + bend * 0.9),
      bulgeSide)
    const wF0 = 25 + m * 5
    const wF1 = 17 + m * 2
    const fore = limb(elbow, wrist,
      (t) => wF0 + (wF1 - wF0) * t + Math.sin(Math.PI * Math.min(1, t * 1.6)) * (6 + m * 3 + s * 3),
      () => 0, 1)
    // Deltoïde : ovale sur l'épaule, orienté le long du bras.
    const dR = 20 + s * 8 + m * 5
    const outward = norm(add(pt(side, -0.25), mul(ud, 0.5)))
    const dc = add(add(shoulder, mul(ud, dR * 0.42)), mul(outward, 5))
    const axisU = ud
    const axisV = perp(ud)
    const ellipse: P[] = []
    const N = 16
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2
      ellipse.push(add(dc, add(mul(axisU, Math.cos(th) * dR), mul(axisV, Math.sin(th) * dR * 0.74))))
    }
    const delt = smooth(ellipse, true, 1)
    // Contour visible : seulement le bord extérieur (le reste se fond dans le torse).
    const outerDir = norm(add(pt(side * 1, -0.6), mul(ud, 0.2)))
    const keep = ellipse.map((q) => (sub(q, dc).x * outerDir.x + sub(q, dc).y * outerDir.y) > -dR * 0.15)
    let start = keep.findIndex((k, i) => k && !keep[(i + N - 1) % N])
    if (start < 0) start = 0
    const arc: P[] = []
    for (let i = 0; i < N; i++) {
      const j = (start + i) % N
      if (!keep[j]) break
      arc.push(ellipse[j])
    }
    const deltLine = smooth(arc)
    // Poing : bloc arrondi orienté selon l'avant-bras.
    const fp = perp(foreDir)
    const corners = [
      add(add(fist, mul(foreDir, -fistR * 0.95)), mul(fp, fistR * 0.95)),
      add(add(fist, mul(foreDir, fistR * 0.35)), mul(fp, fistR * 1.08)),
      add(add(fist, mul(foreDir, fistR * 1.02)), mul(fp, fistR * 0.6)),
      add(add(fist, mul(foreDir, fistR * 1.05)), mul(fp, -fistR * 0.55)),
      add(add(fist, mul(foreDir, fistR * 0.3)), mul(fp, -fistR * 1.05)),
      add(add(fist, mul(foreDir, -fistR * 0.95)), mul(fp, -fistR * 0.92)),
    ]
    const fistPath = smooth(corners, true, 0.8)
    const lines: string[] = []
    // Jointures et pouce
    for (let i = -1; i <= 1; i++) {
      const k = add(add(fist, mul(foreDir, fistR * 0.45)), mul(fp, i * fistR * 0.42))
      lines.push(poly([k, add(k, mul(foreDir, fistR * 0.4))], false))
    }
    const th = -side
    lines.push(smooth([add(add(fist, mul(foreDir, -fistR * 0.5)), mul(fp, th * fistR * 0.9)), add(add(fist, mul(foreDir, fistR * 0.1)), mul(fp, th * fistR * 0.2)), add(add(fist, mul(foreDir, fistR * 0.3)), mul(fp, -th * fistR * 0.3))]))
    // Séparation biceps / triceps
    const mid = lerp(shoulder, elbow, 0.55)
    lines.push(poly([add(mid, mul(norm(perp(ud)), bulgeSide * 2)), lerp(shoulder, elbow, 0.85)], false))
    // Muscle de l'avant-bras
    lines.push(smooth([lerp(elbow, wrist, 0.08), add(lerp(elbow, wrist, 0.3), mul(fp, 4)), lerp(elbow, wrist, 0.62)]))
    return { shoulder, elbow, wrist, fist, foreDir, upper, fore, fistPath, delt, deltLine, lines, side, fistR }
  }

  // Tête.
  const hy = 100 + sl * 0.8 + pose.nod * 5
  const face = poly([
    pt(cx, hy + 57), pt(cx - 15, hy + 48), pt(cx - 30, hy + 26), pt(cx - 33, hy + 4),
    pt(cx - 31, hy - 18), pt(cx - 22, hy - 36), pt(cx, hy - 42), pt(cx + 22, hy - 36),
    pt(cx + 31, hy - 18), pt(cx + 33, hy + 4), pt(cx + 30, hy + 26), pt(cx + 15, hy + 48),
  ])
  const ears = [-1, 1].map((side) => smooth([pt(cx + side * 32, hy + 2), pt(cx + side * 39, hy + 6), pt(cx + side * 37, hy + 18), pt(cx + side * 31, hy + 22)]))
  // Cheveux en pointes, balayés vers l'arrière.
  const spikes: [number, number][] = [[-100, 14], [-84, 22], [-66, 30], [-46, 36], [-24, 40], [-2, 38], [20, 42], [42, 34], [62, 30], [82, 24], [100, 18]]
  const hc = pt(cx, hy - 2)
  const R0 = 38
  const hairPts: P[] = [pt(cx - 36, hy + 14)]
  spikes.forEach(([a, l], i) => {
    const r = (d: number) => ((d - 90) * Math.PI) / 180
    const prev = i ? spikes[i - 1][0] : a - 14
    const va = (a + prev) / 2
    hairPts.push(add(hc, pt(Math.cos(r(va)) * R0, Math.sin(r(va)) * R0)))
    const ta = a + 16
    hairPts.push(add(hc, pt(Math.cos(r(ta)) * (R0 + l), Math.sin(r(ta)) * (R0 + l))))
  })
  hairPts.push(pt(cx + 36, hy + 14), pt(cx + 33, hy - 6), pt(cx + 12, hy - 22), pt(cx - 12, hy - 22), pt(cx - 33, hy - 6))
  const hair = poly(hairPts)
  const fringe: [number, number][] = [[-35, -20], [-31, 6], [-23, -8], [-16, 3], [-9, -11], [-1, -1], [7, -13], [14, 0], [22, -11], [29, 4], [35, -20]]
  const bangsEdge = poly(fringe.map(([x, y]) => pt(cx + x, hy + y)), false)
  const bangs = bangsEdge + ` L${cx + 30} ${hy - 30} L${cx} ${hy - 34} L${cx - 30} ${hy - 30} Z`

  return {
    look,
    pose,
    neck,
    torso,
    pants,
    belt,
    head: { cx, cy: hy, face, hair, bangs, bangsEdge, ears },
    arms: [arm(-1, pose.ru, pose.rf), arm(1, pose.lu, pose.lf)],
    lines,
    abs,
    at: { neckBase: pt(cx, 160 + sl * 0.3), neckW, chest: pt(cx, 230), shoulderY, shoulderW, latW, waistY, waistW, hipW, forehead: pt(cx, hy - 12) },
  }
}
