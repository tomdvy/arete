/**
 * Retour sensoriel : vibrations et sons.
 *
 * Les sons sont SYNTHÉTISÉS avec la Web Audio API (aucun fichier à charger) :
 * - tick : petit clic de pierre pour les boutons ;
 * - done : deux notes claires (lyre) quand une série est validée ;
 * - rest : carillon de fin de repos ;
 * - victory : accord ascendant pour une séance terminée ;
 * - ambiance : bourdon grave + crépitement de brasero, très discret.
 *
 * Sur iPhone, la vibration n'est pas disponible depuis le web : on l'ignore sans erreur.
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
    master.gain.value = 0.5
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const soundOn = () => useStore.getState().data.settings.sound
const hapticsOn = () => useStore.getState().data.settings.haptics

/** Note de lyre : sinus + harmonique, attaque rapide, longue résonance. */
function pluck(freq: number, when: number, dur = 1.2, gain = 0.18) {
  const c = audio()
  if (!c || !master) return
  const t = c.currentTime + when
  for (const [mult, g] of [[1, 1], [2, 0.35], [3, 0.12]] as const) {
    const o = c.createOscillator()
    const v = c.createGain()
    o.type = 'sine'
    o.frequency.value = freq * mult
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(gain * g, t + 0.008)
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur / mult)
    o.connect(v).connect(master)
    o.start(t)
    o.stop(t + dur)
  }
}

export const sound = {
  tick() {
    if (!soundOn()) return
    const c = audio()
    if (!c || !master) return
    const t = c.currentTime
    const o = c.createOscillator()
    const v = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(900, t)
    o.frequency.exponentialRampToValueAtTime(320, t + 0.05)
    v.gain.setValueAtTime(0.06, t)
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
    o.connect(v).connect(master)
    o.start(t)
    o.stop(t + 0.07)
  },
  done() {
    if (!soundOn()) return
    pluck(659.25, 0, 0.9, 0.14) // mi
    pluck(987.77, 0.07, 1.1, 0.12) // si
  },
  rest() {
    if (!soundOn()) return
    pluck(783.99, 0, 1.6, 0.2)
    pluck(1046.5, 0.18, 1.8, 0.18)
    pluck(1567.98, 0.36, 2.2, 0.12)
  },
  victory() {
    if (!soundOn()) return
    // Mode dorien, comme une lyre : ré, la, ré, fa, la.
    ;[293.66, 440, 587.33, 698.46, 880].forEach((f, i) => pluck(f, i * 0.11, 2.6, 0.16))
  },
}

// ---------------------------------------------------------------------------
// Ambiance du temple
// ---------------------------------------------------------------------------

let ambience: { stop: () => void } | null = null

export function startAmbience() {
  if (ambience || !soundOn()) return
  const c = audio()
  if (!c || !master) return
  const out = c.createGain()
  out.gain.value = 0
  out.gain.linearRampToValueAtTime(0.5, c.currentTime + 3)
  out.connect(master)

  // Bourdon : deux sinus graves légèrement désaccordés (battement lent).
  const drones = [55, 82.41, 55.3].map((f) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.value = f
    g.gain.value = 0.035
    o.connect(g).connect(out)
    o.start()
    return o
  })

  // Crépitement du brasero : bruit filtré avec des impulsions aléatoires.
  const len = c.sampleRate * 2
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const crackle = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : 0
    data[i] = (Math.random() * 2 - 1) * 0.04 + crackle
  }
  const noise = c.createBufferSource()
  noise.buffer = buf
  noise.loop = true
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 1800
  bp.Q.value = 0.6
  const ng = c.createGain()
  ng.gain.value = 0.25
  noise.connect(bp).connect(ng).connect(out)
  noise.start()

  ambience = {
    stop() {
      const t = c.currentTime
      out.gain.cancelScheduledValues(t)
      out.gain.setValueAtTime(out.gain.value, t)
      out.gain.linearRampToValueAtTime(0, t + 0.8)
      setTimeout(() => {
        drones.forEach((o) => o.stop())
        noise.stop()
        out.disconnect()
      }, 900)
    },
  }
}

export function stopAmbience() {
  ambience?.stop()
  ambience = null
}

// ---------------------------------------------------------------------------
// Vibrations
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
