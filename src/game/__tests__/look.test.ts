import { describe, expect, it } from 'vitest'
import { migrate } from '../../core/backup'
import { fresh, sets, workout } from '../../core/__tests__/helpers'
import { buildRig, POSES } from '../rig'
import { computeLook, FIRST_LOOK } from '../look'

describe('apparence de l’avatar', () => {
  it('part de zéro au premier jour', () => {
    const d = fresh()
    const look = computeLook(d, '2027-01-04')
    expect(look.mass).toBe(0)
    expect(look.strength).toBe(0)
    expect(look.neck).toBe(0)
    expect(look.mood).toBe('calme')
  })

  it('la carrure suit la moyenne de poids de la semaine (55 → 62 kg)', () => {
    const d = fresh()
    d.weights = [{ date: '2027-02-01', kg: 58.4 }, { date: '2027-02-03', kg: 58.6 }]
    expect(computeLook(d, '2027-02-04').mass).toBeCloseTo(0.5, 2)
    d.weights.push({ date: '2027-03-01', kg: 64 })
    expect(computeLook(d, '2027-03-02').mass).toBe(1.2)
  })

  it('la force suit la hausse du 1RM estimé (+50 % = maximum)', () => {
    const d = fresh()
    d.workouts = [workout('2027-01-04', 'A', { squat: sets(60, 8) }), workout('2027-02-01', 'A', { squat: sets(75, 8) })]
    const look = computeLook(d, '2027-02-02')
    // +25 % sur un des exercices principaux → 0,5 de ce dernier, moyenné sur tous.
    expect(look.strength).toBeGreaterThan(0)
    expect(look.strength).toBeLessThan(0.2)
  })

  it('« las » après une semaine ratée, jamais après une semaine couverte par un bouclier', () => {
    const d = fresh()
    d.workouts = [workout('2027-01-04'), workout('2027-01-06'), workout('2027-01-08')]
    expect(computeLook(d, '2027-01-20').mood).toBe('las')
    d.truces = ['2027-01-11']
    expect(computeLook(d, '2027-01-20').mood).toBe('calme')
  })

  it('le squelette reste dans le cadre pour toutes les poses', () => {
    for (const pose of Object.values(POSES)) {
      for (const look of [FIRST_LOOK, { ...FIRST_LOOK, mass: 1.2, strength: 1, neck: 1 }]) {
        const rig = buildRig(look, pose)
        for (const a of rig.arms) {
          expect(a.fist.x).toBeGreaterThan(-40)
          expect(a.fist.x).toBeLessThan(440)
          expect(a.fist.y).toBeGreaterThan(-20)
        }
        expect(rig.torso).not.toContain('NaN')
      }
    }
  })
})

describe('sauvegarde des choix du jeu', () => {
  it('complète les anciennes sauvegardes et nettoie les champs invalides', () => {
    const d = migrate({ game: { equipped: { tete: 'bandeau-rouge', mains: 3 }, title: 5 }, gameSeen: { chests: ['a', 1], bosses: {} } } as Record<string, unknown>)
    expect(d.game).toEqual({ equipped: { tete: 'bandeau-rouge' }, title: null, background: 'nuit' })
    expect(d.gameSeen).toEqual({ chests: ['a'], bosses: {}, chapters: 0 })
    expect(migrate({}).gameSeen).toBeNull()
  })
})
