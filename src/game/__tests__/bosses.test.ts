import { describe, expect, it } from 'vitest'
import { at, fresh, sets, workout } from '../../core/__tests__/helpers'
import { addDays } from '../../core/dates'
import type { AppData, WorkoutLog } from '../../core/types'
import { allBosses, BOSS_HP, BOSS_HP_BUSY, BOSSES, bossOfWeek, HIT, seasonBosses } from '../bosses'
import { bossChest, inventory } from '../inventory'
import { matchChests } from '../loot'

// Le programme commence le lundi 4 janvier 2027.
const W1 = '2027-01-04'
const match = (date: string, ex: Record<string, ReturnType<typeof sets>> = {}): WorkoutLog => {
  const w = workout(date, 'A', ex)
  return { ...w, startedAt: at(date, 17).getTime(), finishedAt: at(date, 18).getTime() }
}
const goodDay = { protein: true, shake: true, sleep: true }

describe('boss de la semaine', () => {
  it('douze boss, un sanctuaire en semaine 8, le Seigneur au sommet', () => {
    expect(BOSSES).toHaveLength(12)
    expect(BOSSES[7].sanctuary).toBe(true)
    expect(BOSSES[11].final).toBe(true)
  })

  it('trois matchs et cinq bonnes journées suffisent sans le point faible', () => {
    const d: AppData = { ...fresh(), workouts: [match(W1), match(addDays(W1, 2)), match(addDays(W1, 4))] }
    for (let i = 0; i < 5; i++) d.checklist[addDays(W1, i)] = goodDay
    const b = bossOfWeek(d, addDays(W1, 6))!
    expect(b.def.week).toBe(1)
    expect(3 * HIT.match + HIT.dayMax).toBe(BOSS_HP)
    expect(b.status).toBe('down')
    expect(b.hp).toBe(0)
  })

  it('un 4e match ou un 2e match le même jour ne frappe pas et n’ouvre pas de coffre', () => {
    const extra = { ...match(addDays(W1, 4)), id: 'double', finishedAt: at(addDays(W1, 4), 20).getTime() }
    const d: AppData = { ...fresh(), workouts: [match(W1), match(addDays(W1, 2)), match(addDays(W1, 4)), extra, match(addDays(W1, 5))] }
    const b = bossOfWeek(d, addDays(W1, 6))!
    expect(BOSS_HP - b.hp).toBe(3 * HIT.match)
    expect(b.status).not.toBe('down')
    expect(matchChests(d).filter((c) => c.source === 'match')).toHaveLength(3)
  })

  it('les bonnes journées plafonnent à 10 dégâts', () => {
    const d = fresh()
    for (let i = 0; i < 7; i++) d.checklist[addDays(W1, i)] = goodDay
    const b = bossOfWeek(d, addDays(W1, 6))!
    expect(BOSS_HP - b.hp).toBe(HIT.dayMax)
  })

  it('point faible : 3 pesées en semaine 1', () => {
    const d = { ...fresh(), weights: [0, 2, 4].map((i) => ({ date: addDays(W1, i), kg: 55 })) }
    const b = bossOfWeek(d, addDays(W1, 5))!
    expect(b.weakDone).toBe(true)
    expect(b.hp).toBe(BOSS_HP - HIT.weak)
  })

  it('point faible : un record au développé en semaine 2', () => {
    const w2 = addDays(W1, 7)
    const d = { ...fresh(), workouts: [match(W1, { inclineDb: sets(20, 8, 8) }), match(w2, { inclineDb: sets(22, 8, 8) })] }
    const b = bossOfWeek(d, addDays(w2, 3))!
    expect(b.def.week).toBe(2)
    expect(b.weakDone).toBe(true)
    expect(b.hp).toBe(BOSS_HP - HIT.match - HIT.weak)
  })

  it('semaine chargée : 80 PV', () => {
    const d = fresh()
    d.schedules[W1] = { weekStart: W1, busy: [], heavyWeek: true, planned: [] }
    expect(bossOfWeek(d, W1)!.maxHp).toBe(BOSS_HP_BUSY)
  })

  it('jamais de perte : boss non vaincu = il s’enfuit ; bouclier = il dort', () => {
    const d = { ...fresh(), workouts: [match(W1)] }
    expect(bossOfWeek(d, addDays(W1, 3))!.status).toBe('fighting')
    const later = allBosses(d, addDays(W1, 10))
    expect(later[0].status).toBe('fled')
    const shielded = { ...d, truces: [W1] }
    expect(allBosses(shielded, addDays(W1, 10))[0].status).toBe('asleep')
  })

  it('sanctuaire (semaine 8) : aucun combat, deux matchs l’éclairent', () => {
    const w8 = addDays(W1, 7 * 7)
    const d = { ...fresh(), workouts: [match(w8), match(addDays(w8, 2))] }
    const b = bossOfWeek(d, addDays(w8, 3))!
    expect(b.def.sanctuary).toBe(true)
    expect(b.status).toBe('lit')
  })

  it('le Seigneur est affaibli par chaque semaine complète de la saison', () => {
    const workouts: WorkoutLog[] = []
    for (let wk = 0; wk < 11; wk++) for (const off of [0, 2, 4]) workouts.push(match(addDays(W1, wk * 7 + off)))
    const d = { ...fresh(), workouts }
    const w12 = addDays(W1, 77)
    const b = bossOfWeek(d, w12)!
    expect(b.def.final).toBe(true)
    expect(BOSS_HP - b.hp).toBe(11 * HIT.finalWeek)
  })

  it('boss vaincu : coffre rare au moins et titre de boss dans l’inventaire', () => {
    const d: AppData = { ...fresh(), workouts: [match(W1), match(addDays(W1, 2)), match(addDays(W1, 4))], weights: [0, 1, 2].map((i) => ({ date: addDays(W1, i), kg: 55 })) }
    const b = bossOfWeek(d, addDays(W1, 6))!
    expect(b.status).toBe('down')
    expect(bossChest(b)?.floor).toBe('rare')
    const inv = inventory(d, addDays(W1, 6))
    expect(inv.owned.has('titre-balance')).toBe(true)
    expect(inv.chests.some((c) => c.source === 'boss')).toBe(true)
  })

  it('la saison montre 12 étages, ceux à venir sans combat', () => {
    const s = seasonBosses(fresh(), addDays(W1, 15))
    expect(s).toHaveLength(12)
    expect(s.filter((x) => 'future' in x)).toHaveLength(9)
  })
})
