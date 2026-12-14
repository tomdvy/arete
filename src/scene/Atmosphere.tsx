/**
 * Lumière et atmosphère : ciel de fin d'après-midi, soleil rasant sur la
 * façade, lumière dorée qui tombe des fenêtres hautes en rayons visibles,
 * poussière en suspension, reflets d'environnement pour le bronze et l'or.
 */
import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, DirectionalLight, Fog, Matrix4, MeshBasicMaterial, Object3D, Vector3 } from 'three'
import { useThree } from '@react-three/fiber'
import { NAVE, WINDOW_Z } from './Architecture'
import { useAssets } from './assets'
import type { TierConfig } from './quality'
import { rayMaterial, skyMaterial } from './shaders'
import { glowTexture } from './textures'
import { Particles } from './Particles'

function Sky() {
  const material = useMemo(() => skyMaterial(), [])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh material={material} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[300, 32, 16]} />
    </mesh>
  )
}

/** Esplanade dallée, cyprès et collines lointaines (vus depuis le parvis). */
function Landscape() {
  const { mat } = useAssets()
  const cypresses: [number, number, number][] = [
    [-13, 0, 16], [-15.5, 0, 10], [-17, 0, 22], [13.5, 0, 15], [16, 0, 9], [18, 0, 21], [-21, 0, 4], [22, 0, 3],
  ]
  const hills: { p: [number, number, number]; s: [number, number, number] }[] = [
    { p: [-90, -8, -150], s: [90, 30, 40] },
    { p: [60, -10, -170], s: [110, 34, 40] },
    { p: [-10, -14, -210], s: [140, 40, 40] },
  ]
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]} material={mat.ground} receiveShadow>
        <circleGeometry args={[240, 48]} />
      </mesh>
      {cypresses.map((p, i) => (
        <group key={i} position={p} scale={0.85 + (i % 3) * 0.15}>
          <mesh position={[0, 3.6, 0]}>
            <coneGeometry args={[0.85, 7.2, 10]} />
            <meshStandardMaterial color="#1d2a1a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.7, 0]} scale={[1, 1.4, 1]}>
            <sphereGeometry args={[0.8, 10, 8]} />
            <meshStandardMaterial color="#1a2617" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {hills.map((h, i) => (
        <mesh key={i} position={h.p} scale={h.s}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshStandardMaterial color="#3a2b2a" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/** Taches de lumière chaude là où les rayons touchent le sol. */
function LightPools() {
  const material = useMemo(() => new MeshBasicMaterial({
    map: glowTexture(), color: '#ffb766', transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false, toneMapped: false,
  }), [])
  useEffect(() => () => { material.map?.dispose(); material.dispose() }, [material])
  return (
    <group>
      {WINDOW_Z.map((z) => (
        <mesh key={z} material={material} rotation={[-Math.PI / 2, 0, 0]} position={[2.4, 0.012, z + 0.8]} renderOrder={1}>
          <planeGeometry args={[4.4, 2.8]} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Un rayon = deux plans croisés le long de la direction de la lumière : l'un
 * face à la nef, l'autre dans l'épaisseur de la fenêtre. Le shader estompe
 * chaque plan vu par la tranche.
 */
function Rays() {
  const material = useMemo(() => rayMaterial('#ffc983'), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }) => { material.uniforms.uTime.value = clock.elapsedTime })
  const rays = useMemo(() => {
    const dir = new Vector3(0.78, -0.62, 0.06).normalize() // de la fenêtre vers le sol
    const up = dir.clone().negate() // l'axe local +y pointe vers la fenêtre (uv.y = 1)
    const length = 8.2 / 0.62
    const out: Matrix4[] = []
    for (const z of WINDOW_Z) {
      const start = new Vector3(-NAVE.halfWidth + 0.05, 8.2, z)
      const mid = start.clone().addScaledVector(dir, length / 2)
      // Plan A : largeur selon z (épaisseur de la fenêtre).
      const xA = new Vector3(0, 0, 1)
      const zA = new Vector3().crossVectors(xA, up).normalize()
      out.push(new Matrix4().makeBasis(xA.clone().multiplyScalar(2.1), up.clone().multiplyScalar(length), zA).setPosition(mid))
      // Plan B : face à la nef.
      const zB = new Vector3(0, 0, 1)
      const xB = new Vector3().crossVectors(up, zB).normalize()
      out.push(new Matrix4().makeBasis(xB.multiplyScalar(1.5), up.clone().multiplyScalar(length), zB).setPosition(mid))
    }
    return out
  }, [])
  return (
    <group>
      {rays.map((m, i) => (
        <mesh key={i} matrixAutoUpdate={false} matrix={m} material={material} renderOrder={2}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  )
}

/** Lumière des fenêtres : directionnelle, projette les ombres des colonnes (qualité haute). */
function WindowLight({ shadows }: { shadows: boolean }) {
  const light = useRef<DirectionalLight>(null)
  const target = useMemo(() => new Object3D(), [])
  useLayoutEffect(() => {
    target.position.set(6, 0, -17)
    target.updateMatrixWorld()
    if (light.current) light.current.target = target
  }, [target])
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        position={[-14, 15, -18]}
        color="#ffc27a"
        intensity={2.3}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={60}
      />
    </>
  )
}

export function Atmosphere({ cfg }: { cfg: TierConfig }) {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    scene.fog = new Fog('#150d07', 16, 64)
    return () => { scene.fog = null }
  }, [scene])
  return (
    <>
      <Sky />
      <Landscape />
      <LightPools />
      <hemisphereLight args={['#ffd9a8', '#1c130b', 0.24]} />
      {/* Soleil rasant du couchant, venant de la gauche : il sculpte les cannelures. */}
      <directionalLight position={[-32, 20, 36]} color="#ffb067" intensity={2.6} />
      <WindowLight shadows={cfg.shadows} />
      <Rays />
      <Particles count={cfg.dust} scale={[14, 8.5, 46]} position={[0, 0.2, -17]} size={2.6} color="#ffd9a0" opacity={0.6} drift={0.35} />
      {/* Environnement « studio » sans fichier HDRI : quelques sources lumineuses
          virtuelles suffisent à donner de beaux reflets au bronze et à l'or. */}
      <Environment resolution={64} frames={1} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={3} color="#ffc98a" position={[-8, 6, -10]} rotation-y={Math.PI / 2} scale={[30, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ff9a52" position={[8, 2, -10]} rotation-y={-Math.PI / 2} scale={[30, 2, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#b9c6e6" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[20, 40, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffd9a0" position={[0, 4, 20]} scale={6} />
      </Environment>
    </>
  )
}
