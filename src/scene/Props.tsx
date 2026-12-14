/**
 * Ce qui habite le temple : braseros, matériel de force, statues, balance,
 * palestre, mur des frises et sanctuaire des trophées.
 *
 * Plusieurs éléments reflètent TES données, discrètement :
 *  - les médailles du sanctuaire = tes trophées débloqués ;
 *  - les stèles de la palestre = tes étapes de handstand validées ;
 *  - les encoches dorées du mur des frises = tes semaines complètes ;
 *  - la balance de bronze se rééquilibre à mesure que tu approches de 62 kg.
 */
import { Billboard, useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Box3, BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PointLight, Vector3, type Object3D } from 'three'
import { KTX2Loader } from 'three-stdlib'
import { BADGES, type BadgeTier } from '../core/badges'
import { today } from '../core/dates'
import { highestValidated } from '../core/handstand'
import { regularity } from '../core/streak'
import { currentWeight, goalProgress } from '../core/weight'
import gsap from 'gsap'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { useAssets } from './assets'
import { FIGURE_HEIGHT, pedestalGeometry, type Pose } from './figure'
import { barbellGeometry, benchGeometry, brazierGeometry, dumbbellGeometry, halterGeometry, laurelGeometry, medalGeometry, plateGeometry, rackPostGeometry } from './geometry'
import type { TierConfig } from './quality'
import { rig, wake } from './rig'
import { flameMaterial } from './shaders'
import { Particles } from './Particles'

// ---------------------------------------------------------------------------
// Braseros
// ---------------------------------------------------------------------------

function Brazier({ position, lit, seed }: { position: [number, number, number]; lit: boolean; seed: number }) {
  const { mat } = useAssets()
  const geo = useMemo(() => brazierGeometry(), [])
  const flame = useMemo(() => flameMaterial(seed), [seed])
  const flame2 = useMemo(() => flameMaterial(seed + 0.37), [seed])
  const light = useRef<PointLight>(null)
  const fire = useRef<Group>(null)
  useEffect(() => () => { flame.dispose(); flame2.dispose() }, [flame, flame2])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flame.uniforms.uTime.value = t
    flame2.uniforms.uTime.value = t * 1.07
    // Après une victoire, la flamme grandit puis retombe lentement.
    const f = rig.flare
    if (fire.current) {
      fire.current.scale.set(1 + f * 0.45, 1 + f * 0.85, 1)
      fire.current.position.y = 1.86 + f * 0.5
    }
    if (light.current) {
      // Scintillement : somme de sinus incommensurables = jamais répétitif.
      light.current.intensity = (7.5 + Math.sin(t * 9.1 + seed) * 0.9 + Math.sin(t * 15.7 + seed * 3) * 0.6 + Math.sin(t * 3.3) * 0.5) * (1 + f * 1.6)
    }
  })
  return (
    <group position={position}>
      <mesh geometry={geo} material={mat.bronze} castShadow={false} />
      {/* Braises */}
      <mesh position={[0, 1.24, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.ember}>
        <circleGeometry args={[0.46, 24]} />
      </mesh>
      <group ref={fire} position={[0, 1.86, 0]}>
      <Billboard lockX lockZ>
        <mesh material={flame}>
          <planeGeometry args={[0.95, 1.25]} />
        </mesh>
        <mesh material={flame2} position={[0.08, -0.08, 0.01]} scale={[0.75, 0.85, 1]}>
          <planeGeometry args={[0.95, 1.25]} />
        </mesh>
      </Billboard>
      </group>
      <Particles count={16} scale={[0.5, 2.2, 0.5]} position={[0, 1.35, 0]} size={2.2} color="#ffa04a" opacity={1} rise={0.7} drift={0.12} seed={Math.round(seed * 10) + 3} />
      {lit && <pointLight ref={light} position={[0, 2.0, 0]} color="#ff9240" intensity={8} distance={13} decay={1.6} />}
    </group>
  )
}

export const BRAZIERS: [number, number, number][] = [
  [-2.7, 0, -6.2],
  [2.7, 0, -6.2],
  [-3.1, 0.45, -37.4],
  [3.1, 0.45, -37.4],
]

export function Braziers({ cfg }: { cfg: TierConfig }) {
  // Fin d'une célébration (séance, étape, médaille) : les braseros s'embrasent
  // au moment où le temple réapparaît.
  useEffect(() => useUI.subscribe((s, prev) => {
    if (prev.celebration && !s.celebration) {
      gsap.fromTo(rig, { flare: 1 }, { flare: 0, duration: 6, ease: 'power2.out', onUpdate: () => wake(200) })
    }
  }), [])
  return (
    <>
      {BRAZIERS.map((p, i) => (
        // Version allégée : seuls les braseros du sanctuaire éclairent (2 lumières).
        <Brazier key={i} position={p} seed={i * 1.37} lit={cfg.braziersLit >= 4 || i >= 2} />
      ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Aire des fers
// ---------------------------------------------------------------------------

export function Equipment() {
  const { mat } = useAssets()
  const g = useMemo(() => ({
    bar: barbellGeometry(),
    plate: plateGeometry(0.225, 0.055),
    smallPlate: plateGeometry(0.16, 0.04),
    post: rackPostGeometry(1.22),
    bench: benchGeometry(),
    dumbbell: dumbbellGeometry(),
    halter: halterGeometry(),
  }), [])
  return (
    <group>
      {/* Barre chargée posée sur deux supports de pierre, parallèle à la nef */}
      <group position={[-3.1, 0, -10.6]}>
        <mesh geometry={g.post} material={mat.stone} position={[0, 0, 1.0]} rotation={[0, Math.PI / 2, 0]} castShadow />
        <mesh geometry={g.post} material={mat.stone} position={[0, 0, -1.0]} rotation={[0, Math.PI / 2, 0]} castShadow />
        <group position={[0, 1.38, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={g.bar} material={mat.silver} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh geometry={g.plate} material={mat.bronze} position={[s * 0.74, 0, 0]} />
              <mesh geometry={g.plate} material={mat.bronze} position={[s * 0.8, 0, 0]} />
              <mesh geometry={g.smallPlate} material={mat.darkBronze} position={[s * 0.85, 0, 0]} />
            </group>
          ))}
        </group>
      </group>
      {/* Pile de disques au sol */}
      <group position={[-4.25, 0, -8.6]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={i < 3 ? g.plate : g.smallPlate} material={i % 2 ? mat.darkBronze : mat.bronze} position={[0, 0.03 + i * 0.058, 0]} rotation={[0, 0, Math.PI / 2]} />
        ))}
      </group>
      {/* Banc sculpté, haltères antiques et haltères de bronze */}
      <group position={[-3.6, 0, -13.1]} rotation={[0, 0.35, 0]}>
        <mesh geometry={g.bench} material={mat.marble} castShadow receiveShadow />
        <mesh geometry={g.halter} material={mat.stone} position={[-0.35, 0.52, 0.05]} rotation={[0, 0.3, 0]} />
        <mesh geometry={g.halter} material={mat.stone} position={[-0.05, 0.52, -0.04]} rotation={[0, -0.2, 0]} />
      </group>
      <mesh geometry={g.dumbbell} material={mat.bronze} position={[-2.25, 0.07, -12.4]} rotation={[0, 0.6, 0]} />
      <mesh geometry={g.dumbbell} material={mat.bronze} position={[-2.05, 0.07, -12.75]} rotation={[0, 0.45, 0]} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Statues (modèle .glb facultatif, sinon version procédurale)
// ---------------------------------------------------------------------------

/**
 * Emplacements de modèles 3D : déposer un fichier .glb dans public/models/ et
 * le déclarer dans public/models/models.json (voir docs/MODELES-3D.md).
 * Sans modèle déclaré, la statue procédurale s'affiche. Passer par ce petit
 * fichier évite de « sonder » des fichiers absents (erreurs 404 à chaque visite).
 */
interface ModelEntry {
  file: string
  /** Appliquer le marbre du temple (true par défaut). */
  marbre?: boolean
}
let modelList: Promise<Partial<Record<Pose, ModelEntry | null>>> | null = null
function declaredModel(pose: Pose): Promise<ModelEntry | null> {
  modelList ??= fetch(`${import.meta.env.BASE_URL}models/models.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
  return modelList.then((list) => {
    const entry = list[pose]
    return entry && typeof entry.file === 'string' ? entry : null
  })
}

function GlbStatue({ url, height, restyle }: { url: string; height: number; restyle: boolean }) {
  const gl = useThree((s) => s.gl)
  const { mat } = useAssets()
  const gltf = useGLTF(url, `${import.meta.env.BASE_URL}draco/`, true, (loader) => {
    const ktx2 = new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}basis/`).detectSupport(gl)
    loader.setKTX2Loader(ktx2)
  })
  const object = useMemo(() => {
    const root = gltf.scene.clone(true)
    // Mise à l'échelle et centrage : pied posé sur le socle, centré en x/z.
    const box = new Box3().setFromObject(root)
    const size = box.getSize(new Vector3())
    const s = height / Math.max(size.y, 1e-6)
    root.scale.setScalar(s)
    const box2 = new Box3().setFromObject(root)
    const c = box2.getCenter(new Vector3())
    root.position.set(-c.x, -box2.min.y, -c.z)
    root.traverse((o: Object3D) => {
      const m = o as Mesh
      if (m.isMesh) {
        m.castShadow = true
        if (restyle) m.material = mat.statue
      }
    })
    return root
  }, [gltf, height, restyle, mat.statue])
  return <primitive object={object} />
}

/**
 * Sculptures calculées dans un worker dédié, mises en cache par pose.
 * La statue apparaît dès que son calcul est terminé (quelques centaines de ms).
 */
const sculptures = new Map<string, Promise<BufferGeometry>>()
let sculptWorker: Worker | null = null
let sculptId = 1
const sculptPending = new Map<number, (g: BufferGeometry) => void>()

function sculpture(pose: Pose, resolution: number): Promise<BufferGeometry> {
  const key = `${pose}:${resolution}`
  if (!sculptures.has(key)) {
    sculptures.set(key, new Promise((resolve) => {
      if (!sculptWorker) {
        sculptWorker = new Worker(new URL('./sculpt.worker.ts', import.meta.url), { type: 'module' })
        sculptWorker.onmessage = (e: MessageEvent<{ id: number; positions: Float32Array; normals: Float32Array }>) => {
          const g = new BufferGeometry()
          g.setAttribute('position', new BufferAttribute(e.data.positions, 3))
          g.setAttribute('normal', new BufferAttribute(e.data.normals, 3))
          // UV planaires (vue de face) pour les veines du marbre.
          const pos = e.data.positions
          const uv = new Float32Array((pos.length / 3) * 2)
          for (let i = 0; i < pos.length / 3; i++) {
            uv[i * 2] = pos[i * 3] * 0.9 + pos[i * 3 + 2] * 0.4
            uv[i * 2 + 1] = pos[i * 3 + 1] * 0.9
          }
          g.setAttribute('uv', new BufferAttribute(uv, 2))
          g.computeBoundingSphere()
          sculptPending.get(e.data.id)?.(g)
          sculptPending.delete(e.data.id)
          if (sculptPending.size === 0) {
            sculptWorker?.terminate()
            sculptWorker = null
          }
        }
      }
      const id = sculptId++
      sculptPending.set(id, resolve)
      sculptWorker.postMessage({ id, pose, resolution })
    }))
  }
  return sculptures.get(key)!
}

function ProceduralStatue({ pose, resolution }: { pose: Pose; resolution: number }) {
  const { mat } = useAssets()
  const [geo, setGeo] = useState<BufferGeometry | null>(null)
  useEffect(() => {
    let alive = true
    sculpture(pose, resolution).then((g) => {
      if (!alive) return
      setGeo(g)
      wake(400)
    })
    return () => { alive = false }
  }, [pose, resolution])
  if (!geo) return null
  return <mesh geometry={geo} material={mat.statue} castShadow />
}

function Statue({ pose, position, rotation = 0, pedestal, plaque, resolution }: { resolution: number; pose: Pose; position: [number, number, number]; rotation?: number; pedestal: number; plaque?: keyof ReturnType<typeof useAssets>['tex']['plaques'] }) {
  const { mat, tex } = useAssets()
  const [glb, setGlb] = useState<ModelEntry | null>(null)
  useEffect(() => {
    let alive = true
    declaredModel(pose).then((entry) => alive && setGlb(entry))
    return () => { alive = false }
  }, [pose])
  const base = useMemo(() => pedestalGeometry(1.0, pedestal), [pedestal])
  const plaqueMat = useMemo(() => (plaque ? new MeshStandardMaterial({ map: tex.plaques[plaque], roughness: 0.45 }) : null), [plaque, tex.plaques])
  const procedural = <ProceduralStatue pose={pose} resolution={resolution} />
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={base} material={mat.marble} castShadow receiveShadow />
      {plaqueMat && (
        <mesh position={[0, pedestal * 0.5, 0.505]} material={plaqueMat}>
          <planeGeometry args={[0.8, 0.3]} />
        </mesh>
      )}
      <group position={[0, pedestal, 0]}>
        {glb ? (
          <Suspense fallback={procedural}>
            <GlbStatue url={`${import.meta.env.BASE_URL}models/${glb.file}`} height={FIGURE_HEIGHT[pose]} restyle={glb.marbre !== false} />
          </Suspense>
        ) : procedural}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Balance de bronze (objectif de poids)
// ---------------------------------------------------------------------------

function Balance() {
  const { mat } = useAssets()
  const data = useStore((s) => s.data)
  const progress = useMemo(() => {
    const cur = currentWeight(data.weights, data.profile.startWeightKg)
    return goalProgress(cur, data.profile.startWeightKg, data.profile.goalWeightKg) / 100
  }, [data.weights, data.profile.startWeightKg, data.profile.goalWeightKg])
  const beam = useRef<Group>(null)
  const pans = useRef<Group[]>([])
  useFrame(({ clock }) => {
    // Le plateau de l'objectif penche… et se rééquilibre à mesure que tu avances.
    const tilt = (1 - progress) * 0.2 + Math.sin(clock.elapsedTime * 0.8) * 0.012
    if (beam.current) beam.current.rotation.z = tilt
    pans.current.forEach((p) => { if (p) p.rotation.z = -tilt })
  })
  return (
    <group position={[2.1, 0, -15.4]} rotation={[0, -0.5, 0]}>
      <mesh material={mat.stone} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.3, 0.34, 0.12, 24]} />
      </mesh>
      <mesh material={mat.bronze} position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 1.3, 12]} />
      </mesh>
      <group ref={beam} position={[0, 1.42, 0]}>
        <mesh material={mat.bronze} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 1.1, 10]} />
        </mesh>
        <mesh material={mat.gold}>
          <sphereGeometry args={[0.05, 14, 10]} />
        </mesh>
        {[-1, 1].map((s, i) => (
          <group key={s} position={[s * 0.53, 0, 0]} ref={(g) => { if (g) pans.current[i] = g }}>
            {[0, 1, 2].map((k) => {
              const a = (k / 3) * Math.PI * 2
              return (
                <mesh key={k} material={mat.bronze} position={[Math.cos(a) * 0.09, -0.24, Math.sin(a) * 0.09]} rotation={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]}>
                  <cylinderGeometry args={[0.004, 0.004, 0.5, 4]} />
                </mesh>
              )
            })}
            <mesh material={mat.bronze} position={[0, -0.48, 0]}>
              <cylinderGeometry args={[0.2, 0.15, 0.05, 24]} />
            </mesh>
            {/* Poids posé sur le plateau de l'objectif */}
            {s > 0 && (
              <mesh material={mat.darkBronze} position={[0, -0.41, 0]}>
                <cylinderGeometry args={[0.07, 0.09, 0.1, 6]} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Palestre (handstand)
// ---------------------------------------------------------------------------

function Palestra() {
  const { mat } = useAssets()
  const stages = useStore((s) => s.data.stages)
  const validated = highestValidated({ stages })
  const current = Math.min(validated + 1, 5)
  const capGlow = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (capGlow.current) capGlow.current.emissiveIntensity = 0.4 + (Math.sin(clock.elapsedTime * 2) * 0.5 + 0.5) * 0.9
  })
  const curb = [
    { from: [-5.0, 0, -26.4], to: [-1.0, 0.12, -26.15] },
    { from: [-5.0, 0, -21.85], to: [-1.0, 0.12, -21.6] },
    { from: [-1.25, 0, -26.15], to: [-1.0, 0.12, -21.85] },
  ]
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.1, 0.02, -24.0]} material={mat.sand} receiveShadow>
        <planeGeometry args={[3.8, 4.3]} />
      </mesh>
      {curb.map((c, i) => {
        const size: [number, number, number] = [c.to[0] - c.from[0], c.to[1] - c.from[1], c.to[2] - c.from[2]]
        return (
          <mesh key={i} material={mat.marble} position={[(c.from[0] + c.to[0]) / 2, (c.from[1] + c.to[1]) / 2, (c.from[2] + c.to[2]) / 2]}>
            <boxGeometry args={size} />
          </mesh>
        )
      })}
      {/* Cinq stèles : une par étape. Coiffe dorée = étape validée. */}
      {[0, 1, 2, 3, 4].map((i) => {
        const stage = i + 1
        const h = 0.5 + i * 0.12
        const done = stage <= validated
        const isCurrent = stage === current && !done
        return (
          <group key={i} position={[-1.85, 0, -22.4 - i * 0.82]}>
            <mesh material={mat.marble} position={[0, h / 2, 0]} castShadow>
              <boxGeometry args={[0.3, h, 0.2]} />
            </mesh>
            <mesh position={[0, h + 0.05, 0]}>
              <boxGeometry args={[0.36, 0.1, 0.26]} />
              {done ? (
                <primitive object={mat.gold} attach="material" />
              ) : isCurrent ? (
                <meshStandardMaterial ref={capGlow} color="#5a4520" emissive="#d4af63" emissiveIntensity={0.8} metalness={0.6} roughness={0.4} />
              ) : (
                <primitive object={mat.stone} attach="material" />
              )}
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Mur des frises (régularité)
// ---------------------------------------------------------------------------

function FriezeWall() {
  const { mat, tex } = useAssets()
  const data = useStore((s) => s.data)
  const weeks = useMemo(() => regularity(data, today()).weeks.slice(-52), [data])
  const complete = useRef<InstancedMesh>(null)
  const empty = useRef<InstancedMesh>(null)
  const COLS = 13, ROWS = 4, STEP = 0.34
  const slabMat = useMemo(() => {
    const m = mat.wall.clone()
    m.color.set('#a8927a')
    return m
  }, [mat.wall])
  const top = useMemo(() => new MeshStandardMaterial({ map: tex.friezes[2], roughness: 0.45 }), [tex.friezes])
  const bottom = useMemo(() => new MeshStandardMaterial({ map: tex.friezes[3], roughness: 0.45 }), [tex.friezes])
  const goldGlow = useMemo(() => {
    const m = mat.gold.clone()
    m.emissive.set('#8a6420')
    m.emissiveIntensity = 0.5
    return m
  }, [mat.gold])
  useLayoutEffect(() => {
    const m = new Matrix4()
    let c = 0, e = 0
    for (let i = 0; i < COLS * ROWS; i++) {
      // Les semaines se lisent de gauche à droite, de haut en bas ; la plus récente en dernier.
      const w = weeks[weeks.length - COLS * ROWS + i]
      const col = i % COLS, row = Math.floor(i / COLS)
      m.makeTranslation(0, (ROWS - 1 - row) * STEP - ((ROWS - 1) * STEP) / 2, (col - (COLS - 1) / 2) * STEP)
      if (w && (w.status === 'complete' || w.status === 'truce')) complete.current!.setMatrixAt(c++, m)
      else empty.current!.setMatrixAt(e++, m)
    }
    complete.current!.count = c
    empty.current!.count = e
    complete.current!.instanceMatrix.needsUpdate = true
    empty.current!.instanceMatrix.needsUpdate = true
    complete.current!.computeBoundingSphere()
    empty.current!.computeBoundingSphere()
  }, [weeks, goldGlow, mat.darkBronze])
  return (
    // Plaque contre le mur droit ; elle regarde vers la nef (−x).
    // Vue depuis la nef, +z est à droite : les semaines défilent de gauche à droite.
    <group position={[7.97, 0, -31.5]}>
      <group>
        <mesh material={slabMat} position={[-0.04, 4.3, 0]}>
          <boxGeometry args={[0.08, 3.9, 5.2]} />
        </mesh>
        <mesh material={top} position={[-0.09, 5.75, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[4.8, 0.6]} />
        </mesh>
        <mesh material={bottom} position={[-0.09, 2.85, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[4.8, 0.6]} />
        </mesh>
        <group position={[-0.1, 4.3, 0]}>
          <instancedMesh ref={complete} args={[undefined, goldGlow, COLS * ROWS]}>
            <boxGeometry args={[0.06, 0.24, 0.24]} />
          </instancedMesh>
          <instancedMesh ref={empty} args={[undefined, mat.darkBronze, COLS * ROWS]}>
            <boxGeometry args={[0.02, 0.21, 0.21]} />
          </instancedMesh>
        </group>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Sanctuaire : autel, trophées, couronne
// ---------------------------------------------------------------------------

const TIER_MAT: Record<BadgeTier, 'bronze' | 'silver' | 'gold'> = { bronze: 'bronze', argent: 'silver', or: 'gold', olympien: 'gold' }

function Trophies() {
  const { mat, tex } = useAssets()
  const earned = useStore((s) => s.data.badges)
  const medal = useMemo(() => medalGeometry(0.13), [])
  const stand = useMemo(() => {
    const g = pedestalGeometry(0.12, 0.08)
    return g
  }, [])
  const altarFront = useMemo(() => new MeshStandardMaterial({ map: tex.friezes[3], roughness: 0.45 }), [tex.friezes])
  const olympian = useMemo(() => {
    const m = mat.gold.clone()
    m.emissive.set('#b98a2e')
    m.emissiveIntensity = 0.6
    return m
  }, [mat.gold])
  const rows = [
    { z: -38.32, y: 1.45 },
    { z: -38.95, y: 1.72 },
    { z: -39.55, y: 1.99 },
  ]
  const PER_ROW = 9
  const group = useRef<Group>(null)
  return (
    <group>
      {/* Autel et gradins */}
      <mesh material={mat.marble} position={[0, 0.95, -38.6]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 1.0, 0.75]} />
      </mesh>
      <mesh material={altarFront} position={[0, 0.95, -38.22]}>
        <planeGeometry args={[3.4, 0.425]} />
      </mesh>
      <mesh material={mat.marble} position={[0, 1.08, -39.0]}>
        <boxGeometry args={[3.6, 1.27, 0.5]} />
      </mesh>
      <mesh material={mat.marble} position={[0, 1.22, -39.55]}>
        <boxGeometry args={[3.6, 1.54, 0.55]} />
      </mesh>
      <group ref={group}>
        {BADGES.map((b, i) => {
          const row = rows[Math.floor(i / PER_ROW)]
          if (!row) return null
          const col = i % PER_ROW
          const x = (col - (PER_ROW - 1) / 2) * 0.38
          const has = !!earned[b.id]
          return (
            <group key={b.id} position={[x, row.y, row.z]}>
              <mesh geometry={stand} material={mat.darkBronze} />
              {has && (
                <mesh
                  geometry={medal}
                  material={b.tier === 'olympien' ? olympian : mat[TIER_MAT[b.tier]]}
                  position={[0, 0.22, 0]}
                  rotation={[-0.12, 0, 0]}
                />
              )}
            </group>
          )
        })}
      </group>
    </group>
  )
}

function Crown() {
  const { mat } = useAssets()
  const geo = useMemo(() => laurelGeometry(0.2, 32), [])
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.25
  })
  // Tenue au-dessus de la tête de la statue du sanctuaire.
  return <mesh ref={ref} geometry={geo} material={mat.gold} position={[0, 0.45 + 1.35 + 2.1, -40.75]} rotation={[0, 0, 0]} />
}

// ---------------------------------------------------------------------------

export function Props({ cfg }: { cfg: TierConfig }) {
  const res = cfg.textureSize >= 1024 ? 104 : cfg.reflector ? 88 : 72
  return (
    <group>
      <Braziers cfg={cfg} />
      <Equipment />
      <Statue resolution={res} pose="heracles" position={[3.6, 0, -17.6]} rotation={-0.55} pedestal={1.05} plaque="heracles" />
      <Balance />
      <Palestra />
      <Statue resolution={res} pose="handstand" position={[-3.5, 0, -24.4]} rotation={0.5} pedestal={0.3} />
      <FriezeWall />
      <Trophies />
      <Statue resolution={res} pose="victory" position={[0, 0.45, -40.75]} pedestal={1.35} plaque="hero" />
      <Crown />
    </group>
  )
}
