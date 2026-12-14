import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../program'
import { allRecords, cyclePosition, estimate1RM, exerciseHistory, nextSessionType, prefillSets, suggestLoad } from '../progression'
import { fresh, sets, workout } from './helpers'

describe('cycle de 12 semaines', () => {
  it('position dans le cycle', () => {
    expect(cyclePosition('2027-01-04', '2027-01-01')).toMatchObject({ started: false, week: 0, daysUntilStart: 3 })
    expect(cyclePosition('2027-01-04', '2027-01-04')).toMatchObject({ cycle: 1, week: 1 })
    expect(cyclePosition('2027-01-04', '2027-01-10')).toMatchObject({ cycle: 1, week: 1 })
    expect(cyclePosition('2027-01-04', '2027-03-01')).toMatchObject({ cycle: 1, week: 9 })
    expect(cyclePosition('2027-01-04', '2027-03-28')).toMatchObject({ cycle: 1, week: 12 })
    expect(cyclePosition('2027-01-04', '2027-03-29')).toMatchObject({ cycle: 2, week: 1 })
  })
  it('alternance A / B', () => {
    expect(nextSessionType([])).toBe('A')
    expect(nextSessionType([workout('2027-01-04', 'A')])).toBe('B')
    expect(nextSessionType([workout('2027-01-04', 'A'), workout('2027-01-06', 'B')])).toBe('A')
  })
})

describe('double progression', () => {
  const squat = EXERCISES.squat // 6–8 reps, +2,5 kg
  it('haut de fourchette sur toutes les séries → on monte', () => {
    const s = suggestLoad(sets(60, 8, 8, 8), squat)
    expect(s.kind).toBe('increase')
    expect(s.weightKg).toBe(62.5)
    expect(s.targetReps).toBe(6)
  })
  it('pas toutes les séries → même charge, une rép de plus', () => {
    const s = suggestLoad(sets(60, 8, 8, 7), squat)
    expect(s.kind).toBe('hold')
    expect(s.weightKg).toBe(60)
    expect(s.targetReps).toBe(8)
  })
  it('sous la fourchette → on redescend', () => {
    expect(suggestLoad(sets(60, 5, 4, 4), squat)).toMatchObject({ kind: 'decrease', weightKg: 57.5 })
  })
  it('jamais d’augmentation en décharge', () => {
    expect(suggestLoad(sets(60, 8, 8), squat, true).kind).toBe('hold')
  })
  it('seules les séries à la charge max comptent (séries d’approche ignorées)', () => {
    expect(suggestLoad([{ weightKg: 40, reps: 5 }, ...sets(60, 8, 8)], squat).kind).toBe('increase')
  })
  it('préremplissage', () => {
    expect(prefillSets(undefined, squat, 3, false)).toEqual(sets(0, 6, 6, 6))
    expect(prefillSets(sets(60, 8, 8, 8), squat, 4, false)).toEqual(sets(62.5, 6, 6, 6, 6))
    expect(prefillSets(sets(60, 8, 7, 6), squat, 3, false)).toEqual(sets(60, 8, 7, 7))
  })
})

describe('records', () => {
  it('1RM estimé (Epley), plafonné à 12 reps', () => {
    expect(estimate1RM(100, 1)).toBe(100)
    expect(estimate1RM(100, 10)).toBeCloseTo(133.3, 1)
    expect(estimate1RM(20, 30)).toBe(estimate1RM(20, 12))
  })
  it('détecte les records, pas la première séance', () => {
    const d = fresh()
    d.workouts = [
      workout('2027-01-04', 'A', { squat: sets(60, 8, 8, 8) }),
      workout('2027-01-08', 'A', { squat: sets(62.5, 6, 6, 6) }), // 1RM ≈ 75 < 76 → pas de record 1RM, mais charge max
      workout('2027-01-13', 'A', { squat: sets(62.5, 8, 8, 8) }), // 1RM ≈ 79 → record
      workout('2027-01-18', 'A', { squat: sets(62.5, 8, 8, 7) }), // rien
    ]
    const r = allRecords(d)
    expect(r.map((x) => [x.date, x.kind])).toEqual([['2027-01-08', 'weight'], ['2027-01-13', '1rm']])
  })
  it('dips : le poids du corps compte dans la charge', () => {
    const d = fresh()
    d.weights = [{ date: '2027-01-04', kg: 55 }, { date: '2027-02-01', kg: 58 }]
    d.workouts = [workout('2027-01-05', 'B', { dips: sets(0, 10) }), workout('2027-02-02', 'B', { dips: sets(0, 10) })]
    const h = exerciseHistory(d, 'dips')
    expect(h[1].best1RM).toBeGreaterThan(h[0].best1RM)
  })
  it('une alternative n’est pas comparée à l’exercice d’origine', () => {
    const d = fresh()
    const w = workout('2027-01-04', 'A', { squat: sets(100, 8) })
    w.exercises[0].alternative = 'Hack squat'
    d.workouts = [w]
    expect(exerciseHistory(d, 'squat')).toHaveLength(0)
  })
})
