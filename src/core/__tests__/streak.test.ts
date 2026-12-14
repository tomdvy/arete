import { describe, expect, it } from 'vitest'
import { addDays } from '../dates'
import { heatmap, regularity } from '../streak'
import { fresh, sets, workout } from './helpers'

/** Semaine avec n séances (lun, mer, ven). */
const week = (monday: string, n: number) => [0, 2, 4].slice(0, n).map((d) => workout(addDays(monday, d)))

describe('streak de semaines', () => {
  it('semaines complètes d’affilée', () => {
    const d = fresh()
    d.workouts = [...week('2027-01-04', 3), ...week('2027-01-11', 3), ...week('2027-01-18', 3)]
    expect(regularity(d, '2027-01-24')).toMatchObject({ current: 3, best: 3, totalComplete: 3 })
  })
  it('la semaine en cours incomplète ne casse pas la série', () => {
    const d = fresh()
    d.workouts = [...week('2027-01-04', 3), ...week('2027-01-11', 1)]
    const r = regularity(d, '2027-01-12')
    expect(r.current).toBe(1)
    expect(r.weeks.at(-1)?.status).toBe('ongoing')
  })
  it('une semaine ratée remet à zéro, le record reste', () => {
    const d = fresh()
    d.workouts = [...week('2027-01-04', 3), ...week('2027-01-11', 3), ...week('2027-01-18', 2), ...week('2027-01-25', 3)]
    expect(regularity(d, '2027-01-31')).toMatchObject({ current: 1, best: 2 })
  })
  it('les séances raccourcies comptent', () => {
    const d = fresh()
    d.workouts = [0, 2, 4].map((x) => workout(addDays('2027-01-04', x), 'A', {}, true))
    expect(regularity(d, '2027-01-10').current).toBe(1)
  })
  it('Trêve olympique : protège la série sans l’allonger', () => {
    const d = fresh()
    d.workouts = [...week('2027-01-04', 3), ...week('2027-01-11', 1), ...week('2027-01-18', 3)]
    d.truces = ['2027-01-11']
    const r = regularity(d, '2027-01-24')
    expect(r).toMatchObject({ current: 2, trucesAvailable: 0, trucesApplied: ['2027-01-11'] })
  })
  it('trêve sans jeton disponible → ignorée', () => {
    const d = fresh()
    d.workouts = [...week('2027-01-04', 3), ...week('2027-01-25', 3)]
    d.truces = ['2027-01-11', '2027-01-18']
    const r = regularity(d, '2027-01-31')
    expect(r.trucesApplied).toEqual(['2027-01-11'])
    expect(r.current).toBe(1)
  })
  it('on gagne une trêve toutes les 6 semaines complètes, 2 au maximum', () => {
    const d = fresh()
    d.workouts = Array.from({ length: 18 }, (_, i) => week(addDays('2027-01-04', i * 7), 3)).flat()
    expect(regularity(d, addDays('2027-01-04', 18 * 7 - 1)).trucesAvailable).toBe(2)
  })
})

describe('heatmap', () => {
  it('intensité par jour', () => {
    const d = fresh()
    d.workouts = [workout('2027-01-04', 'A', { squat: sets(60, 8) }), workout('2027-01-06', 'A', { squat: sets(65, 8) })]
    d.handstand = [{ id: 'h', date: '2027-01-05', stage: 1, holds: [20], minutes: 10 }]
    d.weights = [{ date: '2027-01-07', kg: 55 }]
    expect(heatmap(d, '2027-01-04', '2027-01-08').map((x) => x.level)).toEqual([3, 2, 4, 1, 0])
  })
})
