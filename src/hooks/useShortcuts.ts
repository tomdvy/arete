/**
 * Raccourcis clavier globaux (hors match en cours, qui a les siens).
 * Ignorés pendant la saisie dans un champ.
 */
import { useEffect } from 'react'
import { useStore } from '../store/useStore'
import { TAB_ORDER, useUI } from '../store/ui'

/** La cible est-elle un champ de saisie ? */
export function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState()
      const mod = e.metaKey || e.ctrlKey

      // ⌘K : palette, depuis n'importe où (même pendant une saisie).
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (ui.modal?.id === 'palette') ui.closeModal()
        else ui.openModal({ id: 'palette' })
        return
      }
      if (mod && e.key === ',') {
        e.preventDefault()
        ui.openModal({ id: 'settings' })
        return
      }
      if (mod || e.altKey || isTyping(e)) return
      // Un match ouvert, une fenêtre ou une animation : leurs propres touches.
      if (ui.workoutOpen || ui.modal || ui.fx.length) return

      const n = Number(e.key)
      if (n >= 1 && n <= TAB_ORDER.length) {
        e.preventDefault()
        ui.setTab(TAB_ORDER[n - 1])
        return
      }
      const k = e.key.toLowerCase()
      if (k === 'l') {
        e.preventDefault()
        if (useStore.getState().data.active) ui.setWorkoutOpen(true)
        else ui.openModal({ id: 'lobby' })
      } else if (k === 'p') {
        e.preventDefault()
        ui.openModal({ id: 'weigh' })
      } else if (e.key === '?') {
        e.preventDefault()
        ui.openModal({ id: 'shortcuts' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
