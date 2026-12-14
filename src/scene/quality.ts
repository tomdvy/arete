/**
 * Niveaux de qualité graphique et détection automatique.
 *
 * - high   : reflets temps réel du sol, ombres douces, profondeur de champ, bloom.
 * - medium : reflets basse résolution, bloom, pas d'ombres ni de profondeur de champ.
 * - low    : « version allégée » — sol brillant sans reflet calculé, aucun
 *            post-traitement, moins de particules. Pensée pour les téléphones
 *            modestes : l'interface reste fluide, le temple reste beau.
 *
 * La détection est volontairement prudente ; ensuite, en cours d'utilisation,
 * PerformanceMonitor descend d'un cran si le téléphone peine (jamais l'inverse,
 * pour éviter de clignoter entre deux niveaux).
 */
import type { Quality } from '../core/types'

export type Tier = 'high' | 'medium' | 'low'

export interface TierConfig {
  /** Plage de densité de pixels du canvas. */
  dpr: [number, number]
  reflector: number | null
  shadows: boolean
  bloom: boolean
  dof: boolean
  dust: number
  /** Segments par cannelure des colonnes. */
  fluteDetail: number
  braziersLit: number
  textureSize: number
}

export const TIERS: Record<Tier, TierConfig> = {
  high: { dpr: [1, 1.75], reflector: 512, shadows: true, bloom: true, dof: true, dust: 420, fluteDetail: 6, braziersLit: 4, textureSize: 1024 },
  medium: { dpr: [1, 1.4], reflector: 256, shadows: false, bloom: true, dof: false, dust: 260, fluteDetail: 4, braziersLit: 4, textureSize: 512 },
  low: { dpr: [0.8, 1], reflector: null, shadows: false, bloom: false, dof: false, dust: 120, fluteDetail: 2, braziersLit: 2, textureSize: 512 },
}

const WEAK_GPU = /(mali-[2-4]\d\d|mali-t|adreno \(tm\) [2-5]\d\d|adreno [2-5]\d\d|powervr|sgx|swiftshader|llvmpipe|softpipe|intel\(r\) hd graphics [2-5]\d{2,3}\b)/i

function gpuName(): string {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (!gl) return 'none'
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch {
    return 'none'
  }
}

/** WebGL est-il disponible ? Sinon, l'application affiche un fond peint. */
export function webglAvailable(): boolean {
  return gpuName() !== 'none'
}

export function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const memory = nav.deviceMemory ?? 4
  const cores = nav.hardwareConcurrency ?? 4
  const gpu = gpuName()
  const reducedData = window.matchMedia?.('(prefers-reduced-data: reduce)').matches

  if (gpu === 'none' || WEAK_GPU.test(gpu) || memory <= 2 || cores <= 2 || reducedData) return 'low'
  // iPhone / iPad : GPU Apple, mémoire non communiquée → les modèles récents
  // tiennent « high » ; le moniteur de performance corrige si besoin.
  if (/apple/i.test(gpu)) return 'high'
  if (memory <= 4 || cores <= 4) return 'medium'
  return 'high'
}

/** Niveau effectif à partir du réglage de l'utilisateur. */
export function resolveTier(setting: Quality): Tier {
  return setting === 'auto' ? detectTier() : setting
}

export function lowerTier(t: Tier): Tier {
  return t === 'high' ? 'medium' : 'low'
}
