import { describe, expect, it } from 'vitest'
import { TIERS } from '../../core/xp'
import { CHAPTERS, chaptersUnlocked, peakRank } from '../story'

const tierAt = (rank: number) => TIERS.findIndex((t) => t.rankIndex === rank)
const elo = (now: number, seen: number[]) => ({
  tier: TIERS[tierAt(now)],
  steps: seen.map((r) => ({ after: { tierIndex: tierAt(r) } })),
}) as unknown as Parameters<typeof peakRank>[0]

describe('récit', () => {
  it('le premier chapitre est toujours ouvert', () => {
    expect(chaptersUnlocked(elo(0, []))).toBe(1)
  })

  it('un rang atteint débloque son chapitre pour de bon, même après une descente', () => {
    expect(peakRank(elo(1, [0, 1, 2, 1]))).toBe(2)
    expect(chaptersUnlocked(elo(1, [0, 1, 2, 1]))).toBe(3)
  })

  it('jamais plus de chapitres qu’il n’en existe, chacun avec 2 à 4 cases', () => {
    const top = Math.max(...TIERS.map((t) => t.rankIndex))
    expect(chaptersUnlocked(elo(top, []))).toBe(CHAPTERS.length)
    for (const c of CHAPTERS) {
      expect(c.panels.length).toBeGreaterThanOrEqual(2)
      expect(c.panels.length).toBeLessThanOrEqual(4)
    }
  })
})
