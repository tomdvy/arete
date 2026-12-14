/**
 * Le temple : stylobate, façade dorique, fronton, toit, portes de bronze,
 * nef à colonnes ioniques, frises gravées, plafond à caissons, fenêtres
 * hautes et sol de marbre poli qui reflète tout.
 *
 * Temple « prostyle » (colonnes uniquement en façade), comme le temple
 * d'Athéna Nikè sur l'Acropole — plausible et économe en géométrie.
 */
import { MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, type BufferGeometry } from 'three'
import { useAssets } from './assets'
import { doricColumn, ionicColumn, laurelGeometry, pedimentGeometry } from './geometry'
import type { TierConfig } from './quality'
import { rig } from './rig'
import { doorOpening } from './stations'

// Dimensions (mètres)
export const NAVE = { halfWidth: 8, front: 6.5, back: -42.4, height: 9.4 }
export const COLUMN_X = 5
export const COLUMN_Z = Array.from({ length: 11 }, (_, i) => 2.5 - 4 * i)
export const WINDOW_Z = [0.5, -7.5, -15.5, -23.5, -31.5]
const FACADE_X = [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25]
const FACADE_Z = 9.6
const DOOR = { halfWidth: 1.7, height: 5.2 }

/**
 * Alignement de colonnes instanciées (un seul appel de dessin).
 * Les matrices sont posées à chaque (re)création de l'objet : R3F recrée
 * l'InstancedMesh quand sa géométrie ou son matériau change.
 */
function ColumnRow({ geometry, positions, material, shadows }: { geometry: BufferGeometry; positions: [number, number, number][]; material: MeshStandardMaterial; shadows: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    const m = new Matrix4()
    positions.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(...p)))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [positions, geometry, material])
  return <instancedMesh key={positions.length} ref={ref} args={[geometry, material, positions.length]} castShadow={shadows} receiveShadow={shadows} />
}

/** Bloc simple positionné par ses bornes (plus lisible pour l'architecture). */
function Block({ from, to, material, shadows = false }: { from: [number, number, number]; to: [number, number, number]; material: MeshStandardMaterial; shadows?: boolean }) {
  const size: [number, number, number] = [Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), Math.abs(to[2] - from[2])]
  const center: [number, number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]
  return (
    <mesh position={center} material={material} castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={size} />
    </mesh>
  )
}

function Floor({ cfg }: { cfg: TierConfig }) {
  const { tex, repeat } = useAssets()
  const length = 11.4 - NAVE.back
  const map = useMemo(() => repeat(tex.floor, 18.8 / 3.6, length / 3.6), [tex.floor, repeat, length])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (11.4 + NAVE.back) / 2]} receiveShadow={cfg.shadows}>
      <planeGeometry args={[18.8, length]} />
      {cfg.reflector ? (
        <MeshReflectorMaterial
          map={map}
          resolution={cfg.reflector}
          blur={[220, 60]}
          mixBlur={0.55}
          mixStrength={4.2}
          mixContrast={1.15}
          roughness={0.32}
          metalness={0.25}
          depthScale={0.6}
          minDepthThreshold={0.3}
          maxDepthThreshold={1.4}
          envMapIntensity={0.5}
        />
      ) : (
        <meshStandardMaterial map={map} roughness={0.14} metalness={0.2} envMapIntensity={1.1} />
      )}
    </mesh>
  )
}

/** Portes de bronze à deux battants : elles s'ouvrent avec la progression de la caméra. */
function Doors() {
  const { mat } = useAssets()
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const leafW = DOOR.halfWidth
  const panels = [{ y: 1.1, h: 1.5 }, { y: 2.85, h: 1.5 }, { y: 4.4, h: 1.1 }]
  useFrame(() => {
    // Rotation positive autour de y : le bord libre part vers −z (l'intérieur).
    const a = doorOpening(rig.progress) * 1.65
    if (left.current) left.current.rotation.y = a
    if (right.current) right.current.rotation.y = -a
  })
  /** Un battant ; `dir` = sens du gond vers le centre (+1 pour le gauche). */
  const leaf = (dir: 1 | -1) => (
    <>
      <mesh position={[dir * leafW / 2, DOOR.height / 2, 0]} material={mat.darkBronze}>
        <boxGeometry args={[leafW - 0.02, DOOR.height, 0.1]} />
      </mesh>
      {panels.map((p, i) => (
        <mesh key={i} position={[dir * leafW / 2, p.y, 0.07]} material={mat.bronze}>
          <boxGeometry args={[leafW - 0.34, p.h, 0.05]} />
        </mesh>
      ))}
      {/* Anneau de bronze doré */}
      <mesh position={[dir * (leafW - 0.28), 2.4, 0.12]} material={mat.gold}>
        <torusGeometry args={[0.13, 0.022, 8, 24]} />
      </mesh>
    </>
  )
  return (
    <group position={[0, 0, NAVE.front - 0.3]}>
      <group ref={left} position={[-leafW, 0, 0]}>{leaf(1)}</group>
      <group ref={right} position={[leafW, 0, 0]}>{leaf(-1)}</group>
    </group>
  )
}

function Facade({ cfg }: { cfg: TierConfig }) {
  const { mat, tex } = useAssets()
  const doric = useMemo(() => doricColumn(8.4, cfg.fluteDetail), [cfg.fluteDetail])
  const pediment = useMemo(() => pedimentGeometry(16.2, 2.2, 0.9), [])
  const wreath = useMemo(() => laurelGeometry(0.55, 30), [])
  const triglyph = useMemo(() => new BoxGeometry(0.42, 0.62, 0.08), [])
  const tympanum = useMemo(() => {
    const m = mat.marble.clone()
    m.color = new Color('#c9bda8')
    return m
  }, [mat.marble])
  const frieze = useMemo(() => new MeshStandardMaterial({ map: tex.facade, roughness: 0.4, envMapIntensity: 0.8 }), [tex.facade])
  const facadePositions = useMemo(() => FACADE_X.map((x) => [x, 0, FACADE_Z] as [number, number, number]), [])
  const tri = FACADE_X.flatMap((x, i) => (i < FACADE_X.length - 1 ? [x, (x + FACADE_X[i + 1]) / 2] : [x])).filter((x) => Math.abs(x) > 2.9)
  return (
    <group>
      <ColumnRow geometry={doric} material={mat.column} positions={facadePositions} shadows={cfg.shadows} />
      {/* Architrave, frise, corniche */}
      <Block from={[-7.5, 8.4, FACADE_Z - 0.6]} to={[7.5, 9.0, FACADE_Z + 0.6]} material={mat.marble} />
      <Block from={[-7.5, 9.0, FACADE_Z - 0.55]} to={[7.5, 9.7, FACADE_Z + 0.55]} material={mat.marble} />
      <mesh position={[0, 9.35, FACADE_Z + 0.56]} material={frieze}>
        <planeGeometry args={[5.6, 0.7]} />
      </mesh>
      {tri.map((x) => (
        <mesh key={x} geometry={triglyph} position={[x, 9.35, FACADE_Z + 0.57]} material={tympanum} />
      ))}
      <Block from={[-8.2, 9.7, FACADE_Z - 0.8]} to={[8.2, 9.95, FACADE_Z + 0.8]} material={mat.marble} />
      {/* Fronton */}
      <mesh geometry={pediment} position={[0, 9.95, FACADE_Z + 0.2]} material={tympanum} />
      <mesh geometry={wreath} position={[0, 10.65, FACADE_Z + 0.66]} material={mat.gold} />
      {/* Corniches rampantes */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 4.05, 11.05, FACADE_Z + 0.55]} rotation={[0, 0, -s * Math.atan2(2.2, 8.1)]} material={mat.marble}>
          <boxGeometry args={[8.55, 0.26, 0.5]} />
        </mesh>
      ))}
      {/* Toit en tuiles de terre cuite */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 4.25, 11.05, (FACADE_Z + 0.4 + NAVE.back - 0.4) / 2]} rotation={[0, 0, -s * Math.atan2(2.2, 8.2)]}>
          <boxGeometry args={[8.9, 0.22, FACADE_Z + 0.4 - NAVE.back + 0.4]} />
          <meshStandardMaterial color="#6e3f2a" roughness={0.85} />
        </mesh>
      ))}
      {/* Plafond du portique */}
      <Block from={[-7.8, 8.4, NAVE.front + 0.4]} to={[7.8, 8.5, FACADE_Z + 0.5]} material={mat.ceiling} />
    </group>
  )
}

function Walls({ cfg }: { cfg: TierConfig }) {
  const { mat } = useAssets()
  const W = NAVE.halfWidth
  const front = NAVE.front
  return (
    <group>
      {/* Socle général (stylobate) et marches */}
      <Block from={[-9.4, -0.9, NAVE.back - 0.6]} to={[9.4, -0.01, 11.4]} material={mat.stone} />
      <Block from={[-9.4, -0.9, 11.4]} to={[9.4, -0.3, 11.85]} material={mat.stone} />
      <Block from={[-9.4, -0.9, 11.85]} to={[9.4, -0.6, 12.3]} material={mat.stone} />
      {/* Murs latéraux */}
      <Block from={[-W - 0.8, 0, NAVE.back]} to={[-W, 9.95, front + 0.4]} material={mat.wall} shadows={cfg.shadows} />
      <Block from={[W, 0, NAVE.back]} to={[W + 0.8, 9.95, front + 0.4]} material={mat.wall} shadows={cfg.shadows} />
      {/* Mur du fond */}
      <Block from={[-W, 0, NAVE.back - 0.6]} to={[W, 9.95, NAVE.back]} material={mat.wall} />
      {/* Mur de façade de la cella, percé de la porte */}
      {/* Marbre sombre : en retrait sous le portique, il fait ressortir les colonnes claires. */}
      <Block from={[-W, 0, front - 0.4]} to={[-DOOR.halfWidth, 9.95, front + 0.4]} material={mat.wall} />
      <Block from={[DOOR.halfWidth, 0, front - 0.4]} to={[W, 9.95, front + 0.4]} material={mat.wall} />
      <Block from={[-DOOR.halfWidth, DOOR.height, front - 0.4]} to={[DOOR.halfWidth, 9.95, front + 0.4]} material={mat.wall} />
      {/* Chambranle de bronze */}
      <Block from={[-DOOR.halfWidth - 0.18, 0, front + 0.4]} to={[-DOOR.halfWidth, DOOR.height + 0.18, front + 0.48]} material={mat.bronze} />
      <Block from={[DOOR.halfWidth, 0, front + 0.4]} to={[DOOR.halfWidth + 0.18, DOOR.height + 0.18, front + 0.48]} material={mat.bronze} />
      <Block from={[-DOOR.halfWidth - 0.18, DOOR.height, front + 0.4]} to={[DOOR.halfWidth + 0.18, DOOR.height + 0.18, front + 0.48]} material={mat.bronze} />
      {/* Plafond */}
      <Block from={[-W, NAVE.height, NAVE.back]} to={[W, NAVE.height + 0.1, front]} material={mat.ceiling} />
    </group>
  )
}

/** Nef : colonnes ioniques, architraves, frises gravées, poutres du plafond, fenêtres. */
function Nave({ cfg }: { cfg: TierConfig }) {
  const { mat, tex } = useAssets()
  const ionic = useMemo(() => ionicColumn(7.0, cfg.fluteDetail), [cfg.fluteDetail])
  const beam = useMemo(() => new BoxGeometry(NAVE.halfWidth * 2, 0.45, 0.4), [])
  const beams = useRef<InstancedMesh>(null)
  const beamZ = useMemo(() => Array.from({ length: 13 }, (_, i) => NAVE.front - 2 - i * 4), [])
  useLayoutEffect(() => {
    const m = new Matrix4()
    beamZ.forEach((z, i) => beams.current!.setMatrixAt(i, m.makeTranslation(0, NAVE.height - 0.22, z)))
    beams.current!.instanceMatrix.needsUpdate = true
    beams.current!.computeBoundingSphere()
  }, [beamZ, beam, mat.ceiling])
  const friezeMats = useMemo(() => tex.friezes.map((map) => new MeshStandardMaterial({ map, roughness: 0.45, envMapIntensity: 0.6 })), [tex.friezes])
  const positions = useMemo(() => COLUMN_Z.flatMap((z) => [[-COLUMN_X, 0, z], [COLUMN_X, 0, z]] as [number, number, number][]), [])
  const archFrom = COLUMN_Z[0] + 1.6
  const archTo = COLUMN_Z[COLUMN_Z.length - 1] - 1.6
  // Inscriptions au-dessus des architraves, face à la nef, en alternance.
  const plaques = [
    { side: -1, z: 0.5, i: 0 }, { side: 1, z: -7.5, i: 1 }, { side: -1, z: -15.5, i: 2 }, { side: 1, z: -23.5, i: 3 },
    { side: -1, z: -31.5, i: 1 }, { side: 1, z: 0.5, i: 2 },
  ]
  return (
    <group>
      <ColumnRow geometry={ionic} material={mat.column} positions={positions} shadows={cfg.shadows} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Block from={[s * COLUMN_X - 0.42, 7.0, archTo]} to={[s * COLUMN_X + 0.42, 7.55, archFrom]} material={mat.marble} shadows={cfg.shadows} />
          <Block from={[s * COLUMN_X - 0.38, 7.55, archTo]} to={[s * COLUMN_X + 0.38, 8.25, archFrom]} material={mat.wallLight} />
          <Block from={[s * COLUMN_X - 0.48, 8.25, archTo]} to={[s * COLUMN_X + 0.48, 8.4, archFrom]} material={mat.marble} />
        </group>
      ))}
      {plaques.map((p, k) => (
        <mesh key={k} position={[p.side * (COLUMN_X - 0.385), 7.9, p.z]} rotation={[0, p.side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} material={friezeMats[p.i]}>
          <planeGeometry args={[5.2, 0.65]} />
        </mesh>
      ))}
      <instancedMesh ref={beams} args={[beam, mat.ceiling, beamZ.length]} />
      {/* Fenêtres hautes du mur gauche : la lumière du couchant entre par là. */}
      {WINDOW_Z.map((z) => (
        <mesh key={z} position={[-NAVE.halfWidth + 0.01, 8.2, z]} rotation={[0, Math.PI / 2, 0]} material={mat.window}>
          <planeGeometry args={[2.2, 1.5]} />
        </mesh>
      ))}
    </group>
  )
}

/** Plate-forme du sanctuaire, au fond de la nef. */
function Sanctuary() {
  const { mat } = useAssets()
  return (
    <group>
      <Block from={[-6.6, 0, NAVE.back]} to={[6.6, 0.45, -36.6]} material={mat.marble} />
      <Block from={[-6.0, 0, -36.6]} to={[6.0, 0.15, -36.1]} material={mat.marble} />
      <Block from={[-6.0, 0.15, -36.6]} to={[6.0, 0.3, -36.35]} material={mat.marble} />
    </group>
  )
}

export function Architecture({ cfg }: { cfg: TierConfig }) {
  return (
    <group>
      <Floor cfg={cfg} />
      <Walls cfg={cfg} />
      <Facade cfg={cfg} />
      <Doors />
      <Nave cfg={cfg} />
      <Sanctuary />
    </group>
  )
}
