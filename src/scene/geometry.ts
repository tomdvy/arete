/**
 * Géométries procédurales de l'architecture et des objets.
 *
 * Les colonnes sont construites comme de vraies colonnes grecques :
 *  - fût cannelé avec entasis (léger renflement qui corrige l'illusion
 *    d'optique d'un fût qui paraîtrait creusé) ;
 *  - dorique : pas de base, 20 cannelures à arêtes vives, chapiteau en
 *    coussinet (échine) surmonté d'un tailloir carré (abaque) ;
 *  - ionique : base moulurée (tore – scotie – tore), fût plus élancé à
 *    24 cannelures séparées par des listels, chapiteau à volutes.
 * Chaque colonne est fusionnée en UNE géométrie, puis instanciée : tout un
 * alignement de colonnes ne coûte qu'un seul appel de dessin.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  Euler,
} from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Prépare une géométrie pour la fusion : non indexée, attributs communs. */
function prep(g: BufferGeometry, m?: Matrix4): BufferGeometry {
  // Toujours une copie : une même géométrie source peut être placée plusieurs fois.
  const out = g.index ? g.toNonIndexed() : g.clone()
  if (m) out.applyMatrix4(m)
  if (!out.getAttribute('uv')) {
    out.setAttribute('uv', new Float32BufferAttribute(new Float32Array(out.getAttribute('position').count * 2), 2))
  }
  // Ne garder que position / normal / uv (mergeGeometries exige les mêmes attributs).
  for (const name of Object.keys(out.attributes)) if (!['position', 'normal', 'uv'].includes(name)) out.deleteAttribute(name)
  if (!out.getAttribute('normal')) out.computeVertexNormals()
  return out
}

export function merge(parts: BufferGeometry[]): BufferGeometry {
  const g = mergeGeometries(parts.map((p) => (p.index ? prep(p) : p)), false)
  if (!g) throw new Error('Fusion de géométries impossible')
  return g
}

const T = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)
const TRS = (pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) =>
  new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale))

function place(g: BufferGeometry, m: Matrix4) {
  return prep(g, m)
}

// ---------------------------------------------------------------------------
// Fût cannelé
// ---------------------------------------------------------------------------

interface ShaftOptions {
  radiusBottom: number
  radiusTop: number
  height: number
  flutes: number
  /** Profondeur des cannelures (fraction du rayon). */
  depth: number
  /** Exposant du profil : < 1 = cannelures plates (listels ioniques). */
  profile: number
  detail: number
  entasis: number
}

export function flutedShaft(o: ShaftOptions): BufferGeometry {
  const radial = o.flutes * o.detail
  const g = new CylinderGeometry(1, 1, o.height, radial, 24, true)
  const pos = g.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const t = (v.y + o.height / 2) / o.height
    const theta = Math.atan2(v.z, v.x)
    const base = o.radiusBottom + (o.radiusTop - o.radiusBottom) * t + o.entasis * Math.sin(Math.PI * t) * o.radiusBottom
    const flute = Math.pow(Math.abs(Math.sin((theta * o.flutes) / 2)), o.profile)
    const r = base * (1 - o.depth * flute)
    pos.setXYZ(i, Math.cos(theta) * r, v.y, Math.sin(theta) * r)
  }
  g.deleteAttribute('normal')
  const merged = mergeVertices(g, 1e-4)
  merged.computeVertexNormals()
  // UV verticales pour la texture de marbre (répétée le long du fût).
  return merged
}

// ---------------------------------------------------------------------------
// Colonnes complètes
// ---------------------------------------------------------------------------

/** Profil de révolution : liste de points [rayon, hauteur]. */
const lathe = (pts: [number, number][], segments = 32) => new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), segments)

/** Colonne dorique (façade). Hauteur totale ≈ height. Origine au pied. */
export function doricColumn(height: number, detail: number): BufferGeometry {
  const r = 0.46
  const capitalH = 0.55
  const shaftH = height - capitalH
  const shaft = flutedShaft({ radiusBottom: r, radiusTop: r * 0.78, height: shaftH, flutes: 20, depth: 0.07, profile: 0.55, detail, entasis: 0.035 })
  // Échine : coussinet galbé
  const echinus = lathe([
    [r * 0.78, 0], [r * 0.82, 0.04], [r * 0.8, 0.08], [r * 0.95, 0.14], [r * 1.18, 0.24], [r * 1.32, 0.3], [r * 1.34, 0.32], [0, 0.32],
  ])
  const abacus = new BoxGeometry(r * 2.9, 0.22, r * 2.9)
  return merge([
    place(shaft, T(0, shaftH / 2, 0)),
    // annelets sous l'échine
    place(new TorusGeometry(r * 0.79, 0.018, 6, 40), TRS([0, shaftH - 0.04, 0], [Math.PI / 2, 0, 0])),
    place(new TorusGeometry(r * 0.79, 0.018, 6, 40), TRS([0, shaftH - 0.1, 0], [Math.PI / 2, 0, 0])),
    place(echinus, T(0, shaftH, 0)),
    place(abacus, T(0, shaftH + 0.32 + 0.11, 0)),
  ])
}

/** Spirale de volute (dans le plan XY), centrée à l'origine. */
function voluteSpiral(radius: number, turns: number): CatmullRomCurve3 {
  const pts: Vector3[] = []
  const n = 60
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = t * turns * Math.PI * 2
    const r = radius * (1 - t * 0.82)
    pts.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0))
  }
  return new CatmullRomCurve3(pts)
}

/** Colonne ionique (nef). Origine au pied. */
export function ionicColumn(height: number, detail: number): BufferGeometry {
  const r = 0.36
  const baseH = 0.38
  const capitalH = 0.42
  const shaftH = height - baseH - capitalH
  const base = lathe([
    [r * 1.55, 0], [r * 1.55, 0.06], // plinthe
    [r * 1.5, 0.08], [r * 1.55, 0.13], [r * 1.42, 0.18], // tore inférieur
    [r * 1.22, 0.21], [r * 1.18, 0.25], [r * 1.26, 0.28], // scotie
    [r * 1.25, 0.3], [r * 1.3, 0.33], [r * 1.12, 0.37], [r * 1.02, baseH], [0, baseH],
  ])
  const shaft = flutedShaft({ radiusBottom: r, radiusTop: r * 0.84, height: shaftH, flutes: 24, depth: 0.08, profile: 0.35, detail, entasis: 0.02 })
  const top = baseH + shaftH
  const echinus = lathe([[r * 0.84, 0], [r * 0.92, 0.06], [r * 1.06, 0.14], [r * 1.08, 0.18], [0, 0.18]])
  const parts: BufferGeometry[] = [
    place(base, T(0, 0, 0)),
    place(shaft, T(0, baseH + shaftH / 2, 0)),
    place(echinus, T(0, top, 0)),
    // Coussinet des volutes (rouleau)
    place(new CylinderGeometry(0.15, 0.15, r * 1.4, 24), TRS([0, top + 0.24, 0], [Math.PI / 2, 0, 0], [1, 1, 1])),
    place(new BoxGeometry(r * 2.2, 0.1, r * 1.4), T(0, top + 0.34, 0)),
    // Abaque fin
    place(new BoxGeometry(r * 2.6, 0.06, r * 2.6), T(0, top + capitalH - 0.03, 0)),
  ]
  // Volutes : deux spirales de chaque côté, sur les deux faces.
  const spiral = new TubeGeometry(voluteSpiral(0.17, 2.4), 80, 0.022, 6, false)
  for (const side of [-1, 1]) {
    const x = side * r * 1.15
    parts.push(place(new CylinderGeometry(0.17, 0.17, r * 1.45, 28), TRS([x, top + 0.2, 0], [Math.PI / 2, 0, 0])))
    for (const face of [-1, 1]) {
      parts.push(place(spiral, TRS([x, top + 0.2, face * r * 0.74], [0, face < 0 ? Math.PI : 0, side < 0 ? Math.PI : 0])))
    }
  }
  return merge(parts)
}

// ---------------------------------------------------------------------------
// Objets
// ---------------------------------------------------------------------------

/** Vasque de brasero (bronze) sur trépied. Origine au sol. */
export function brazierGeometry(): BufferGeometry {
  const bowl = lathe([
    [0.02, 0.95], [0.28, 0.97], [0.46, 1.05], [0.56, 1.18], [0.6, 1.3], [0.62, 1.32], [0.58, 1.33], [0.5, 1.22], [0.3, 1.1], [0.02, 1.08],
  ], 40)
  const parts: BufferGeometry[] = [place(bowl, T(0, 0, 0))]
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const leg = new CylinderGeometry(0.025, 0.035, 1.12, 8)
    parts.push(place(leg, TRS([Math.cos(a) * 0.3, 0.52, Math.sin(a) * 0.3], [Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32])))
    // pied griffu
    parts.push(place(new SphereGeometry(0.06, 10, 8), T(Math.cos(a) * 0.48, 0.05, Math.sin(a) * 0.48)))
  }
  parts.push(place(new TorusGeometry(0.31, 0.02, 6, 32), TRS([0, 0.55, 0], [Math.PI / 2, 0, 0])))
  return merge(parts)
}

/** Disque (poids olympique) avec moyeu. Axe = X. */
export function plateGeometry(radius: number, thickness: number): BufferGeometry {
  const disc = lathe([
    [0.03, -thickness / 2], [radius * 0.98, -thickness / 2], [radius, -thickness * 0.35], [radius, thickness * 0.35], [radius * 0.98, thickness / 2],
    [radius * 0.82, thickness / 2], [radius * 0.8, thickness * 0.3], [radius * 0.3, thickness * 0.3], [radius * 0.28, thickness / 2 + 0.01], [0.03, thickness / 2 + 0.01],
  ], 40)
  return prep(disc, TRS([0, 0, 0], [0, 0, Math.PI / 2]))
}

/** Barre olympique (2,2 m) centrée, axe = X. */
export function barbellGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    place(new CylinderGeometry(0.014, 0.014, 1.31, 12), TRS([0, 0, 0], [0, 0, Math.PI / 2])),
  ]
  for (const s of [-1, 1]) {
    parts.push(place(new CylinderGeometry(0.03, 0.03, 0.04, 16), TRS([s * 0.675, 0, 0], [0, 0, Math.PI / 2])))
    parts.push(place(new CylinderGeometry(0.025, 0.025, 0.42, 16), TRS([s * 0.9, 0, 0], [0, 0, Math.PI / 2])))
  }
  return merge(parts)
}

/** Haltère moderne (corps en bronze). Axe = X. */
export function dumbbellGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [place(new CylinderGeometry(0.017, 0.017, 0.16, 10), TRS([0, 0, 0], [0, 0, Math.PI / 2]))]
  for (const s of [-1, 1]) parts.push(place(new CylinderGeometry(0.07, 0.07, 0.07, 6), TRS([s * 0.115, 0, 0], [0, 0, Math.PI / 2])))
  return merge(parts)
}

/**
 * Haltères antiques (halteres) : poids de pierre que les athlètes grecs
 * tenaient pour le saut en longueur — ils ont donné leur nom aux haltères.
 */
export function halterGeometry(): BufferGeometry {
  const body = new CapsuleGeometry(0.07, 0.2, 6, 14)
  const grip = new BoxGeometry(0.05, 0.13, 0.08)
  return merge([
    place(body, TRS([0, 0.06, 0], [0, 0, Math.PI / 2], [1, 1, 0.75])),
    place(grip, T(0, 0.12, 0)),
  ])
}

/** Banc de pierre sculpté (pieds en balustre). Origine au sol. */
export function benchGeometry(): BufferGeometry {
  const top = new BoxGeometry(1.5, 0.12, 0.46)
  const leg = lathe([[0.16, 0], [0.16, 0.04], [0.1, 0.08], [0.13, 0.18], [0.09, 0.3], [0.12, 0.36], [0.15, 0.4], [0, 0.4]], 20)
  return merge([
    place(top, T(0, 0.46, 0)),
    place(new BoxGeometry(1.56, 0.03, 0.5), T(0, 0.4, 0)),
    place(leg, TRS([-0.55, 0, 0], [0, 0, 0], [1, 1, 1.2])),
    place(leg, TRS([0.55, 0, 0], [0, 0, 0], [1, 1, 1.2])),
  ])
}

/** Support de barre en pierre (tambour de colonne avec encoche). Origine au sol. */
export function rackPostGeometry(height: number): BufferGeometry {
  return merge([
    place(flutedShaft({ radiusBottom: 0.16, radiusTop: 0.14, height, flutes: 12, depth: 0.08, profile: 0.5, detail: 3, entasis: 0 }), T(0, height / 2, 0)),
    place(new BoxGeometry(0.4, 0.08, 0.4), T(0, height + 0.04, 0)),
    place(new BoxGeometry(0.36, 0.08, 0.36), T(0, 0.04, 0)),
    // crochets
    place(new BoxGeometry(0.06, 0.12, 0.16), T(0.1, height + 0.14, 0)),
    place(new BoxGeometry(0.06, 0.12, 0.16), T(-0.1, height + 0.14, 0)),
  ])
}

/** Couronne de laurier (feuilles le long d'un cercle). */
export function laurelGeometry(radius: number, leaves = 36): BufferGeometry {
  const leaf = new SphereGeometry(1, 8, 6)
  const parts: BufferGeometry[] = [place(new TorusGeometry(radius, radius * 0.02, 6, 48), new Matrix4())]
  for (let i = 0; i < leaves; i++) {
    // Deux branches qui se rejoignent en haut, ouvertes en bas.
    const side = i < leaves / 2 ? 1 : -1
    const k = (i % (leaves / 2)) / (leaves / 2)
    const a = -Math.PI / 2 + side * (0.25 + k * (Math.PI - 0.35))
    const out = i % 2 === 0 ? 1 : -1
    const r = radius + out * radius * 0.07
    parts.push(place(leaf, TRS(
      [Math.cos(a) * r, Math.sin(a) * r, 0],
      [0, 0, a + side * 0.9 + out * 0.35],
      [radius * 0.16, radius * 0.055, radius * 0.03],
    )))
  }
  return merge(parts)
}

/** Médaille de trophée : disque bombé + couronne en relief. Axe = Z (face vers +Z). */
export function medalGeometry(radius: number): BufferGeometry {
  const disc = lathe([[0, 0.03], [radius * 0.85, 0.022], [radius, 0.012], [radius, -0.012], [radius * 0.85, -0.02], [0, -0.022]], 40)
  return merge([
    place(disc, TRS([0, 0, 0], [Math.PI / 2, 0, 0])),
    place(new TorusGeometry(radius * 0.94, radius * 0.05, 8, 40), new Matrix4()),
    place(laurelGeometry(radius * 0.62, 20), T(0, 0, 0.022)),
  ])
}

/** Fronton triangulaire (prisme). Origine au centre de la base, face avant en +Z. */
export function pedimentGeometry(width: number, height: number, depth: number): BufferGeometry {
  const hw = width / 2
  // Prisme triangulaire construit à la main (6 sommets, 8 triangles).
  const p = [
    [-hw, 0, depth / 2], [hw, 0, depth / 2], [0, height, depth / 2],
    [-hw, 0, -depth / 2], [hw, 0, -depth / 2], [0, height, -depth / 2],
  ]
  const tris = [
    [0, 1, 2], [4, 3, 5], // avant, arrière
    [0, 2, 5], [0, 5, 3], // pente gauche
    [1, 4, 5], [1, 5, 2], // pente droite
    [0, 3, 4], [0, 4, 1], // dessous
  ]
  const positions: number[] = []
  const uvs: number[] = []
  for (const t of tris) for (const i of t) {
    positions.push(...p[i])
    uvs.push((p[i][0] + hw) / width, p[i][1] / height)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  g.computeVertexNormals()
  return g
}
