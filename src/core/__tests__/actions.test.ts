import { describe, expect, it } from 'vitest'
import * as A from '../actions'
import { exportBackup, ImportError, parseBackup } from '../backup'
import { todayPlan } from '../summary'
import { at, fresh } from './helpers'

describe('parcours complet d’une séance', () => {
  it('démarrer → saisir → terminer → XP, badge, record la fois suivante', () => {
    let d = A.startWorkout(fresh(), 'A', false, at('2027-01-04', 18))
    expect(d.active?.exercises).toHaveLength(9)
    expect(d.active?.exercises[0].sets).toHaveLength(3) // semaine 1 : 3 séries
    d.active!.exercises.forEach((_, i) => {
      for (const j of [0, 1, 2]) d = A.updateSet(d, i, j, { weightKg: 60, reps: 8, done: true })
    })
    const first = A.finishWorkout(d, at('2027-01-04', 19))
    expect(first.result?.xp).toBe(100)
    expect(first.result?.newBadges).toContain('first-workout')
    expect(first.data.active).toBeNull()
    d = first.data

    // Séance A suivante : préremplie à la charge supérieure (haut de fourchette atteint au squat).
    d = A.startWorkout(d, 'A', false, at('2027-01-08', 18))
    expect(d.active?.exercises[0].sets[0]).toEqual({ weightKg: 62.5, reps: 6, done: false })
    d = A.updateSet(d, 0, 0, { reps: 8, done: true })
    const second = A.finishWorkout(d, at('2027-01-08', 19))
    expect(second.result?.records.some((r) => r.exerciseId === 'squat')).toBe(true)
  })
  it('seules les séries validées sont enregistrées, séance sans série validée = annulée', () => {
    let d = A.startWorkout(fresh(), 'B', true, at('2027-01-04'))
    expect(A.finishWorkout(d, at('2027-01-04')).result).toBeNull()
    d = A.toggleSetDone(d, 0, 0)
    d = A.toggleSetDone(d, 1, 0)
    d = A.toggleSetDone(d, 1, 0) // dé-validée
    const r = A.finishWorkout(d, at('2027-01-04'))
    expect(r.data.workouts[0].exercises).toHaveLength(1)
    expect(r.data.workouts[0].exercises[0].sets[0]).not.toHaveProperty('done')
  })
  it('saisie sécurisée : arrondi au quart de kilo, pas de négatif', () => {
    let d = A.startWorkout(fresh(), 'A', false, at('2027-01-04'))
    d = A.updateSet(d, 0, 0, { weightKg: 61.13, reps: -3 })
    expect(d.active?.exercises[0].sets[0]).toEqual({ weightKg: 61.25, reps: 0, done: false })
  })
  it('une pesée par jour, la dernière remplace', () => {
    let d = A.addWeight(fresh(), 55.24, '2027-01-04')
    d = A.addWeight(d, 55.4, '2027-01-04')
    d = A.addWeight(d, 4, '2027-01-05') // valeur absurde ignorée
    expect(d.weights).toEqual([{ date: '2027-01-04', kg: 55.4 }])
  })
})

describe('planning automatique', () => {
  it('crée le planning de la semaine à l’ouverture, une seule fois', () => {
    const d = A.ensureWeekPlan(fresh(), at('2027-01-04', 8))
    expect(d.schedules['2027-01-04'].planned.map((p) => p.date)).toEqual(['2027-01-04', '2027-01-06', '2027-01-08'])
    const custom = A.applyPlan(d, '2027-01-04', [{ date: '2027-01-05', slot: 'matin' }])
    expect(A.ensureWeekPlan(custom, at('2027-01-05', 8))).toBe(custom)
  })
})

describe('tableau de bord', () => {
  it('lundi de la semaine 1 : séance A ce soir', () => {
    const t = todayPlan(fresh(), at('2027-01-04', 8), '2027-01-04')
    expect(t.week).toBe(1)
    expect(t.workout?.type).toBe('A')
    expect(t.tasks.map((x) => x.id)).toEqual(['workout', 'handstand', 'weight', 'checklist'])
  })
  it('mardi : repos, prochaine séance mercredi (B après A)', () => {
    let d = A.startWorkout(fresh(), 'A', false, at('2027-01-04', 18))
    d = A.toggleSetDone(d, 0, 0)
    d = A.finishWorkout(d, at('2027-01-04', 19)).data
    const t = todayPlan(d, at('2027-01-05', 8), '2027-01-05')
    expect(t.workout).toBeNull()
    expect(t.nextWorkout).toMatchObject({ date: '2027-01-06', type: 'B' })
  })
})

describe('sauvegarde', () => {
  it('export → import identique', () => {
    let d = A.addWeight(fresh(), 55.4, '2027-01-04')
    d = A.toggleCheck(d, '2027-01-04', 'shake')
    const back = parseBackup(exportBackup(d))
    expect(back.weights).toEqual(d.weights)
    expect(back.checklist).toEqual(d.checklist)
    expect(back.profile).toEqual(d.profile)
  })
  it('fichiers invalides refusés avec un message clair', () => {
    expect(() => parseBackup('pas du json')).toThrow(ImportError)
    expect(() => parseBackup('{"app":"autre"}')).toThrow(/pas une sauvegarde/)
    expect(() => parseBackup('{"app":"arete","schemaVersion":99,"data":{}}')).toThrow(/plus récente/)
  })
  it('sauvegarde partielle ou ancienne complétée par les valeurs par défaut', () => {
    const d = parseBackup(JSON.stringify({ app: 'arete', data: { weights: [{ date: '2027-01-04', kg: 56 }, { date: 'x', kg: 3 }] } }))
    expect(d.weights).toHaveLength(1)
    expect(d.profile.goalWeightKg).toBe(62)
    expect(d.workouts).toEqual([])
  })
})
