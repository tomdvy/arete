/**
 * Le temple d'Arétè : scène 3D affichée derrière toute l'application.
 *
 * Chargée à la demande (React.lazy) pour que l'interface s'ouvre tout de suite.
 * La qualité s'adapte au téléphone (voir quality.ts) et peut être forcée dans
 * les réglages ; sans WebGL, un fond peint prend le relais.
 */
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { Canvas, useFrame } from '@react-three/fiber'
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Architecture } from './Architecture'
import { AssetsProvider } from './assets'
import { Atmosphere } from './Atmosphere'
import { CameraRig, focusPoint } from './CameraRig'
import { Pacer } from './Pacer'
import { Props } from './Props'
import { lowerTier, resolveTier, TIERS, webglAvailable, type Tier, type TierConfig } from './quality'
import { STATIONS } from './stations'

/** Post-traitement : halo des lumières, profondeur de champ, vignette, rendu filmique. */
function Effects({ cfg }: { cfg: TierConfig }) {
  const dof = useRef<DepthOfFieldEffect>(null)
  useFrame(() => {
    dof.current?.target?.copy(focusPoint)
  })
  const effects: ReactElement[] = [
    <Bloom key="bloom" mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.25} radius={0.7} />,
  ]
  if (cfg.dof) effects.push(<DepthOfField key="dof" ref={dof} target={[0, 0, 0]} worldFocusRange={9} bokehScale={1.3} />)
  effects.push(<Vignette key="vignette" offset={0.26} darkness={0.7} />)
  effects.push(<ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />)
  return (
    <EffectComposer multisampling={cfg.dof ? 2 : 0} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  )
}

/** Signale que la scène est prête après les premières images réellement dessinées. */
function ReadySignal() {
  const frames = useRef(0)
  const sent = useRef(false)
  useFrame(() => {
    if (sent.current) return
    if (++frames.current >= 3) {
      sent.current = true
      useUI.getState().setScene({ sceneReady: true, sceneProgress: 1 })
    }
  })
  return null
}

/** Fond peint de secours (pas de WebGL). */
function PaintedTemple() {
  useEffect(() => { useUI.getState().setScene({ sceneReady: true, sceneProgress: 1 }) }, [])
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(120% 70% at 50% 12%, #6b4f2a 0%, #2a1e12 45%, #0b0a09 80%)',
      }}
    />
  )
}

export default function TempleScene() {
  const quality = useStore((s) => s.data.settings.quality)
  const [webgl] = useState(webglAvailable)
  const [tier, setTier] = useState<Tier>(() => resolveTier(quality))
  // Réglage de qualité changé : on recalcule le niveau pendant le rendu
  // (motif React « état dérivé d'une prop », sans effet en cascade).
  const [forQuality, setForQuality] = useState(quality)
  if (forQuality !== quality) {
    setForQuality(quality)
    setTier(resolveTier(quality))
  }
  const cfg = useMemo<TierConfig>(() => {
    const base = TIERS[tier]
    if (!import.meta.env.DEV) return base
    // Diagnostic (développement) : ?dof=0&shadows=0&bloom=0&reflector=0 désactivent un effet.
    const q = new URLSearchParams(location.search)
    const off = (k: string) => q.get(k) === '0'
    return { ...base, dof: base.dof && !off('dof'), shadows: base.shadows && !off('shadows'), bloom: base.bloom && !off('bloom'), reflector: off('reflector') ? null : base.reflector }
  }, [tier])

  // Le moniteur de fluidité ne descend que si le réglage est « auto ».
  const onSlow = useCallback(() => {
    if (useStore.getState().data.settings.quality !== 'auto') return
    setTier((t) => {
      const next = lowerTier(t)
      if (next !== t) console.info(`Arétè — qualité graphique abaissée : ${t} → ${next}`)
      return next
    })
  }, [])

  const onProgress = useCallback((p: number) => {
    // Les textures représentent 85 % du chargement de la scène ; le reste = premières images.
    useUI.getState().setScene({ sceneProgress: p * 0.85 })
  }, [])

  if (!webgl) return <PaintedTemple />

  const start = STATIONS[0]
  return (
    <Canvas
      key={tier /* un nouveau niveau = un nouveau contexte, propre */}
      frameloop="demand"
      dpr={cfg.dpr}
      shadows={cfg.shadows ? 'percentage' : false}
      gl={{
        antialias: !cfg.bloom,
        powerPreference: 'high-performance',
        stencil: false,
        // Captures d'écran automatisées (développement uniquement).
        preserveDrawingBuffer: import.meta.env.DEV && location.search.includes('capture'),
      }}
      camera={{ position: start.position, fov: 60, near: 0.1, far: 700 }}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#0b0a09']} />
      <AssetsProvider cfg={cfg} onProgress={onProgress}>
        <Atmosphere cfg={cfg} />
        <Architecture cfg={cfg} />
        <Props cfg={cfg} />
        <ReadySignal />
      </AssetsProvider>
      <CameraRig />
      <Pacer onSlow={onSlow} />
      {cfg.bloom && <Effects cfg={cfg} />}
    </Canvas>
  )
}
