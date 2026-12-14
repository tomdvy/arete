/**
 * Préparation des animations : à partir des faits, on calcule ce qui n'a pas
 * encore été montré (gains et pertes de PR, promotions, rétrogradations) et
 * on le découpe en une file ordonnée d'animations.
 */
import type { WorkoutResult } from '../core/actions'
import { today } from '../core/dates'
import { ELO_RULES, eloState, pendingFrames, seenFrom, type EloFrame, type EloState } from '../core/elo'
import { TIERS, XP_RULES } from '../core/xp'
import { useStore } from '../store/useStore'
import type { Fx } from '../store/ui'
import { prFor } from '../ui/game'

export const rankOfTier = (tierIndex: number) => TIERS[tierIndex].rankIndex

/**
 * Lit les variations d'elo pas encore montrées et les marque comme vues.
 * La toute première fois (aucune mémoire), on initialise sans rien montrer :
 * pas de déluge d'animations pour l'historique déjà acquis.
 */
export function takeEloFrames(date = today()): EloFrame[] {
  const { data, apply } = useStore.getState()
  const state = eloState(data, date)
  const frames = data.eloSeen ? pendingFrames(state, data.eloSeen) : []
  if (!data.eloSeen || frames.length) {
    const seen = seenFrom(state, date)
    apply((d) => ({ ...d, eloSeen: seen }))
  }
  return frames
}

/** Petit gain du quotidien (quêtes, pesée, handstand) : pas de plein écran. */
export function isMinor(frames: EloFrame[]): boolean {
  return frames.every((f) => f.kind === 'rituals' && f.from.tierIndex === f.to.tierIndex)
}

/** Somme des variations affichées. */
export const netDelta = (frames: EloFrame[]) => frames.reduce((s, f) => s + f.delta, 0)

/**
 * Découpe la séquence : la barre de PR, puis un plein écran de promotion
 * (ou de rétrogradation) à chaque changement de rang, puis la suite.
 */
export function eloFx(frames: EloFrame[], streak: number, hint?: string): Fx[] {
  const out: Fx[] = []
  let chunk: EloFrame[] = []
  for (const f of frames) {
    chunk.push(f)
    const a = rankOfTier(f.from.tierIndex)
    const b = rankOfTier(f.to.tierIndex)
    if (a !== b) {
      out.push({ kind: 'elo', frames: chunk, streak })
      out.push(b > a
        ? { kind: 'promotion', fromTier: f.from.tierIndex, toTier: f.to.tierIndex }
        : { kind: 'demotion', fromTier: f.from.tierIndex, toTier: f.to.tierIndex })
      chunk = []
    }
  }
  if (chunk.length) out.push({ kind: 'elo', frames: chunk, streak, ...(hint ? { nextHint: hint } : {}) })
  return out
}

/** Fin de match : l'écran de victoire porte la barre de PR, puis promotion éventuelle et trophées. */
export function matchEndFx(result: WorkoutResult, frames: EloFrame[], streak: number): Fx[] {
  const seq = eloFx(frames, streak)
  const first = seq[0]
  const rest = first?.kind === 'elo' ? seq.slice(1) : seq
  const out: Fx[] = [{ kind: 'matchEnd', result, frames: first?.kind === 'elo' ? first.frames : [], streak }, ...rest]
  if (result.newBadges.length) out.push({ kind: 'badges', ids: result.newBadges })
  return out
}

/**
 * Message de relance après une perte : jamais d'humiliation, toujours la
 * prochaine occasion concrète et ce qu'elle rapporte.
 */
export function comebackHint(state: EloState, nextDate: string | null, nextLabel: string | null): string | undefined {
  if (!nextDate || !nextLabel) return undefined
  const back = state.missedThisWeek > 0 ? prFor(state, state.missedThisWeek * ELO_RULES.missedSession) : 0
  const win = prFor(state, XP_RULES.workout)
  return `Rattrape-toi : prochain match ${nextLabel} → +${back + win} PR possibles`
}
