/** Scène 3D (version provisoire, remplacée à l'étape 4). */
import { useEffect } from 'react'
import { useUI } from '../store/ui'

export default function TempleScene() {
  useEffect(() => { useUI.getState().setScene({ sceneReady: true }) }, [])
  return <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 70% at 50% 10%, #5a4426, #1a140d 55%, #0b0a09)' }} />
}
