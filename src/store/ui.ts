/**
 * État de l'interface (non sauvegardé) : onglet actif, fenêtre ouverte,
 * notifications éphémères, file des animations de récompense.
 */
import type { BossHit, BossState } from '../game/bosses'
import type { ChestRoll } from '../game/loot'
import { create } from 'zustand'
import type { WorkoutResult } from '../core/actions'
import type { EloFrame } from '../core/elo'

/** Onglets de la barre latérale, dans l'ordre des raccourcis 1 à 8. */
export type CollectionView = 'wardrobe' | 'story' | 'bestiary' | 'pages'
export type Tab = 'home' | 'play' | 'planning' | 'body' | 'balance' | 'career' | 'trophies' | 'collection'
export const TAB_ORDER: Tab[] = ['home', 'play', 'planning', 'body', 'balance', 'career', 'trophies', 'collection']

export type ModalId =
  | { id: 'lobby' }
  | { id: 'weigh' }
  | { id: 'settings' }
  | { id: 'exercise'; exerciseId: string }
  | { id: 'badge'; badgeId: string }
  | { id: 'review'; weekStart: string }
  | { id: 'palette' }
  | { id: 'shortcuts' }
  | { id: 'beforeAfter' }

/**
 * Animations de récompense, jouées une par une dans l'ordre d'arrivée.
 * Chacune se passe d'un clic ou d'Échap.
 */
export type Fx =
  | { kind: 'matchEnd'; result: WorkoutResult; frames: EloFrame[]; streak: number }
  | { kind: 'elo'; frames: EloFrame[]; nextHint?: string; streak: number }
  | { kind: 'promotion'; fromTier: number; toTier: number }
  | { kind: 'demotion'; fromTier: number; toTier: number }
  | { kind: 'stage'; stage: number }
  | { kind: 'badges'; ids: string[] }
  | { kind: 'streakLost'; best: number; lost: number }
  | { kind: 'weight'; milestone: number }
  | { kind: 'quests' }
  | { kind: 'chest'; roll: ChestRoll }
  | { kind: 'chapter'; index: number }
  | { kind: 'boss'; boss: BossState; from: number; hits: BossHit[] }

/** Petit gain non bloquant (quêtes, pesée, handstand) affiché près du rang. */
export interface MiniPr {
  id: number
  frames: EloFrame[]
}

export interface Toast {
  id: number
  text: string
  icon?: string
  tone?: 'win' | 'loss' | 'gold'
}

interface UIState {
  tab: Tab
  modal: ModalId | null
  fx: Fx[]
  mini: MiniPr | null
  toasts: Toast[]
  /** Écran de séance en cours affiché (sinon réduit dans la barre du haut). */
  workoutOpen: boolean
  setWorkoutOpen: (open: boolean) => void
  setTab: (tab: Tab) => void
  /** Vue de l'écran Collection (garde-robe, récit, bestiaire, pages). */
  collectionView: CollectionView
  openCollection: (view: CollectionView) => void
  openModal: (m: ModalId) => void
  closeModal: () => void
  /** Ajoute des animations à la file. */
  pushFx: (...items: Fx[]) => void
  /** Retire l'animation en cours (passée ou terminée). */
  nextFx: () => void
  /** Affiche un petit gain de PR non bloquant (remplace le précédent). */
  showMini: (frames: EloFrame[]) => void
  toast: (text: string, icon?: string, tone?: Toast['tone']) => void
}

let miniId = 0

let toastId = 0

export const useUI = create<UIState>((set) => ({
  tab: 'home',
  modal: null,
  fx: [],
  mini: null,
  toasts: [],
  workoutOpen: false,
  setWorkoutOpen: (workoutOpen) => set({ workoutOpen }),
  setTab: (tab) => set({ tab }),
  collectionView: 'wardrobe',
  openCollection: (collectionView) => set({ collectionView, tab: 'collection' }),
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),
  pushFx: (...items) => set((s) => ({ fx: [...s.fx, ...items] })),
  nextFx: () => set((s) => ({ fx: s.fx.slice(1) })),
  showMini: (frames) => {
    const id = ++miniId
    set({ mini: { id, frames } })
    setTimeout(() => set((s) => (s.mini?.id === id ? { mini: null } : {})), 3400)
  },
  toast: (text, icon, tone) => {
    const id = ++toastId
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, icon, tone }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200)
  },
}))
