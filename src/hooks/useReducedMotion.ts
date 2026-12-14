/**
 * « Mouvement réduit » : réglage de l'app, ou celui du Mac en mode automatique.
 */
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'

const QUERY = '(prefers-reduced-motion: reduce)'

export function useReducedMotion(): boolean {
  const pref = useStore((s) => s.data.settings.motion)
  const [system, setSystem] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(QUERY).matches)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const mq = matchMedia(QUERY)
    const on = () => setSystem(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return pref === 'reduced' || (pref === 'auto' && system)
}
