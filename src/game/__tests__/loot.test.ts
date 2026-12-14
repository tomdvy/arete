import { describe, expect, it } from 'vitest'
import { fresh, sets, workout } from '../../core/__tests__/helpers'
import type { SetLog } from '../../core/types'
import { combo } from '../combo'
import { CHEST_POOL, ITEMS, RARITY_RANK } from '../items'
import { allChests, baseRarity, matchChests, PITY_AFTER, rollChests, type Chest } from '../loot'
import { bloodMoonOf } from '../moon'
import { challengeOf, CHALLENGE_CHANCE, evaluateObjectives, objectiveIds } from '../objectives'

const timed = (start: number, gapSec: number, weightKg: number, ...reps: number[]): SetLog[] =>
  reps.map((r, i) => ({ weightKg, reps: r, at: start + i * gapSec * 1000 }))

describe('combo', () => {
  it('monte avec les séries dans les temps et la fourchette, retombe sinon', () => {
    const t0 = 1_000_000
    const c = combo({ busy: false, exercises: [{ exerciseId: 'squat', sets: timed(t0, 200, 80, 8, 7, 6) }] })
    expect(c.max).toBe(3)
    // Repos trop long (> 180 s prévus + 120 s de marge) : le combo repart à 1.
    const slow = combo({ busy: false, exercises: [{ exerciseId: 'squat', sets: timed(t0, 400, 80, 8, 8, 8) }] })
    expect(slow.max).toBe(1)
    // Sous le minimum de reps (6) : combo à 0.
    const low = combo({ busy: false, exercises: [{ exerciseId: 'squat', sets: timed(t0, 100, 80, 8, 4, 8) }] })
    expect(low.timeline.map((x) => x.combo)).toEqual([1, 0, 1])
  })

  it('un repos plus court ne rapporte pas plus qu’un repos normal', () => {
    const fast = combo({ busy: false, exercises: [{ exerciseId: 'squat', sets: timed(0, 30, 80, 8, 8, 8) }] })
    const normal = combo({ busy: false, exercises: [{ exerciseId: 'squat', sets: timed(0, 180, 80, 8, 8, 8) }] })
    expect(fast.max).toBe(normal.max)
  })

  it('ignore les séries sans horodatage (anciennes séances)', () => {
    expect(combo({ busy: false, exercises: [{ exerciseId: 'squat', sets: sets(80, 8, 8) }] }).max).toBe(0)
  })
})

describe('coffres', () => {
  it('un coffre par match, tiré de façon déterministe', () => {
    const d = fresh()
    d.workouts = [workout('2027-01-05'), workout('2027-01-07')]
    const a = allChests(d)
    const b = allChests(structuredClone(d))
    expect(a.filter((c) => c.source === 'match')).toHaveLength(2)
    expect(a.map((c) => [c.rarity, c.item?.id])).toEqual(b.map((c) => [c.rarity, c.item?.id]))
  })

  it('la rareté de base suit à peu près 62 / 26 / 9 / 3 %', () => {
    const n = 4000
    const count = { commun: 0, rare: 0, epique: 0, legendaire: 0 }
    for (let i = 0; i < n; i++) count[baseRarity(`t${i}`)]++
    expect(count.commun / n).toBeGreaterThan(0.57)
    expect(count.commun / n).toBeLessThan(0.67)
    expect(count.legendaire / n).toBeGreaterThan(0.01)
    expect(count.legendaire / n).toBeLessThan(0.05)
  })

  it('jamais de doublon tant que la collection n’est pas complète', () => {
    const chests: Chest[] = Array.from({ length: CHEST_POOL.length + 5 }, (_, i) => ({ id: `c${i}`, date: '2027-01-01', at: i, source: 'match', floor: 'commun', reasons: [] }))
    const rolls = rollChests(chests)
    const ids = rolls.map((r) => r.item?.id).filter(Boolean)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(CHEST_POOL.length)
    expect(rolls.at(-1)!.item).toBeNull()
  })

  it('pitié : jamais plus de 7 coffres d’affilée sans épique', () => {
    const chests: Chest[] = Array.from({ length: 60 }, (_, i) => ({ id: `p${i}`, date: '2027-01-01', at: i, source: 'match', floor: 'commun', reasons: [] }))
    let run = 0
    for (const r of rollChests(chests)) {
      run = RARITY_RANK[r.rarity] >= RARITY_RANK.epique ? 0 : run + 1
      expect(run).toBeLessThanOrEqual(PITY_AFTER)
    }
  })

  it('les planchers ne font que monter la rareté', () => {
    const rolls = rollChests([{ id: 'x', date: '2027-01-01', at: 0, source: 'boss', floor: 'legendaire', reasons: [] }])
    expect(rolls[0].rarity).toBe('legendaire')
  })

  it('Lune de sang : un jour de match habituel par mois, deux coffres ce soir-là', () => {
    const d = fresh()
    const moon = bloodMoonOf('2027-01-15', d.profile)!
    expect(d.profile.defaultDays).toContain((new Date(moon + 'T12:00').getDay() + 6) % 7)
    d.workouts = [workout(moon)]
    expect(matchChests(d).map((c) => c.source)).toEqual(['match', 'lune'])
  })

  it('tous les objets du catalogue ont un identifiant unique', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
  })
})

describe('mini-objectifs et défi surprise', () => {
  it('« match complet » est toujours proposé, avec deux autres objectifs', () => {
    const d = fresh()
    const ids = objectiveIds(d, { date: '2027-01-05', type: 'A', busy: false })
    expect(ids[0]).toBe('complete')
    expect(new Set(ids).size).toBe(3)
    // Sans historique, « battre ta dernière perf » n'est pas proposé.
    expect(ids).not.toContain('beat2')
  })

  it('match complet : toutes les séries prévues de la semaine', () => {
    const d = fresh()
    const w = workout('2027-01-05', 'A', { squat: sets(60, 8, 8, 8) })
    const o = evaluateObjectives(d, w).find((x) => x.id === 'complete')!
    expect(o.done).toBe(false)
    expect(o.progress[0]).toBe(3)
  })

  it('le défi tombe un jour de match sur trois environ, et seulement un jour de match', () => {
    const d = fresh()
    let days = 0
    let hits = 0
    for (let i = 0; i < 365; i++) {
      const date = new Date(2027, 0, 1 + i)
      const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const c = challengeOf(d, iso)
      const matchDay = d.profile.defaultDays.includes((date.getDay() + 6) % 7)
      if (!matchDay) expect(c).toBeNull()
      else {
        days++
        if (c) hits++
      }
    }
    expect(hits / days).toBeGreaterThan(CHALLENGE_CHANCE - 0.1)
    expect(hits / days).toBeLessThan(CHALLENGE_CHANCE + 0.1)
  })
})
