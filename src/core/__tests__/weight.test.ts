import { describe, expect, it } from 'vitest'
import { addDays } from '../dates'
import type { WeightEntry } from '../types'
import { calorieAdvice, goalProgress, idealZone, medicalAlert, weeklyAverages, weeklyDeltas, weeksToGoal } from '../weight'

/** 3 pesées par semaine (lun, mer, ven) suivant une liste de moyennes hebdo. */
function series(avgs: number[], start = '2027-01-04'): WeightEntry[] {
  return avgs.flatMap((a, w) => [-0.2, 0.1, 0.1].map((jitter, i) => ({ date: addDays(start, w * 7 + i * 2), kg: Math.round((a + jitter) * 100) / 100 })))
}
const empty = { calories: [] }

describe('moyennes', () => {
  it('moyenne de la semaine et variations', () => {
    const w = series([55, 55.4, 55.8])
    expect(weeklyAverages(w).map((x) => x.avg)).toEqual([55, 55.4, 55.8])
    expect(weeklyDeltas(w).map((x) => x.perWeek)).toEqual([0.4, 0.4])
  })
  it('une semaine sans pesée : variation lissée', () => {
    const w = [{ date: '2027-01-04', kg: 55 }, { date: '2027-01-18', kg: 55.8 }]
    expect(weeklyDeltas(w)[0].perWeek).toBe(0.4)
  })
})

describe('conseils caloriques', () => {
  it('< 0,2 kg/sem pendant 2 semaines → +200 kcal', () => {
    const a = calorieAdvice({ weights: series([55, 55.1, 55.2]), ...empty }, '2027-01-25')
    expect(a?.delta).toBe(200)
  })
  it('une seule semaine faible → rien', () => {
    expect(calorieAdvice({ weights: series([55, 55.5, 55.6]), ...empty }, '2027-01-25')).toBeNull()
  })
  it('> 0,5 kg/sem → −150 kcal, mais pas pendant les 2 premières semaines (eau, glycogène)', () => {
    expect(calorieAdvice({ weights: series([55, 55.8]), ...empty }, '2027-01-18')).toBeNull()
    expect(calorieAdvice({ weights: series([55, 55.4, 55.8, 56.5]), ...empty }, '2027-02-01')?.delta).toBe(-150)
  })
  it('la semaine en cours n’est pas prise en compte', () => {
    expect(calorieAdvice({ weights: series([55, 55.4, 55.8, 55.8]), ...empty }, '2027-01-25')).toBeNull()
  })
  it('pas de nouveau conseil dans les 14 jours après un changement', () => {
    const weights = series([55, 55.1, 55.2])
    expect(calorieAdvice({ weights, calories: [{ date: '2027-01-20', kcal: 3200, reason: '' }] }, '2027-01-25')).toBeNull()
    expect(calorieAdvice({ weights, calories: [{ date: '2027-01-08', kcal: 3200, reason: '' }] }, '2027-01-25')).not.toBeNull()
  })
})

describe('alerte médicale', () => {
  it('aucune prise après 4 semaines → alerte douce', () => {
    expect(medicalAlert(series([55, 55, 55.1, 55, 55.1]), '2027-02-01')).toBe(true)
  })
  it('prise de poids réelle → pas d’alerte', () => {
    expect(medicalAlert(series([55, 55.3, 55.6, 55.9, 56.2]), '2027-02-01')).toBe(false)
  })
  it('trop tôt pour conclure → pas d’alerte', () => {
    expect(medicalAlert(series([55, 55, 55]), '2027-01-18')).toBe(false)
  })
})

describe('objectif', () => {
  it('pourcentage borné', () => {
    expect(goalProgress(55, 55, 62)).toBe(0)
    expect(goalProgress(58.5, 55, 62)).toBe(50)
    expect(goalProgress(63, 55, 62)).toBe(100)
    expect(goalProgress(54, 55, 62)).toBe(0)
  })
  it('zone idéale plafonnée à l’objectif', () => {
    const z = idealZone('2027-01-04', 55, 62, 30)
    expect(z[1]).toMatchObject({ low: 55.3, high: 55.5 })
    expect(z[30].high).toBe(62)
  })
  it('projection', () => {
    expect(weeksToGoal(series([55, 55.5, 56, 56.5]), 55, 62)).toBe(11)
    expect(weeksToGoal(series([55, 55, 55]), 55, 62)).toBeNull()
  })
})
