/**
 * Matériaux et textures partagés par toute la scène.
 *
 * Créés une seule fois (selon le niveau de qualité), puis distribués par un
 * contexte React. Partager les matériaux réduit les changements d'état du
 * GPU et la mémoire — essentiel sur téléphone.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Color, MeshStandardMaterial, RepeatWrapping, type Texture } from 'three'
import type { TierConfig } from './quality'
import { darkMarble, floorSlabs, fontsReady, friezeTexture, INSCRIPTIONS, plaqueTexture, releaseWorker, sand, whiteMarble } from './textures'

export interface TempleAssets {
  tex: {
    white: Texture
    dark: Texture
    floor: Texture
    sand: Texture
    facade: Texture
    friezes: Texture[]
    plaques: Record<'heracles' | 'palestre' | 'hero', Texture>
  }
  mat: {
    marble: MeshStandardMaterial
    column: MeshStandardMaterial
    statue: MeshStandardMaterial
    wall: MeshStandardMaterial
    wallLight: MeshStandardMaterial
    ceiling: MeshStandardMaterial
    stone: MeshStandardMaterial
    bronze: MeshStandardMaterial
    darkBronze: MeshStandardMaterial
    gold: MeshStandardMaterial
    silver: MeshStandardMaterial
    iron: MeshStandardMaterial
    ground: MeshStandardMaterial
    sand: MeshStandardMaterial
    window: MeshStandardMaterial
    ember: MeshStandardMaterial
  }
  /** Copie d'une texture avec une répétition propre (même image, autre échelle). */
  repeat: (t: Texture, x: number, y: number) => Texture
}

const Ctx = createContext<TempleAssets | null>(null)

export function useAssets(): TempleAssets {
  const a = useContext(Ctx)
  if (!a) throw new Error('useAssets doit être utilisé dans <AssetsProvider>')
  return a
}

/**
 * Construit toutes les textures (en parallèle, pixels calculés dans le worker)
 * puis les matériaux. `onProgress` reçoit une valeur de 0 à 1.
 */
async function build(cfg: TierConfig, onProgress: (p: number) => void): Promise<TempleAssets> {
  const size = cfg.textureSize
  await fontsReady()
  let done = 0
  const jobs = 5 + INSCRIPTIONS.length + 3
  const track = <T,>(p: Promise<T>) => p.then((v) => { onProgress(++done / jobs); return v })
  const [white, dark, floor, sandTex, facade, friezes, heracles, palestre, hero] = await Promise.all([
    track(whiteMarble(size)),
    track(darkMarble(size)),
    track(floorSlabs(cfg.textureSize >= 1024 ? 1024 : 512)),
    track(sand(256)),
    track(friezeTexture('ΑΡΕΤΗ', { gilded: true, width: 1024 })),
    Promise.all(INSCRIPTIONS.map((t) => track(friezeTexture(t, { dark: true, width: 1024 })))),
    track(plaqueTexture('ΗΡΑΚΛΗΣ')),
    track(plaqueTexture('ΠΑΛΑΙΣΤΡΑ')),
    track(plaqueTexture('ΑΡΕΤΗ')),
  ])
  releaseWorker()

  const repeat = (t: Texture, x: number, y: number) => {
    const c = t.clone()
    c.wrapS = c.wrapT = RepeatWrapping
    c.repeat.set(x, y)
    c.needsUpdate = true
    return c
  }
  const std = (p: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(p)
  const tex = { white, dark, floor, sand: sandTex, facade, friezes, plaques: { heracles, palestre, hero } }

  const mat = {
    marble: std({ map: white, roughness: 0.36, metalness: 0, envMapIntensity: 0.7 }),
    column: std({ map: repeat(white, 1, 3), roughness: 0.34, metalness: 0, color: new Color('#fbf6ee'), envMapIntensity: 0.7 }),
    statue: std({ map: repeat(white, 2, 2), roughness: 0.3, metalness: 0, color: new Color('#fffaf2'), envMapIntensity: 0.8 }),
    wall: std({ map: repeat(dark, 6, 1.2), roughness: 0.5, color: new Color('#c9b69c'), envMapIntensity: 0.45 }),
    wallLight: std({ map: repeat(white, 3, 1.5), roughness: 0.5, color: new Color('#e9dfcd'), envMapIntensity: 0.5 }),
    ceiling: std({ color: new Color('#2a1d13'), roughness: 0.85 }),
    stone: std({ map: repeat(white, 1, 1), color: new Color('#c9bba3'), roughness: 0.75 }),
    bronze: std({ color: new Color('#9a6a36'), metalness: 1, roughness: 0.34, envMapIntensity: 1.2 }),
    darkBronze: std({ color: new Color('#4b3420'), metalness: 1, roughness: 0.55, envMapIntensity: 0.8 }),
    gold: std({ color: new Color('#e0b55e'), metalness: 1, roughness: 0.22, envMapIntensity: 1.4 }),
    silver: std({ color: new Color('#d7dade'), metalness: 1, roughness: 0.26, envMapIntensity: 1.3 }),
    iron: std({ color: new Color('#3a3835'), metalness: 0.9, roughness: 0.4 }),
    ground: std({ map: repeat(white, 140, 140), color: new Color('#6f5f4c'), roughness: 0.95 }),
    sand: std({ map: repeat(tex.sand, 3, 3), roughness: 1 }),
    window: std({ color: new Color('#000000'), emissive: new Color('#ffb468'), emissiveIntensity: 2.2 }),
    ember: std({ color: new Color('#200a02'), emissive: new Color('#ff6a1c'), emissiveIntensity: 2.4, roughness: 1, toneMapped: false }),
  }
  return { tex, mat, repeat }
}

export function AssetsProvider({ cfg, children, onProgress }: { cfg: TierConfig; children: ReactNode; onProgress?: (p: number) => void }) {
  const [assets, setAssets] = useState<TempleAssets | null>(null)
  useEffect(() => {
    let alive = true
    let built: TempleAssets | null = null
    build(cfg, (p) => alive && onProgress?.(p)).then((a) => {
      built = a
      if (alive) setAssets(a)
    })
    // Libère la mémoire GPU quand le niveau de qualité change ou à la fermeture.
    return () => {
      alive = false
      if (!built) return
      Object.values(built.mat).forEach((m) => m.dispose())
      const t = built.tex
      ;[t.white, t.dark, t.floor, t.sand, t.facade, ...t.friezes, ...Object.values(t.plaques)].forEach((x) => x.dispose())
    }
  }, [cfg]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!assets) return null
  return <Ctx.Provider value={assets}>{children}</Ctx.Provider>
}
