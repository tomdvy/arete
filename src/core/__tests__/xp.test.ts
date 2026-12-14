import { describe, expect, it } from 'vitest'
import { addDays } from '../dates'
import { computeXP, ferveur, rankState, RANKS, TIERS, trialStats, XP_RULES } from '../xp'
import { PROFILES, simulate } from './simulate'
import { fresh, workout } from './helpers'

describe('XP', () => {
  it('une séance = 100 XP, une semaine complète = 3 × 100 + 150', () => {
    const d = fresh()
    d.workouts = [workout('2027-01-04')]
    expect(computeXP(d, '2027-01-04').total).toBe(100)
    d.workouts.push(workout('2027-01-06'), workout('2027-01-08'))
    expect(computeXP(d, '2027-01-10').total).toBe(450)
  })
  it('anti-farm : 1 séance par jour, 4e séance réduite, 5e = 0', () => {
    const d = fresh()
    d.workouts = ['2027-01-04', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'].map((x) => workout(x))
    const xp = computeXP(d, '2027-01-10')
    expect(xp.weeks[0].base).toBe(300 + XP_RULES.extraWorkout + 150)
  })
  it('handstand et pesées plafonnés par semaine', () => {
    const d = fresh()
    for (let i = 0; i < 7; i++) {
      d.handstand.push({ id: `h${i}`, date: addDays('2027-01-04', i), stage: 1, holds: [10], minutes: 10 })
      d.weights.push({ date: addDays('2027-01-04', i), kg: 55 })
    }
    expect(computeXP(d, '2027-01-10').total).toBe(5 * 20 + 3 * 10)
  })
  it('Ferveur : +5 % par semaine complète d’affilée, plafonnée à +50 %', () => {
    expect(ferveur(0)).toBe(1)
    expect(ferveur(4)).toBeCloseTo(1.2)
    expect(ferveur(30)).toBeCloseTo(1.5)
    const d = fresh()
    d.workouts = [0, 2, 4, 7, 9, 11].map((x) => workout(addDays('2027-01-04', x)))
    const xp = computeXP(d, '2027-01-17')
    expect(xp.weeks.map((w) => w.multiplier)).toEqual([1, 1.05])
    expect(xp.total).toBe(450 + Math.round(450 * 1.05))
  })
  it('on ne perd jamais d’XP : rater une semaine ne retire rien', () => {
    const d = fresh()
    d.workouts = [0, 2, 4].map((x) => workout(addDays('2027-01-04', x)))
    const before = computeXP(d, '2027-01-10').total
    expect(computeXP(d, '2027-01-31').total).toBe(before)
  })
})

describe('rangs', () => {
  it('paliers ordonnés, 7 rangs × 3 divisions + Apothéose', () => {
    expect(TIERS).toHaveLength(RANKS.length * 3 - 2)
    TIERS.slice(1).forEach((t, i) => expect(t.xp).toBeGreaterThan(TIERS[i].xp))
    expect(TIERS[0].label).toBe('Mortel III')
    expect(TIERS.at(-1)?.label).toBe('Apothéose')
  })
  it('progression dans le palier', () => {
    const r = rankState(275, { bestStreak: 0, workouts: 0, stage: 0 })
    expect(r.tier.label).toBe('Mortel II')
    expect(r.progress).toBeCloseTo(0.5)
    expect(r.xpToNext).toBe(125)
  })
  it('une épreuve non réussie bloque le rang, l’XP continue d’être comptée', () => {
    const r = rankState(12_000, { bestStreak: 1, workouts: 40, stage: 0 })
    expect(r.tier.label).toBe('Initié I') // Éphèbe exige 2 semaines d'affilée
    expect(r.xpReady).toBe(true)
    expect(r.blockedBy.map((b) => b.trial.label)).toEqual(['2 semaines complètes d’affilée'])
    // Épreuve réussie → on saute directement plusieurs divisions.
    expect(rankState(12_000, { bestStreak: 4, workouts: 40, stage: 0 }).tier.label).toBe('Athlète III')
  })
  it('calibrage : régularité exemplaire → Héros en 9 à 13 mois, pas avant', () => {
    const data = simulate(PROFILES.exemplaire, 60)
    const xp = computeXP(data, addDays('2027-01-04', 60 * 7 - 1))
    let cum = 0
    let heroWeek = -1
    xp.weeks.forEach((w, i) => {
      cum += w.total
      const date = addDays(w.weekStart, 6)
      const sub = { ...data, workouts: data.workouts.filter((x) => x.date <= date), stages: data.stages.filter((s) => s.date <= date), truces: data.truces.filter((t) => t <= date) }
      if (heroWeek < 0 && rankState(cum, trialStats(sub, date)).tier.rank.id === 'heros') heroWeek = i + 1
    })
    expect(heroWeek).toBeGreaterThanOrEqual(39)
    expect(heroWeek).toBeLessThanOrEqual(56)
  })
  it('premiers paliers rapides (dès la 1re semaine)', () => {
    const data = simulate(PROFILES.regulier, 1)
    expect(rankState(computeXP(data, '2027-01-10').total, trialStats(data, '2027-01-10')).tier.index).toBeGreaterThanOrEqual(2)
  })
})
