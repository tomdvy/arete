/** Visite d'intro (version provisoire, remplacée à l'étape 5). */
import * as A from '../core/actions'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Button } from '../ui/kit'

export function Intro() {
  const apply = useStore((s) => s.apply)
  const setMode = useUI((s) => s.setMode)
  return (
    <div className="loader" style={{ background: 'transparent' }}>
      <Button variant="primary" onClick={() => { apply((x) => A.updateSettings(x, { introSeen: true })); setMode('app') }}>Entrer</Button>
    </div>
  )
}
