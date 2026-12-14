/**
 * Textures procédurales, générées au démarrage.
 *
 * Aucune image à télécharger : le temple fonctionne hors ligne et ne pèse que
 * le code qui le décrit. Les pixels de marbre sont calculés dans un Web Worker
 * (voir noise.ts) ; le fil principal ne fait que les poser dans un <canvas> et
 * graver les inscriptions (qui ont besoin des polices de la page).
 *
 * Les inscriptions des frises sont de vraies maximes grecques antiques :
 *  - ΓΝΩΘΙ ΣΕΑΥΤΟΝ   « Connais-toi toi-même » (maxime gravée à Delphes)
 *  - ΜΗΔΕΝ ΑΓΑΝ      « Rien de trop » (maxime de Delphes)
 *  - ΧΑΛΕΠΑ ΤΑ ΚΑΛΑ  « Les belles choses sont difficiles » (proverbe cité par Platon)
 *  - ΑΙΕΝ ΑΡΙΣΤΕΥΕΙΝ « Toujours être le meilleur » (Homère, Iliade VI, 208)
 *  - ΑΡΕΤΗ           « L'excellence »
 */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { runJob, type MarbleOptions, type PixelJob } from './noise'

export const INSCRIPTIONS = ['ΓΝΩΘΙ ΣΕΑΥΤΟΝ', 'ΜΗΔΕΝ ΑΓΑΝ', 'ΧΑΛΕΠΑ ΤΑ ΚΑΛΑ', 'ΑΙΕΝ ΑΡΙΣΤΕΥΕΙΝ'] as const

// ---------------------------------------------------------------------------
// Calcul des pixels (Worker, avec repli sur le fil principal)
// ---------------------------------------------------------------------------

let worker: Worker | null | undefined
let nextId = 1
const pending = new Map<number, (p: Uint8ClampedArray<ArrayBuffer>) => void>()

function getWorker(): Worker | null {
  if (worker !== undefined) return worker
  try {
    worker = new Worker(new URL('./pixels.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ id: number; pixels: Uint8ClampedArray<ArrayBuffer> }>) => {
      pending.get(e.data.id)?.(e.data.pixels)
      pending.delete(e.data.id)
    }
    worker.onerror = () => {
      // Worker indisponible : on termine les tâches en attente sur le fil principal.
      worker = null
    }
  } catch {
    worker = null
  }
  return worker
}

function pixels(job: PixelJob): Promise<Uint8ClampedArray<ArrayBuffer>> {
  const w = getWorker()
  if (!w) return new Promise((r) => setTimeout(() => r(runJob(job)), 0))
  const id = nextId++
  return new Promise((resolve) => {
    pending.set(id, resolve)
    w.postMessage({ id, job })
  })
}

/** Libère le worker une fois toutes les textures créées. */
export function releaseWorker() {
  if (worker && pending.size === 0) {
    worker.terminate()
    worker = undefined
  }
}

// ---------------------------------------------------------------------------
// Outils canvas
// ---------------------------------------------------------------------------

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

async function paint(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, opts: MarbleOptions) {
  const data = await pixels({ kind: 'marble', w, h, opts })
  ctx.putImageData(new ImageData(data, w, h), x, y)
}

function toTexture(c: HTMLCanvasElement, repeat = true): Texture {
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping
  return t
}

// ---------------------------------------------------------------------------
// Marbres
// ---------------------------------------------------------------------------

const WHITE: MarbleOptions = { base: '#eee8dc', vein: '#c4bbae', bands: 3, turbulence: 5.5, sharpness: 6, seed: 7, cloud: 0.06 }
const DARK: MarbleOptions = { base: '#2e2721', vein: '#4d4034', bands: 2, turbulence: 6, sharpness: 6, seed: 21, cloud: 0.2 }

/** Marbre blanc veiné (colonnes, statues, murs clairs). */
export async function whiteMarble(size: number): Promise<Texture> {
  const c = canvas(size, size)
  await paint(c.getContext('2d')!, 0, 0, size, size, WHITE)
  return toTexture(c)
}

/** Marbre sombre (murs de la nef, socles). */
export async function darkMarble(size: number): Promise<Texture> {
  const c = canvas(size, size)
  await paint(c.getContext('2d')!, 0, 0, size, size, DARK)
  return toTexture(c)
}

/**
 * Dallage du sol : grandes dalles alternées marbre clair / marbre sombre,
 * séparées par de fins joints. Une texture = 2 × 2 dalles.
 */
export async function floorSlabs(size: number): Promise<Texture> {
  const c = canvas(size, size)
  const ctx = c.getContext('2d')!
  const half = size / 2
  // Dalles sombres et polies, deux tons très proches : le sol doit refléter,
  // pas faire damier.
  const light: Omit<MarbleOptions, 'seed'> = { base: '#3a3129', vein: '#54453a', bands: 2, turbulence: 4.5, sharpness: 5, cloud: 0.22 }
  const dark: Omit<MarbleOptions, 'seed'> = { base: '#2b241f', vein: '#463a30', bands: 2, turbulence: 5, sharpness: 5, cloud: 0.22 }
  await Promise.all([
    paint(ctx, 0, 0, half, half, { ...light, seed: 3 }),
    paint(ctx, half, 0, half, half, { ...dark, seed: 5 }),
    paint(ctx, 0, half, half, half, { ...dark, seed: 9 }),
    paint(ctx, half, half, half, half, { ...light, seed: 11 }),
  ])
  ctx.strokeStyle = 'rgba(150, 118, 70, 0.55)'
  ctx.lineWidth = Math.max(1.5, size / 500)
  for (const p of [0, half, size]) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke()
  }
  return toTexture(c)
}

/** Sable de la palestre. */
export async function sand(size: number): Promise<Texture> {
  const c = canvas(size, size)
  const data = await pixels({ kind: 'sand', size })
  c.getContext('2d')!.putImageData(new ImageData(data, size, size), 0, 0)
  return toTexture(c)
}

// ---------------------------------------------------------------------------
// Gravures
// ---------------------------------------------------------------------------

/** Frise de méandres (la « grecque ») sur une bande. */
function meander(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, color: string) {
  const u = h / 5
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = u * 0.7
  ctx.lineCap = 'square'
  ctx.beginPath()
  const pts: [number, number][] = [[0, 5], [0, 0], [4, 0], [4, 3], [2, 3], [2, 2]]
  for (let x = x0; x < x0 + w; x += u * 5) {
    pts.forEach(([px, py], i) => {
      const X = x + px * u + u * 0.5
      const Y = y0 + py * u * 0.8 + u * 0.5
      if (i === 0) ctx.moveTo(X, Y)
      else ctx.lineTo(X, Y)
    })
    ctx.moveTo(x + u * 0.5, y0 + 5 * u * 0.8 + u * 0.5)
    ctx.lineTo(x + u * 5.5, y0 + 5 * u * 0.8 + u * 0.5)
  }
  ctx.stroke()
  ctx.restore()
}

/** Texte « gravé » : creux sombre + arête claire en dessous (ou dorure). */
function engrave(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, gilded: boolean) {
  ctx.save()
  ctx.font = `600 ${size}px Cinzel, 'EB Garamond', Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ;(ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${Math.round(size * 0.22)}px`
  ctx.fillStyle = gilded ? 'rgba(255, 236, 190, 0.55)' : 'rgba(255, 250, 240, 0.35)'
  ctx.fillText(text, x, y + size * 0.045)
  ctx.fillStyle = gilded ? '#b8892f' : 'rgba(58, 48, 38, 0.9)'
  ctx.fillText(text, x, y)
  if (gilded) {
    const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2)
    g.addColorStop(0, '#f6dc9c')
    g.addColorStop(0.5, '#d4af63')
    g.addColorStop(1, '#8e6a2a')
    ctx.fillStyle = g
    ctx.fillText(text, x, y - size * 0.02)
  }
  ctx.restore()
}

/**
 * Bande de frise : marbre, méandres en haut et en bas, inscription au centre.
 * Utilisée pour l'architrave de la façade (dorée) et les murs de la nef.
 */
export async function friezeTexture(text: string, opts: { width?: number; dark?: boolean; gilded?: boolean } = {}): Promise<Texture> {
  const w = opts.width ?? 1024
  const h = Math.round(w / 8)
  const c = canvas(w, h)
  const ctx = c.getContext('2d')!
  await paint(ctx, 0, 0, w, h, opts.dark
    ? { base: '#3a3128', vein: '#8a7559', bands: 6, turbulence: 6, sharpness: 14, seed: 31, cloud: 0.12 }
    : { base: '#e4dccd', vein: '#a39887', bands: 6, turbulence: 5, sharpness: 10, seed: 17, cloud: 0.05 })
  const band = h * 0.16
  const line = opts.dark ? 'rgba(212, 175, 99, 0.75)' : 'rgba(120, 100, 76, 0.65)'
  meander(ctx, 0, h * 0.04, w, band, line)
  meander(ctx, 0, h - band - h * 0.04, w, band, line)
  engrave(ctx, text, w / 2, h / 2 + h * 0.02, h * 0.36, !!opts.gilded)
  return toTexture(c, false)
}

/** Plaque de socle (nom gravé). */
export async function plaqueTexture(text: string): Promise<Texture> {
  const w = 512, h = 192
  const c = canvas(w, h)
  const ctx = c.getContext('2d')!
  await paint(ctx, 0, 0, w, h, { base: '#e7e0d3', vein: '#a59a8a', bands: 3, turbulence: 5, sharpness: 10, seed: 51, cloud: 0.05 })
  ctx.strokeStyle = 'rgba(110, 92, 70, 0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, w - 28, h - 28)
  engrave(ctx, text, w / 2, h / 2 + 4, 64, false)
  return toTexture(c, false)
}

/** Halo doux (tache de lumière au sol, lueurs). */
export function glowTexture(): Texture {
  const size = 128
  const c = canvas(size, size)
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** Les polices doivent être chargées avant de graver les inscriptions. */
export async function fontsReady(): Promise<void> {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('600 64px Cinzel', 'AB'),
        document.fonts.load("600 64px 'EB Garamond'", 'ΑΡΕΤΗ'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ])
  } catch {
    /* police de secours */
  }
}
