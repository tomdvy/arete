/**
 * Retour sensoriel : sons courts et vibrations.
 *
 * Les sons sont SYNTHÉTISÉS avec la Web Audio API (aucun fichier à charger),
 * dans un style « HUD » : clics secs, carrés et sinus filtrés, très courts.
 * - tick : clic d'interface ;
 * - done / rest / victory : série validée, fin de repos, match gagné ;
 * - gain / division / promotion : PR qui monte, division, nouveau rang ;
 * - loss / demotion : PR perdus (son grave, bref, jamais agressif) ;
 * - shield, flip, seal, record : bouclier, carte retournée, quêtes, record.
 *
 * Tous respectent le réglage « Son ». Les vibrations n'existent pas sur Mac :
 * elles sont ignorées sans erreur.
 */
import { useStore } from '../store/useStore'

let ctx: AudioContext | null = null
let master: GainNode | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.45
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const soundOn = () => useStore.getState().data.settings.sound
const hapticsOn = () => useStore.getState().data.settings.haptics

interface Tone {
  freq: number
  /** Fréquence d'arrivée (glissando), facultative. */
  to?: number
  when?: number
  dur?: number
  gain?: number
  type?: OscillatorType
  /** Filtre passe-bas (adoucit les ondes carrées). */
  cutoff?: number
}

/** Une note : attaque très courte, extinction exponentielle. */
function tone({ freq, to, when = 0, dur = 0.18, gain = 0.12, type = 'sine', cutoff }: Tone) {
  const c = audio()
  if (!c || !master) return
  const t = c.currentTime + when
  const o = c.createOscillator()
  const v = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.9)
  v.gain.setValueAtTime(0, t)
  v.gain.linearRampToValueAtTime(gain, t + 0.006)
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  let node: AudioNode = o
  if (cutoff) {
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = cutoff
    o.connect(f)
    node = f
  }
  node.connect(v).connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

/** Souffle filtré (impacts, éclats). */
function noise({ when = 0, dur = 0.3, gain = 0.1, freq = 2000, q = 0.8, sweepTo }: { when?: number; dur?: number; gain?: number; freq?: number; q?: number; sweepTo?: number }) {
  const c = audio()
  if (!c || !master) return
  const t = c.currentTime + when
  const len = Math.ceil(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.setValueAtTime(freq, t)
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur)
  f.Q.value = q
  const v = c.createGain()
  v.gain.setValueAtTime(gain, t)
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(v).connect(master)
  src.start(t)
  src.stop(t + dur)
}

/** N'exécute le son que si le réglage « Son » est actif. */
const guard = <A extends unknown[]>(fn: (...args: A) => void) => (...args: A) => {
  if (soundOn()) fn(...args)
}

export const sound = {
  /** Clic d'interface. */
  tick: guard(() => tone({ freq: 1400, to: 600, dur: 0.045, gain: 0.05, type: 'triangle' })),
  /** Série validée : deux bips montants. */
  done: guard(() => {
    tone({ freq: 880, dur: 0.09, gain: 0.08, type: 'square', cutoff: 2600 })
    tone({ freq: 1320, when: 0.07, dur: 0.14, gain: 0.08, type: 'square', cutoff: 2600 })
  }),
  /** Fin du repos : trois impulsions claires. */
  rest: guard(() => {
    for (let i = 0; i < 3; i++) tone({ freq: 1046, when: i * 0.16, dur: 0.12, gain: 0.12, type: 'triangle' })
    tone({ freq: 1568, when: 0.48, dur: 0.35, gain: 0.1 })
  }),
  /** Match gagné : arpège montant + impact. */
  victory: guard(() => {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, when: i * 0.08, dur: 0.5, gain: 0.1, type: 'square', cutoff: 3000 }))
    noise({ when: 0.32, dur: 0.5, gain: 0.08, freq: 3000, sweepTo: 600 })
    tone({ freq: 130, to: 65, when: 0.32, dur: 0.5, gain: 0.18 })
  }),
  /** Remplissage de la barre de PR : petit « charge-up ». */
  gain: guard(() => {
    tone({ freq: 440, to: 1320, dur: 0.32, gain: 0.06, type: 'sawtooth', cutoff: 1800 })
    tone({ freq: 1760, when: 0.3, dur: 0.16, gain: 0.07, type: 'triangle' })
  }),
  /** Nouvelle division : impact + accord. */
  division: guard(() => {
    tone({ freq: 160, to: 80, dur: 0.35, gain: 0.2 })
    noise({ dur: 0.25, gain: 0.07, freq: 4000, sweepTo: 1200 })
    ;[784, 1175, 1568].forEach((f) => tone({ freq: f, when: 0.05, dur: 0.6, gain: 0.06, type: 'triangle' }))
  }),
  /** Nouveau rang : montée de tension, éclat, accord large. */
  promotion: guard(() => {
    tone({ freq: 110, to: 440, dur: 1.1, gain: 0.07, type: 'sawtooth', cutoff: 900 })
    noise({ dur: 1.1, gain: 0.04, freq: 400, sweepTo: 5000, q: 2 })
    tone({ freq: 98, to: 49, when: 1.1, dur: 0.9, gain: 0.25 })
    noise({ when: 1.1, dur: 0.9, gain: 0.12, freq: 3500, sweepTo: 500 })
    ;[523.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => tone({ freq: f, when: 1.12 + i * 0.03, dur: 1.6, gain: 0.06, type: 'triangle' }))
  }),
  /** PR perdus : note basse descendante, courte. */
  loss: guard(() => {
    tone({ freq: 220, to: 110, dur: 0.45, gain: 0.12, type: 'triangle' })
    tone({ freq: 164.8, to: 82.4, when: 0.06, dur: 0.5, gain: 0.08, type: 'sine' })
  }),
  /** Rétrogradation : deux notes basses, sobres. */
  demotion: guard(() => {
    tone({ freq: 196, dur: 0.5, gain: 0.1, type: 'triangle' })
    tone({ freq: 146.8, when: 0.35, dur: 0.8, gain: 0.1, type: 'triangle' })
  }),
  /** Bouclier : « clang » métallique bref. */
  shield: guard(() => {
    ;[1200, 1810, 2650].forEach((f) => tone({ freq: f, dur: 0.6, gain: 0.04, type: 'sine' }))
    noise({ dur: 0.12, gain: 0.08, freq: 5000 })
  }),
  /** Carte retournée. */
  flip: guard(() => noise({ dur: 0.18, gain: 0.07, freq: 1800, sweepTo: 5000, q: 1.2 })),
  /** Quêtes du jour bouclées : sceau. */
  seal: guard(() => {
    tone({ freq: 90, to: 60, dur: 0.3, gain: 0.25 })
    ;[659.25, 987.77, 1318.5].forEach((f, i) => tone({ freq: f, when: 0.1 + i * 0.06, dur: 0.5, gain: 0.06, type: 'triangle' }))
  }),
  /** Nouveau record personnel. */
  record: guard(() => {
    ;[987.77, 1318.5, 1975.5].forEach((f, i) => tone({ freq: f, when: i * 0.06, dur: 0.35, gain: 0.07, type: 'square', cutoff: 4000 }))
  }),
  /** Flamme qui s'éteint. */
  fizzle: guard(() => noise({ dur: 0.7, gain: 0.08, freq: 1200, sweepTo: 200, q: 0.6 })),
  /** Coffre qui tremble : cliquetis de fer (plus long pour les grandes raretés). */
  rattle: guard((level: number = 0) => {
    const n = 4 + level * 3
    for (let i = 0; i < n; i++) noise({ when: i * 0.11, dur: 0.06, gain: 0.05 + level * 0.01, freq: 2200 + (i % 3) * 600, q: 3 })
    tone({ freq: 70, to: 90 + level * 40, dur: n * 0.11, gain: 0.08, type: 'sawtooth', cutoff: 400 })
  }),
  /** Coffre ouvert : de plus en plus large selon la rareté (0 → 3). */
  chest: guard((level: number = 0) => {
    tone({ freq: 120, to: 60, dur: 0.35, gain: 0.2 })
    noise({ dur: 0.4 + level * 0.15, gain: 0.08 + level * 0.02, freq: 2800, sweepTo: 600 })
    const chords = [[659.25, 987.77], [659.25, 830.61, 987.77], [523.25, 659.25, 783.99, 1046.5], [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568]]
    chords[level].forEach((f, i) => tone({ freq: f, when: 0.05 + i * 0.05, dur: 0.6 + level * 0.3, gain: 0.06, type: level >= 2 ? 'square' : 'triangle', cutoff: 3200 }))
  }),
  /** Coup d'entaille (boss). */
  slash: guard(() => {
    noise({ dur: 0.22, gain: 0.12, freq: 6000, sweepTo: 1500, q: 1.5 })
    tone({ freq: 220, to: 80, when: 0.05, dur: 0.25, gain: 0.12, type: 'triangle' })
  }),
  /** Combo qui monte (hauteur selon le combo). */
  combo: guard((n: number = 1) => {
    const f = 440 * Math.pow(2, Math.min(n, 12) / 12)
    tone({ freq: f, dur: 0.12, gain: 0.07, type: 'square', cutoff: 3000 })
    tone({ freq: f * 1.5, when: 0.06, dur: 0.14, gain: 0.05, type: 'triangle' })
  }),
  /** Tourne de page. */
  page: guard(() => noise({ dur: 0.25, gain: 0.05, freq: 900, sweepTo: 3500, q: 0.8 })),
}

// ---------------------------------------------------------------------------
// Vibrations (sans effet sur Mac, gardées pour la future version téléphone)
// ---------------------------------------------------------------------------

function vibrate(pattern: number | number[]) {
  if (!hapticsOn()) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* non supporté */
  }
}

export const haptic = {
  tap: () => vibrate(8),
  done: () => vibrate([14, 40, 22]),
  rest: () => vibrate([220, 110, 220, 110, 380]),
  victory: () => vibrate([30, 60, 30, 60, 120]),
}
