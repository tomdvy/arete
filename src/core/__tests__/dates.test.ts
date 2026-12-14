import { describe, expect, it } from 'vitest'
import { addDays, diffDays, nextMonday, toISO, weekday, weekStart } from '../dates'

describe('dates', () => {
  it('semaine du lundi au dimanche', () => {
    expect(weekday('2027-01-04')).toBe(0) // lundi
    expect(weekday('2027-01-10')).toBe(6) // dimanche
    expect(weekStart('2027-01-10')).toBe('2027-01-04')
    expect(weekStart('2027-01-04')).toBe('2027-01-04')
  })
  it('passe les changements d’heure et de mois', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29') // passage à l'heure d'été
    expect(addDays('2027-10-30', 2)).toBe('2027-11-01')
    expect(diffDays('2027-03-01', '2027-04-01')).toBe(31)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('lundi suivant', () => {
    expect(nextMonday('2026-12-14')).toBe('2026-12-14')
    expect(nextMonday('2026-12-15')).toBe('2026-12-21')
    expect(nextMonday('2026-12-20')).toBe('2026-12-21')
  })
  it('date locale, pas UTC', () => {
    expect(toISO(new Date(2027, 0, 1, 0, 30))).toBe('2027-01-01')
    expect(toISO(new Date(2027, 0, 1, 23, 59))).toBe('2027-01-01')
  })
})
