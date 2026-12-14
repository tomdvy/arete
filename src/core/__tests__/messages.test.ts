import { describe, expect, it } from 'vitest'
import { ALL_QUOTES, ANCIENT, ORIGINAL, type QuoteContext } from '../../data/quotes'
import { applyPlan } from '../actions'
import { contextualQuote, currentSituation, dailyQuote } from '../messages'
import type { QuoteRotation } from '../types'
import { at, fresh, sets, workout } from './helpers'

const empty: QuoteRotation = { order: [], index: 0, lastAdvance: 0, contextual: {} }
const H = 3600_000

describe('citations', () => {
  it('toute citation antique a un auteur et une source précise', () => {
    for (const q of ANCIENT) {
      expect(q.author).toBeTruthy()
      expect(q.source).toMatch(/\d|[IVX]/) // un numéro de livre, de lettre ou de vers
    }
  })
  it('identifiants uniques, aucune citation douteuse connue', () => {
    expect(new Set(ALL_QUOTES.map((q) => q.id)).size).toBe(ALL_QUOTES.length)
    const banned = [/ce que nous faisons de manière répétée/i, /je sais que je ne sais rien/i]
    for (const q of ALL_QUOTES) for (const b of banned) expect(q.text).not.toMatch(b)
  })
  it('chaque situation a plusieurs phrases', () => {
    const contexts: QuoteContext[] = ['daily', 'workoutDone', 'missed', 'absent', 'weightUp', 'weightFlat', 'record', 'deload', 'busyWeek', 'handstand', 'rankUp', 'sunday', 'input']
    for (const c of contexts) expect(ALL_QUOTES.filter((q) => q.contexts.includes(c)).length, c).toBeGreaterThanOrEqual(3)
    expect(ORIGINAL.every((q) => q.author === null)).toBe(true)
  })
})

describe('phrase du jour', () => {
  it('nouvelle phrase à chaque ouverture (≥ 3 h), aucune répétition avant d’avoir fait le tour', () => {
    let rot = empty
    let t = 1_000_000
    const seen: string[] = []
    const total = ALL_QUOTES.filter((q) => q.contexts.includes('daily')).length
    for (let i = 0; i < total; i++) {
      const r = dailyQuote(rot, t)
      seen.push(r.quote.id)
      rot = r.rotation
      t += 4 * H
    }
    expect(new Set(seen).size).toBe(total)
    // Le tour suivant recommence sans répéter immédiatement la dernière phrase.
    const next = dailyQuote(rot, t)
    expect(next.quote.id).not.toBe(seen.at(-1))
  })
  it('réouverture rapide → même phrase', () => {
    const a = dailyQuote(empty, 1_000_000)
    const b = dailyQuote(a.rotation, 1_000_000 + H)
    expect(b.quote.id).toBe(a.quote.id)
  })
  it('phrases de situation en rotation', () => {
    const a = contextualQuote(empty, 'record')
    const b = contextualQuote(a.rotation, 'record')
    expect(a.quote.id).not.toBe(b.quote.id)
    expect(a.quote.contexts).toContain('record')
  })
})

describe('situation', () => {
  it('séance faite / record / absence / séance ratée', () => {
    const d = fresh()
    expect(currentSituation(d, at('2027-01-13'), at('2027-01-09').getTime()).context).toBe('absent')
    d.workouts = [workout('2027-01-11', 'A', { squat: sets(60, 8) })]
    expect(currentSituation(d, at('2027-01-11'), 0).context).toBe('workoutDone')
    d.workouts.push(workout('2027-01-13', 'A', { squat: sets(70, 8) }))
    expect(currentSituation(d, at('2027-01-13'), 0).context).toBe('record')
    const m = applyPlan(fresh(), '2027-01-11', [{ date: '2027-01-11', slot: 'soir' }])
    expect(currentSituation(m, at('2027-01-12'), at('2027-01-11').getTime()).context).toBe('missed')
  })
  it('prise de poids sur la semaine écoulée', () => {
    const d = fresh()
    d.weights = [{ date: '2027-01-04', kg: 55 }, { date: '2027-01-11', kg: 55.4 }]
    expect(currentSituation(d, at('2027-01-19'), at('2027-01-18').getTime()).context).toBe('weightUp')
  })
  it('semaine de décharge', () => {
    expect(currentSituation(fresh(), at('2027-02-23'), at('2027-02-22').getTime()).context).toBe('deload')
  })
})
