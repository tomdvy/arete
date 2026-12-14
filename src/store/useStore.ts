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
import { contextualQuote, currentSituation, dailyQuote, type Situation } from '../core/messages'
import type { AppData } from '../core/types'
import type { Quote, QuoteContext } from '../data/quotes'
import { appStorage } from './storage'

interface Session {
  /** Ouverture précédente (pour détecter une absence de 3 jours). */
  previousOpen: number
  /** Phrase du jour affichée pendant cette ouverture. */
  quote: Quote | null
  /** Situation détectée à l'ouverture (séance ratée, retour, record…) et sa phrase. */
  situation: (Situation & { quote: Quote }) | null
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
  /** Tire la phrase suivante d'un contexte (sans répétition). */
  pickQuote: (ctx: QuoteContext) => Quote
  importData: (data: AppData) => void
  reset: () => void
}

export const useStore = create<Store>()(
  persist(
    (setState, getState) => ({
      data: createDefaultData(),
      previousOpen: 0,
      quote: null,
      situation: null,
      hydrated: false,

      apply: (fn) => setState((s) => ({ data: fn(s.data) })),

      open: (now = new Date()) => {
        const data = A.ensureWeekPlan(getState().data, now)
        const daily = dailyQuote(data.quotes, now.getTime())
        const sit = currentSituation(data, now, data.lastOpenedAt)
        let rotation = daily.rotation
        let situation: Store['situation'] = null
        if (sit.context !== 'daily') {
          const c = contextualQuote(rotation, sit.context)
          rotation = c.rotation
          situation = { ...sit, quote: c.quote }
        }
        setState({
          previousOpen: data.lastOpenedAt,
          quote: daily.quote,
          situation,
          data: { ...data, quotes: rotation, lastOpenedAt: now.getTime() },
        })
      },

      finishWorkout: (now = new Date()) => {
        const { data, result } = A.finishWorkout(getState().data, now)
        if (!result) {
          setState({ data })
          return result
        }
        // La situation du jour change (séance faite, record) : on met à jour
        // la phrase contextuelle de l'accueil pour qu'elle suive le moment.
        const sit = currentSituation(data, now, getState().previousOpen)
        if (sit.context === 'daily') {
          setState({ data, situation: null })
        } else {
          const c = contextualQuote(data.quotes, sit.context)
          setState({ data: { ...data, quotes: c.rotation }, situation: { ...sit, quote: c.quote } })
        }
        return result
      },

      pickQuote: (ctx) => {
        const { quote, rotation } = contextualQuote(getState().data.quotes, ctx)
        setState((st) => ({ data: { ...st.data, quotes: rotation } }))
        return quote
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
