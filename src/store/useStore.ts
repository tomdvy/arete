/**
 * Store global (Zustand). Les données (`data`) sont sauvegardées
 * automatiquement dans IndexedDB à chaque modification.
 * Toute la logique est dans `core/actions.ts` : ici, on ne fait que brancher.
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import * as A from '../core/actions'
import { migrate } from '../core/backup'
import { createDefaultData } from '../core/defaults'
import { today } from '../core/dates'
import { dailyQuote } from '../core/messages'
import type { AppData } from '../core/types'
import type { Quote } from '../data/quotes'
import { appStorage } from './storage'

interface Session {
  /** Ouverture précédente (pour détecter une absence de 3 jours). */
  previousOpen: number
  /** Phrase du jour affichée pendant cette ouverture. */
  quote: Quote | null
  /** Données chargées depuis IndexedDB. */
  hydrated: boolean
}

export interface Store extends Session {
  data: AppData
  /** Applique une action pure aux données. */
  apply: (fn: (d: AppData) => AppData) => void
  /** À appeler au lancement de l'app. */
  open: (now?: Date) => void
  finishWorkout: (now?: Date) => A.WorkoutResult | null
  importData: (data: AppData) => void
  reset: () => void
}

export const useStore = create<Store>()(
  persist(
    (setState, getState) => ({
      data: createDefaultData(),
      previousOpen: 0,
      quote: null,
      hydrated: false,

      apply: (fn) => setState((s) => ({ data: fn(s.data) })),

      open: (now = new Date()) => {
        const data = A.ensureWeekPlan(getState().data, now)
        const { quote, rotation } = dailyQuote(data.quotes, now.getTime())
        setState({
          previousOpen: data.lastOpenedAt,
          quote,
          data: { ...data, quotes: rotation, lastOpenedAt: now.getTime() },
        })
      },

      finishWorkout: (now = new Date()) => {
        const { data, result } = A.finishWorkout(getState().data, now)
        setState({ data })
        return result
      },

      importData: (data) => setState({ data: migrate(data as unknown as Record<string, unknown>) }),

      reset: () => setState({ data: createDefaultData() }),
    }),
    {
      name: 'arete-data',
      version: 1,
      storage: createJSONStorage(() => appStorage),
      // On ne sauvegarde que les données, pas l'état de la session.
      partialize: (s) => ({ data: s.data }),
      merge: (persisted, current) => {
        const p = persisted as { data?: Record<string, unknown> } | undefined
        return { ...current, data: p?.data ? migrate(p.data, true) : current.data }
      },
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true })
      },
    },
  ),
)

/** Date du jour, pratique dans les composants. */
export const todayISO = () => today()
