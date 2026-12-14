import { describe, expect, it } from 'vitest'
import { buildSession, CYCLE, estimateMinutes, EXERCISES, SESSIONS, weekPlan } from '../program'

describe('programme', () => {
  it('séances A et B complètes, dans l’ordre demandé', () => {
    expect(SESSIONS.A.map((id) => EXERCISES[id].name)).toEqual([
      'Squat', 'Développé incliné haltères', 'Tirage vertical', 'Soulevé de terre roumain',
      'Extension triceps au-dessus de la tête (poulie)', 'Curl incliné haltères', 'Mollets debout',
      'Flexion du cou', 'Shrugs',
    ])
    expect(SESSIONS.B.map((id) => EXERCISES[id].name)).toEqual([
      'Presse à cuisses', 'Développé couché', 'Rowing poitrine appuyée', 'Leg curl assis',
      'Élévations latérales', 'Dips', 'Mollets assis', 'Extension du cou', 'Flexion latérale du cou',
    ])
  })
  it('chaque exercice a des alternatives et une fourchette cohérente', () => {
    for (const ex of Object.values(EXERCISES)) {
      expect(ex.alternatives.length).toBeGreaterThan(0)
      expect(ex.reps[0]).toBeLessThan(ex.reps[1])
      expect(ex.incrementKg).toBeGreaterThan(0)
    }
  })
  it('12 semaines, décharges en semaines 8 et 12', () => {
    expect(CYCLE).toHaveLength(12)
    expect(CYCLE.filter((w) => w.deload).map((w) => w.week)).toEqual([8, 12])
    expect(weekPlan(0).week).toBe(1)
    expect(weekPlan(99).week).toBe(12)
  })
  it('semaine chargée : exercices principaux seulement, ~40 min', () => {
    for (const t of ['A', 'B'] as const) {
      for (let wk = 1; wk <= 12; wk++) {
        const s = buildSession(t, wk, true)
        expect(s.every((x) => x.exercise.role === 'main')).toBe(true)
        expect(estimateMinutes(t, wk, true)).toBeLessThanOrEqual(45)
      }
    }
    expect(buildSession('A', 1, true)).toHaveLength(4)
  })
  it('durées réalistes en séance normale', () => {
    expect(estimateMinutes('A', 1, false)).toBeGreaterThanOrEqual(55)
    expect(estimateMinutes('A', 7, false)).toBeLessThanOrEqual(110)
    expect(estimateMinutes('A', 8, false)).toBeLessThan(estimateMinutes('A', 7, false))
  })
})
