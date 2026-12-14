/**
 * Calcul pur des pixels de marbre et de sable (aucune dépendance au DOM) :
 * exécuté dans un Web Worker pour ne jamais bloquer l'interface.
 */

/** Générateur pseudo-aléatoire déterministe (le temple est le même à chaque visite). */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Bruit de valeur 2D périodique (la texture se répète sans couture). */
function makeNoise(seed: number, period: number) {
  const r = rng(seed)
  const grid = new Float32Array(period * period).map(() => r())
  const at = (x: number, y: number) => grid[((y % period + period) % period) * period + ((x % period + period) % period)]
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const xf = x - xi, yf = y - yi
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
}

function fbm(noise: (x: number, y: number) => number, x: number, y: number, octaves: number) {
  let value = 0, amp = 0.5, freq = 1, norm = 0
  for (let i = 0; i < octaves; i++) {
    value += amp * noise(x * freq, y * freq)
    norm += amp
    amp *= 0.5
    freq *= 2
  }
  return value / norm
}

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]

export interface MarbleOptions {
  base: string
  vein: string
  /** Nombre de bandes de veines sur la texture. */
  bands: number
  turbulence: number
  /** Netteté des veines : plus c'est grand, plus elles sont fines. */
  sharpness: number
  seed: number
  /** Légères taches (pour un marbre moins « parfait »). */
  cloud?: number
}

/** Marbre : formule classique sin(x + turbulence fractale). */
export function marblePixels(w: number, h: number, o: MarbleOptions): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(w * h * 4)
  const period = 8
  const noise = makeNoise(o.seed, period)
  const base = hex(o.base), vein = hex(o.vein)
  const freq = (o.bands / period) * Math.PI
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x / w) * period, v = (y / h) * period
      const turb = fbm(noise, u, v, 5)
      const s = Math.abs(Math.sin((u + v * 0.6) * freq + turb * o.turbulence))
      const k = Math.min(1, Math.pow(1 - s, o.sharpness) * 0.85)
      const cloud = o.cloud ? (fbm(noise, u * 0.5 + 3.1, v * 0.5 + 7.7, 3) - 0.5) * o.cloud : 0
      const i = (y * w + x) * 4
      out[i] = base[0] * (1 + cloud) + (vein[0] - base[0]) * k
      out[i + 1] = base[1] * (1 + cloud) + (vein[1] - base[1]) * k
      out[i + 2] = base[2] * (1 + cloud) + (vein[2] - base[2]) * k
      out[i + 3] = 255
    }
  }
  return out
}

/** Sable fin et irrégulier. */
export function sandPixels(size: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * size * 4)
  const noise = makeNoise(42, 16)
  const r = rng(4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(noise, (x / size) * 16, (y / size) * 16, 4)
      const grain = (r() - 0.5) * 26
      const i = (y * size + x) * 4
      out[i] = 176 + n * 40 + grain
      out[i + 1] = 140 + n * 34 + grain
      out[i + 2] = 96 + n * 24 + grain
      out[i + 3] = 255
    }
  }
  return out
}

export type PixelJob =
  | { kind: 'marble'; w: number; h: number; opts: MarbleOptions }
  | { kind: 'sand'; size: number }

export function runJob(job: PixelJob): Uint8ClampedArray<ArrayBuffer> {
  return job.kind === 'marble' ? marblePixels(job.w, job.h, job.opts) : sandPixels(job.size)
}
