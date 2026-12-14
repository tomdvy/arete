import { describe, expect, it } from 'vitest'
import { fresh, workout } from '../../core/__tests__/helpers'
import type { ActiveWorkout } from '../../core/types'
import { inventory } from '../inventory'
import { STARTER_IDS } from '../items'
import { activeAsMatch, objectivesOf } from '../objectives'

describe('coffres et objectifs côté interface', () => {
  it('le match en cours ne compte que les séries validées', () => {
    const a: ActiveWorkout = {
      type: 'A', busy: false, startedAt: 0, current: 0, restEndsAt: null,
      exercises: [{ exerciseId: 'squat', sets: [{ weightKg: 80, reps: 8, done: true, at: 1 }, { weightKg: 80, reps: 8, done: false }] }],
    } as ActiveWorkout
    const m = activeAsMatch(a, '2026-12-14')
    expect(m.exercises[0].sets).toHaveLength(1)
  })

  it('inventaire : départ + un objet par coffre, même résultat à chaque appel', () => {
    let d = fresh()
    d = { ...d, workouts: [workout('2026-01-05', 'A'), workout('2026-01-07', 'B'), workout('2026-01-09', 'A')] }
    const inv = inventory(d, '2026-01-10')
    expect(inv.chests.length).toBeGreaterThanOrEqual(3)
    for (const id of STARTER_IDS) expect(inv.owned.has(id)).toBe(true)
    expect(inv.owned.size).toBe(STARTER_IDS.length + inv.chests.filter((c) => c.item).length)
    const again = inventory({ ...d, workouts: [...d.workouts] }, '2026-01-10')
    expect(again.chests.map((c) => c.item?.id)).toEqual(inv.chests.map((c) => c.item?.id))
  })

  it('les objectifs d’un match terminé sont toujours trois', () => {
    const d = { ...fresh(), workouts: [workout('2026-01-05', 'A')] }
    expect(objectivesOf(d, d.workouts[0])).toHaveLength(3)
  })
})
