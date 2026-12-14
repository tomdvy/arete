import 'fake-indexeddb/auto'
import { get, set } from 'idb-keyval'
import { describe, expect, it } from 'vitest'
import * as A from '../../core/actions'
import { useStore } from '../useStore'

const flush = () => new Promise((r) => setTimeout(r, 20))

describe('store persistant', () => {
  it('sauvegarde dans IndexedDB et recharge, séance en cours comprise', async () => {
    const s = useStore.getState()
    s.apply((d) => A.addWeight(d, 55.6, '2027-01-04'))
    s.apply((d) => A.startWorkout(d, 'A', false, new Date(2027, 0, 4, 18)))
    await flush()

    const raw = JSON.parse((await get<string>('arete-data'))!)
    expect(raw.state.data.weights).toEqual([{ date: '2027-01-04', kg: 55.6 }])
    expect(raw.state.quote).toBeUndefined() // l'état de session n'est pas sauvegardé

    // Simule une réouverture de l'app : on modifie la base directement, puis on recharge.
    raw.state.data.weights.push({ date: '2027-01-06', kg: 55.9 })
    await set('arete-data', JSON.stringify(raw))
    await useStore.persist.rehydrate()
    expect(useStore.getState().data.weights).toHaveLength(2)
    expect(useStore.getState().data.active?.type).toBe('A')
    expect(useStore.getState().hydrated).toBe(true)
  })
  it('ouverture : phrase du jour + mémorise l’ouverture précédente', () => {
    useStore.setState((s) => ({ data: { ...s.data, lastOpenedAt: 123 } }))
    useStore.getState().open(new Date(2027, 0, 5))
    const st = useStore.getState()
    expect(st.quote?.text).toBeTruthy()
    expect(st.previousOpen).toBe(123)
    expect(st.data.lastOpenedAt).toBe(new Date(2027, 0, 5).getTime())
  })
  it('terminer une séance via le store', () => {
    useStore.getState().apply((d) => A.toggleSetDone(d, 0, 0))
    const r = useStore.getState().finishWorkout(new Date(2027, 0, 4, 19))
    expect(r?.xp).toBeGreaterThan(0)
    expect(useStore.getState().data.workouts).toHaveLength(1)
    expect(useStore.getState().data.active).toBeNull()
  })
})
