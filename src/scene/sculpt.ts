/**
 * Sculpture procédurale des statues.
 *
 * Le corps est décrit comme un champ de distance signée (SDF) : des volumes
 * anatomiques simples (ellipsoïdes pour le thorax, les pectoraux, les
 * fessiers… cônes arrondis pour les membres) fusionnés par une « union
 * douce ». Le résultat ressemble à un marbre poli d'un seul bloc, sans
 * jointures de mannequin. La surface est extraite par « marching cubes ».
 *
 * Ce module tourne dans un Web Worker (voir sculpt.worker.ts) : quelques
 * centaines de millisecondes de calcul qui ne doivent pas figer l'écran.
 */
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { POSES, type Pose, type V } from './poses'

type Vec = [number, number, number]
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a: Vec) => Math.sqrt(dot(a, a))
const lerp = (a: Vec, b: Vec, t: number): Vec => add(a, mul(sub(b, a), t))
const norm = (a: Vec): Vec => mul(a, 1 / (len(a) || 1))

/** Primitive : renvoie la distance signée d'un point (x, y, z). */
interface Prim {
  /** Boîte englobante (pour ne pas évaluer ce qui est loin). */
  min: Vec
  max: Vec
  /** Rayon de fusion avec le reste du corps. */
  k: number
  d: (x: number, y: number, z: number) => number
}

/** Ellipsoïde aligné sur les axes (approximation classique d'Inigo Quilez). */
function ellipsoid(c: Vec, r: Vec, k = 0.05): Prim {
  return {
    min: sub(c, r), max: add(c, r), k,
    d: (x, y, z) => {
      const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2]
      const k0 = Math.sqrt(px * px + py * py + pz * pz)
      const qx = px / r[0], qy = py / r[1], qz = pz / r[2]
      const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz)
      return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1
    },
  }
}

/** Cône arrondi entre a et b (rayons ra → rb) : membres, cou, massue. */
function cone(a: Vec, b: Vec, ra: number, rb: number, k = 0.035): Prim {
  const ba = sub(b, a)
  const l2 = dot(ba, ba)
  const r = Math.max(ra, rb)
  return {
    min: [Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.min(a[2], b[2]) - r],
    max: [Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, Math.max(a[2], b[2]) + r],
    k,
    d: (x, y, z) => {
      const pa: Vec = [x - a[0], y - a[1], z - a[2]]
      const t = Math.min(1, Math.max(0, dot(pa, ba) / l2))
      const q = sub(pa, mul(ba, t))
      return len(q) - (ra + (rb - ra) * t)
    },
  }
}

/** Union douce polynomiale. */
function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/** Construit les volumes du corps à partir du squelette d'une pose. */
function body(pose: Pose): Prim[] {
  const s = POSES[pose]
  const P = s.pelvis as Vec, N = s.neck as Vec, H = s.head as Vec
  const up = norm(sub(N, P)) // du bassin vers le cou (vers le bas en équilibre)
  const at = (t: number, offset: Vec = [0, 0, 0]): Vec => add(lerp(P, N, t), offset)
  const prims: Prim[] = []
  const sign = up[1] >= 0 ? 1 : -1 // posture inversée pour l'équilibre

  // Tronc
  prims.push(ellipsoid(at(-0.02), [0.165, 0.12, 0.12], 0.07)) // bassin
  prims.push(ellipsoid(at(0.32, [0, 0, 0.01]), [0.14, 0.16, 0.105], 0.08)) // abdomen
  prims.push(ellipsoid(at(0.66, [0, 0, -0.005]), [0.185, 0.17, 0.125], 0.08)) // cage thoracique
  prims.push(ellipsoid(at(0.36, [0, 0, 0.075]), [0.085, 0.14, 0.04], 0.05)) // grand droit (abdos)
  for (const sx of [-1, 1]) {
    prims.push(ellipsoid(at(0.74, [sx * 0.085, 0, 0.075]), [0.095, 0.065 , 0.05], 0.05)) // pectoraux
    prims.push(ellipsoid(at(0.6, [sx * 0.15, 0, -0.02]), [0.065, 0.15, 0.085], 0.06)) // grands dorsaux
    prims.push(ellipsoid(at(-0.06, [sx * 0.075, 0, -0.075]), [0.085, 0.095, 0.07], 0.06)) // fessiers
    prims.push(ellipsoid(at(0.18, [sx * 0.14, 0, 0.01]), [0.05, 0.11, 0.08], 0.06)) // obliques
  }
  prims.push(ellipsoid(at(0.93, [0, 0, -0.03]), [0.15, 0.05, 0.075], 0.06)) // trapèzes

  // Cou et tête
  const headC = H as Vec
  prims.push(cone(N, lerp(N, headC, 0.6), 0.062, 0.054, 0.04))
  prims.push(ellipsoid(headC, [0.088, 0.112, 0.102], 0.03))
  prims.push(ellipsoid(add(headC, mul(up, -0.055 * sign * sign)), [0.068, 0.05, 0.075], 0.03)) // mâchoire
  prims.push(ellipsoid(add(headC, [0, -0.005 * sign, 0.09]), [0.016, 0.03, 0.02], 0.01)) // nez
  if (pose === 'heracles') {
    prims.push(ellipsoid(add(headC, [0, -0.07, 0.045]), [0.07, 0.06, 0.06], 0.03)) // barbe
    prims.push(ellipsoid(add(headC, [0, 0.03, -0.01]), [0.095, 0.09, 0.1], 0.02)) // chevelure bouclée
  }

  // Membres
  for (const i of [0, 1] as const) {
    const S = s.shoulders[i] as Vec, E = s.elbows[i] as Vec, W = s.hands[i] as Vec
    const Hp = s.hips[i] as Vec, K = s.knees[i] as Vec, A = s.ankles[i] as Vec, F = s.feet[i] as Vec
    prims.push(ellipsoid(S, [0.078, 0.082, 0.078], 0.05)) // deltoïde
    prims.push(cone(S, E, 0.056, 0.043))
    prims.push(ellipsoid(lerp(S, E, 0.5), [0.046, 0.075, 0.05], 0.03)) // biceps/triceps
    prims.push(cone(E, W, 0.046, 0.031))
    prims.push(ellipsoid(lerp(E, W, 0.25), [0.045, 0.06, 0.045], 0.03)) // avant-bras
    prims.push(ellipsoid(W, [0.034, 0.055, 0.026], 0.02)) // main
    prims.push(cone(Hp, K, 0.092, 0.058, 0.06))
    prims.push(ellipsoid(lerp(Hp, K, 0.45), [0.075, 0.15, 0.08], 0.05)) // quadriceps
    prims.push(cone(K, A, 0.056, 0.034))
    prims.push(ellipsoid(add(lerp(K, A, 0.3), [0, 0, -0.025]), [0.05, 0.095, 0.052], 0.04)) // mollet
    prims.push(cone(A, F, 0.04, 0.03, 0.03)) // pied
  }

  if (s.extra === 'club') {
    const top = add(s.hands[1] as Vec, [0.01, 0.07, 0.01])
    prims.push(cone([0.5, 0.0, 0.14], top, 0.075, 0.035, 0.02))
  }
  return prims
}

export interface Sculpture {
  positions: Float32Array<ArrayBuffer>
  normals: Float32Array<ArrayBuffer>
}

/**
 * Sculpte une statue. `resolution` = nombre de voxels par côté du cube
 * englobant (2,4 m) : 80 → ~3 cm, 104 → ~2,3 cm.
 */
export function sculpt(pose: Pose, resolution: number): Sculpture {
  const prims = body(pose)
  const size = 2.4 // côté du cube (m)
  const center: V = [0, 1.15, 0]
  const half = size / 2
  const mc = new MarchingCubes(resolution, undefined as never, false, false, 120000)
  mc.isolation = 0
  const n = resolution
  const field = mc.field as Float32Array
  // Le champ : positif à l'intérieur (convention des marching cubes de three).
  for (let zi = 0; zi < n; zi++) {
    const z = center[2] + ((zi - n / 2) / (n / 2)) * half
    for (let yi = 0; yi < n; yi++) {
      const y = center[1] + ((yi - n / 2) / (n / 2)) * half
      for (let xi = 0; xi < n; xi++) {
        const x = center[0] + ((xi - n / 2) / (n / 2)) * half
        let d = 1
        for (const p of prims) {
          // Hors de la boîte élargie : la primitive ne peut pas influencer ce point.
          const m = p.k + 0.04
          if (x < p.min[0] - m || x > p.max[0] + m || y < p.min[1] - m || y > p.max[1] + m || z < p.min[2] - m || z > p.max[2] + m) continue
          d = d === 1 ? p.d(x, y, z) : smin(d, p.d(x, y, z), p.k)
        }
        field[xi + yi * n + zi * n * n] = -d
      }
    }
  }
  mc.update()
  const count = mc.count
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const src = mc.positionArray as Float32Array
  const nsrc = mc.normalArray as Float32Array
  for (let i = 0; i < count; i++) {
    positions[i * 3] = src[i * 3] * half + center[0]
    positions[i * 3 + 1] = src[i * 3 + 1] * half + center[1]
    positions[i * 3 + 2] = src[i * 3 + 2] * half + center[2]
    normals[i * 3] = nsrc[i * 3]
    normals[i * 3 + 1] = nsrc[i * 3 + 1]
    normals[i * 3 + 2] = nsrc[i * 3 + 2]
  }
  return { positions, normals }
}
