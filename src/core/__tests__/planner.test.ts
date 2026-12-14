import { describe, expect, it } from 'vitest'
import { diffDays, weekday } from '../dates'
import { emptyWeek, planWeek, type PlanInput } from '../planner'

const base = (over: Partial<PlanInput> = {}): PlanInput => ({
  weekStart: '2027-01-04', busy: emptyWeek(), doneDates: [], from: '2027-01-04', nowHour: 8,
  defaultDays: [0, 2, 4], preferredSlot: 'soir', ...over,
})
const days = (r: ReturnType<typeof planWeek>) => r.sessions.map((s) => weekday(s.date))
const noAdjacent = (dates: string[]) => dates.sort().every((d, i) => i === 0 || diffDays(dates[i - 1], d) >= 2)

describe('planificateur', () => {
  it('semaine libre → lundi, mercredi, vendredi le soir', () => {
    const r = planWeek(base())
    expect(days(r)).toEqual([0, 2, 4])
    expect(r.sessions.every((s) => s.slot === 'soir')).toBe(true)
  })
  it('mercredi pris toute la journée → décale en gardant un jour de repos', () => {
    const busy = emptyWeek()
    busy[2] = { matin: true, aprem: true, soir: true }
    const r = planWeek(base({ busy }))
    expect(r.sessions).toHaveLength(3)
    expect(days(r)).not.toContain(2)
    expect(noAdjacent(r.sessions.map((s) => s.date))).toBe(true)
  })
  it('soir pris → prend un autre créneau libre du même jour', () => {
    const busy = emptyWeek()
    busy[0].soir = true
    const r = planWeek(base({ busy }))
    expect(r.sessions.find((s) => weekday(s.date) === 0)?.slot).toBe('aprem')
  })
  it('séance ratée lundi → replanifiée sur le reste de la semaine', () => {
    const r = planWeek(base({ from: '2027-01-05' }))
    expect(r.sessions).toHaveLength(3)
    expect(days(r)[0]).toBe(1) // rattrapée dès le mardi
    expect(noAdjacent(r.sessions.map((s) => s.date))).toBe(true)
  })
  it('séance déjà faite → n’en planifie que 2, pas le lendemain', () => {
    const r = planWeek(base({ doneDates: ['2027-01-04'], from: '2027-01-05' }))
    expect(r.done).toBe(1)
    expect(r.sessions).toHaveLength(2)
    expect(days(r)).not.toContain(1)
  })
  it('respecte le repos avec la séance du dimanche précédent', () => {
    const r = planWeek(base({ doneDates: ['2027-01-03'] }))
    expect(days(r)).not.toContain(0)
  })
  it('impossible de caser 3 séances avec repos → propose 2 + une variante sur jours consécutifs', () => {
    const r = planWeek(base({ from: '2027-01-07' })) // jeudi : il reste jeu, ven, sam, dim
    expect(r.sessions).toHaveLength(2)
    expect(r.missing).toBe(1)
    expect(r.backToBack).toHaveLength(3)
  })
  it('créneau déjà passé aujourd’hui exclu', () => {
    const busy = emptyWeek()
    busy[0] = { matin: false, aprem: false, soir: true }
    const r = planWeek(base({ busy, nowHour: 19 }))
    expect(days(r)).not.toContain(0)
  })
  it('semaine terminée → rien à planifier', () => {
    const r = planWeek(base({ doneDates: ['2027-01-04', '2027-01-06', '2027-01-08'], from: '2027-01-09' }))
    expect(r).toMatchObject({ sessions: [], missing: 0, done: 3 })
  })
})
