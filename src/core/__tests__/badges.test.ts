import { describe, expect, it } from 'vitest'
import { badgeContext, BADGES, earnedBadges } from '../badges'
import { addDays } from '../dates'
import { readyToValidate, currentStage, meetsGoal } from '../handstand'
import { fresh, sets, workout } from './helpers'

describe('badges', () => {
  it('ids uniques', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })
  it('première séance, première semaine, premier record, +1 kg', () => {
    const d = fresh()
    d.workouts = [
      workout('2027-01-04', 'A', { squat: sets(60, 8) }),
      workout('2027-01-06', 'B'),
      workout('2027-01-08', 'A', { squat: sets(65, 8) }),
    ]
    d.weights = [{ date: '2027-01-08', kg: 56.2 }]
    const got = earnedBadges(d, '2027-01-10')
    expect(got).toEqual(expect.arrayContaining(['first-workout', 'first-week', 'record-1', 'kg-1']))
    expect(got).not.toContain('kg-3')
  })
  it('le retour d’Ulysse : semaine complète après une semaine ratée', () => {
    const d = fresh()
    const wk = (m: string, n: number) => [0, 2, 4].slice(0, n).map((x) => workout(addDays(m, x)))
    d.workouts = [...wk('2027-01-04', 3), ...wk('2027-01-11', 1), ...wk('2027-01-18', 3)]
    expect(badgeContext(d, '2027-01-24').comebacks).toBe(1)
  })
  it('check-list 7 jours d’affilée', () => {
    const d = fresh()
    for (let i = 0; i < 7; i++) d.checklist[addDays('2027-01-04', i)] = { protein: true, shake: true, sleep: true }
    expect(earnedBadges(d, '2027-01-10')).toContain('checklist-7')
  })
})

describe('handstand', () => {
  it('objectif d’étape et validation', () => {
    expect(meetsGoal({ stage: 1, holds: [30, 31, 35] })).toBe(true)
    expect(meetsGoal({ stage: 1, holds: [30, 29, 35] })).toBe(false)
    const d = fresh()
    expect(currentStage(d)).toBe(1)
    d.handstand = [{ id: 'a', date: '2027-01-04', stage: 1, holds: [32, 30, 30], minutes: 10 }]
    expect(readyToValidate(d)).toBe(true)
    d.stages = [{ stage: 1, date: '2027-01-04' }]
    expect(readyToValidate(d)).toBe(false)
    expect(currentStage(d)).toBe(2)
  })
})
