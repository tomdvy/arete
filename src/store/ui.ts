/**
 * État de l'interface (non sauvegardé) : onglet actif, feuilles ouvertes,
 * notifications éphémères, célébrations.
 */
import { create } from 'zustand'
import type { WorkoutResult } from '../core/actions'

export type Tab = 'today' | 'workouts' | 'body' | 'handstand' | 'pantheon'

export type SheetId =
  | { id: 'weigh' }
  | { id: 'week' }
  | { id: 'settings' }
  | { id: 'exercise'; exerciseId: string }
  | { id: 'startWorkout' }
  | { id: 'badge'; badgeId: string }
  | { id: 'review'; weekStart: string }
  | { id: 'ranks' }

export type Celebration =
  | { kind: 'workout'; result: WorkoutResult }
  | { kind: 'stage'; stage: number }
  | { kind: 'badge'; badgeIds: string[] }

export interface Toast {
  id: number
  text: string
  icon?: string
}

interface UIState {
  /** null = intro / chargement. */
  tab: Tab
  mode: 'loading' | 'intro' | 'app'
  sheet: SheetId | null
  celebration: Celebration | null
  toasts: Toast[]
  /** Scène 3D prête (premier rendu effectué) et progression du chargement (0–1). */
  sceneReady: boolean
  sceneProgress: number
  setScene: (patch: { sceneReady?: boolean; sceneProgress?: number }) => void
  /** Écran de séance en cours affiché (sinon réduit). */
  workoutOpen: boolean
  setWorkoutOpen: (open: boolean) => void
  setTab: (tab: Tab) => void
  setMode: (mode: UIState['mode']) => void
  openSheet: (sheet: SheetId) => void
  closeSheet: () => void
  celebrate: (c: Celebration) => void
  endCelebration: () => void
  toast: (text: string, icon?: string) => void
}

let toastId = 0

export const useUI = create<UIState>((set) => ({
  tab: 'today',
  mode: 'loading',
  sheet: null,
  celebration: null,
  toasts: [],
  workoutOpen: false,
  sceneReady: false,
  sceneProgress: 0,
  setScene: (patch) => set(patch),
  setWorkoutOpen: (workoutOpen) => set({ workoutOpen }),
  setTab: (tab) => set({ tab }),
  setMode: (mode) => set({ mode }),
  openSheet: (sheet) => set({ sheet }),
  closeSheet: () => set({ sheet: null }),
  celebrate: (celebration) => set({ celebration }),
  endCelebration: () => set({ celebration: null }),
  toast: (text, icon) => {
    const id = ++toastId
    set((s) => ({ toasts: [...s.toasts, { id, text, icon }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2800)
  },
}))
