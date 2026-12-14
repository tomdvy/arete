/**
 * Vocabulaire « jeu classé » de l'interface : couleurs des rangs, raretés
 * des trophées, noms des modes de match, estimation des PR à gagner.
 * (La logique du classement reste dans core/elo.ts.)
 */
import type { BadgeFamily, BadgeTier } from '../core/badges'
import type { EloState } from '../core/elo'
import type { SessionType } from '../core/types'
import { RANKS, TIERS } from '../core/xp'
import type { IconName } from './Icon'

export const RANK_COLOR: Record<string, string> = {
  fer: '#8d96a6',
  bronze: '#cd8a55',
  argent: '#c8d3e0',
  or: '#f2b950',
  platine: '#3fd9c3',
  diamant: '#8f7cff',
  olympien: '#ff7a45',
  arete: '#fff1c9',
}

export const rankColor = (rankIndex: number) => RANK_COLOR[RANKS[rankIndex]?.id ?? 'fer']

/** Mélange une couleur hexadécimale avec du blanc (t > 0) ou du noir (t < 0). */
export function shade(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16)
  const target = t > 0 ? 255 : 0
  const k = Math.abs(t)
  const ch = (v: number) => Math.round(v + (target - v) * k)
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

/** Modes de match : la séance A et la séance B. */
export const MODE: Record<SessionType, { name: string; tagline: string }> = {
  A: { name: 'Force', tagline: 'Squat · haltères inclinés · tirage · soulevé jambes tendues' },
  B: { name: 'Volume', tagline: 'Presse · développé couché · rowing · ischios' },
}
export const modeLabel = (t: SessionType) => `${t} — ${MODE[t].name}`

// ---------------------------------------------------------------------------
// Trophées : rareté selon la matière du badge
// ---------------------------------------------------------------------------

export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire'

export const RARITY: Record<BadgeTier, Rarity> = { bronze: 'commun', argent: 'rare', or: 'epique', olympien: 'legendaire' }
export const RARITY_LABEL: Record<Rarity, string> = { commun: 'Commun', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire' }
export const RARITY_COLOR: Record<Rarity, string> = { commun: '#9aa6b8', rare: '#4ea8ff', epique: '#b56bff', legendaire: '#f2b950' }

export const FAMILY_ICON: Record<BadgeFamily, IconName> = { regularite: 'flame', force: 'dumbbell', corps: 'scale', handstand: 'handstand' }
export const FAMILY_LABEL: Record<BadgeFamily, string> = { regularite: 'Régularité', force: 'Force', corps: 'Corps', handstand: 'Équilibre' }

// ---------------------------------------------------------------------------
// PR : estimation d'un gain ou d'une perte en XP dans la division actuelle
// ---------------------------------------------------------------------------

/**
 * Points de rang que représenteraient `xp` points d'expérience dans la
 * division actuelle (arrondi, au moins 1 si xp ≠ 0). Sert aux messages
 * « +20 PR possibles ».
 */
export function prFor(state: EloState, xp: number): number {
  const tier = TIERS[state.current.tierIndex]
  const next = TIERS[state.current.tierIndex + 1]
  if (!next || xp === 0) return 0
  const v = Math.round((xp / (next.xp - tier.xp)) * 100)
  return v === 0 ? Math.sign(xp) : v
}

/** Jalons de la quête principale : 4 kg et 2 kg avant l'objectif, puis l'objectif (58, 60, 62). */
export function milestones(start: number, goal: number): number[] {
  return [goal - 4, goal - 2, goal].filter((m) => m > start)
}
