import { describe, expect, it } from 'vitest'
import { addDays } from '../dates'
import { ELO_RULES, eloEvents, eloHistory, eloState, pendingFrames, seenFrom, snapFor } from '../elo'
import { TIERS } from '../xp'
import { fresh, workout } from './helpers'

const MON = '2027-01-04'
const day = (n: number) => addDays(MON, n)

/** Semaine complète (lun, mer, ven) à partir d'un lundi. */
const fullWeek = (monday: string) => [0, 2, 4].map((n) => workout(addDays(monday, n)))

describe('Elo — conversion', () => {
  it('PR = progression dans la division, elo = palier × 100 + PR', () => {
    expect(snapFor(0, 0)).toMatchObject({ pr: 0, elo: 0 })
    // Fer III → Fer II : 0 → 150 XP.
    expect(snapFor(75, 0)).toMatchObject({ pr: 50, elo: 50 })
    expect(snapFor(150, 1)).toMatchObject({ pr: 0, elo: 100 })
  })
  it('PR plafonnés à 100 quand une épreuve bloque', () => {
    expect(snapFor(99_999, 0).pr).toBe(100)
  })
})

describe('Elo — gains', () => {
  it('séances, bonus de semaine complète et quêtes du jour', () => {
    const d = fresh()
    d.workouts = fullWeek(MON)
    d.checklist[day(1)] = { protein: true, shake: true, sleep: false }
    const ev = eloEvents(d, day(6))
    expect(ev.filter((e) => e.kind === 'workout')).toHaveLength(3)
    expect(ev.find((e) => e.kind === 'weekBonus')?.xp).toBe(150)
    expect(ev.find((e) => e.kind === 'rituals')?.xp).toBe(10)
    expect(eloState(d, day(6)).current.net).toBe(300 + 150 + 10)
  })
  it('une séance fait monter de division au début', () => {
    const d = fresh()
    d.workouts = [workout(MON), workout(day(2))]
    const s = eloState(d, day(2))
    expect(s.tier.label).toBe('Fer II')
    expect(s.current.elo).toBeGreaterThan(100)
  })
})

describe('Elo — pertes', () => {
  it('semaine incomplète : 60 par séance manquante', () => {
    const d = fresh()
    d.workouts = [...fullWeek(MON), workout(day(7))]
    const s = eloState(d, day(14))
    const pen = s.steps.find((x) => x.id === `week:${day(7)}`)
    expect(pen?.xp).toBe(-2 * ELO_RULES.missedSession)
  })
  it('semaine sans séance : supplément d’absence, plafonné', () => {
    const d = fresh()
    d.workouts = fullWeek(MON)
    const s = eloState(d, day(14))
    expect(s.steps.find((x) => x.id === `week:${day(7)}`)?.xp).toBe(-Math.min(ELO_RULES.weekCap, 3 * 60 + 60))
  })
  it('la perte d’une semaine reste plus petite que le gain d’une semaine complète', () => {
    expect(ELO_RULES.weekCap).toBeLessThan(3 * 80 + 150)
    expect(ELO_RULES.missedSession).toBeLessThan(80)
  })
  it('semaine en cours : séance prévue passée = perte provisoire, rattraper rend les points', () => {
    const d = fresh()
    d.workouts = fullWeek(MON)
    const w2 = day(7)
    d.schedules[w2] = { weekStart: w2, busy: [], heavyWeek: false, planned: [{ date: w2, slot: 'soir' }, { date: day(9), slot: 'soir' }] }
    const s1 = eloState(d, day(8))
    expect(s1.steps.find((x) => x.kind === 'missed')?.xp).toBe(-60)
    expect(s1.missedThisWeek).toBe(1)
    // Rattrapage le mardi : plus de perte.
    d.workouts.push(workout(day(8)))
    const s2 = eloState(d, day(8))
    expect(s2.steps.some((x) => x.kind === 'missed')).toBe(false)
  })
  it('le bouclier annule la perte de la semaine', () => {
    const d = fresh()
    d.workouts = fullWeek(MON)
    d.truces = [day(7)]
    const s = eloState(d, day(14))
    expect(s.steps.some((x) => x.id === `week:${day(7)}`)).toBe(false)
    expect(s.steps.find((x) => x.kind === 'shield')).toBeTruthy()
  })
  it('l’XP nette ne descend jamais sous 0', () => {
    const d = fresh()
    d.workouts = [workout(MON)]
    const s = eloState(d, addDays(MON, 70))
    expect(s.current.net).toBe(0)
    expect(s.current.elo).toBe(0)
  })
})

describe('Elo — protection et rétrogradation', () => {
  it('juste après une montée, une perte ne fait pas redescendre (PR au plancher)', () => {
    const d = fresh()
    // 1 séance (100 XP → Fer III à 66 PR), puis une 2e qui fait passer Fer II.
    d.workouts = [workout(MON), workout(day(2))]
    // Semaine suivante vide → −240 XP, moins de 14 jours après la promotion.
    const s = eloState(d, day(14))
    const pen = s.steps.find((x) => x.id === `week:${day(7)}`)!
    expect(pen.protectedDrop).toBe(true)
    expect(s.tier.label).toBe('Fer II')
    expect(s.current.pr).toBe(0)
  })
  it('après la protection, la rétrogradation est possible', () => {
    const d = fresh()
    d.workouts = [workout(MON), workout(day(2))]
    const s = eloState(d, day(28))
    expect(s.tier.index).toBe(0)
  })
  it('protection restante affichée en jours', () => {
    const d = fresh()
    d.workouts = [workout(MON), workout(day(2))]
    expect(eloState(d, day(3)).protectionLeft).toBe(ELO_RULES.protectDays - 1)
  })
})

describe('Elo — séquence d’animations', () => {
  it('rien à montrer tant que rien n’a changé', () => {
    const d = fresh()
    d.workouts = fullWeek(MON)
    const s = eloState(d, day(6))
    expect(pendingFrames(s, seenFrom(s, day(6)))).toEqual([])
  })
  it('une nouvelle séance → une image de gain qui part de l’elo vu', () => {
    const d = fresh()
    d.workouts = [workout(MON)]
    const seen = seenFrom(eloState(d, MON), MON)
    d.workouts.push(workout(day(2)))
    const frames = pendingFrames(eloState(d, day(2)), seen)
    expect(frames).toHaveLength(1)
    expect(frames[0].kind).toBe('workout')
    expect(frames[0].from.elo).toBe(seen.elo)
    expect(frames[0].delta).toBeGreaterThan(0)
    expect(frames[0].to.tierIndex).toBe(1)
  })
  it('perte provisoire puis définitive : seule la différence est montrée', () => {
    const d = fresh()
    d.workouts = [...fullWeek(MON), ...fullWeek(day(7)), ...fullWeek(day(14))]
    const w = day(21)
    d.schedules[w] = { weekStart: w, busy: [], heavyWeek: false, planned: [{ date: w, slot: 'soir' }] }
    const s1 = eloState(d, day(22))
    const seen = seenFrom(s1, day(22))
    const s2 = eloState(d, day(28))
    const frames = pendingFrames(s2, seen)
    const pen = frames.find((f) => f.kind === 'weekPenalty')!
    expect(pen.delta).toBeLessThan(0)
    // La perte totale de la semaine vaut 240 XP, dont 60 déjà montrés.
    expect(s2.steps.find((x) => x.id === `week:${w}`)?.xp).toBe(-240)
  })
  it('la courbe a un point par jour', () => {
    const d = fresh()
    d.workouts = fullWeek(MON)
    const h = eloHistory(eloState(d, day(10)), day(10))
    expect(h[0].date).toBe(MON)
    expect(h.at(-1)?.date).toBe(day(10))
    expect(h).toHaveLength(11)
  })
})

describe('Elo — cohérence avec la calibration', () => {
  it('sans aucune perte, l’XP nette égale l’XP de xp.ts (à l’arrondi près)', async () => {
    const { computeXP } = await import('../xp')
    const d = fresh()
    for (let w = 0; w < 6; w++) d.workouts.push(...fullWeek(addDays(MON, w * 7)))
    for (let i = 0; i < 40; i++) d.checklist[addDays(MON, i)] = { protein: true, shake: i % 2 === 0, sleep: true }
    const date = addDays(MON, 41)
    expect(Math.abs(eloState(d, date).current.net - computeXP(d, date).total)).toBeLessThanOrEqual(12)
  })
  it('paliers : le dernier est Arétè', () => {
    expect(TIERS.at(-1)?.rank.name).toBe('Arétè')
  })
})
