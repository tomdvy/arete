/**
 * « Avant / Maintenant » : l'avatar du jour 1 à côté de celui d'aujourd'hui.
 */
import { currentWeight } from '../core/weight'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Modal } from '../ui/kit'
import { kg } from '../ui/format'
import { Avatar } from './Avatar'
import { FIRST_LOOK } from './look'
import { useGame } from './useGame'

export function BeforeAfterModal() {
  const modal = useUI((s) => s.modal)
  const close = useUI((s) => s.closeModal)
  return (
    <Modal open={modal?.id === 'beforeAfter'} onClose={close} title="Avant / Maintenant" eyebrow="Transformation" size="lg">
      <BeforeAfterBody />
    </Modal>
  )
}

function BeforeAfterBody() {
  const data = useStore((s) => s.data)
  const reduced = useReducedMotion()
  const { look, gear } = useGame()
  const first = data.workouts[0]?.date
  const now = currentWeight(data.weights, data.profile.startWeightKg)
  const diff = now - data.profile.startWeightKg
  return (
    <div className="ba">
      <figure className="ba-side is-before">
        <Avatar look={FIRST_LOOK} reduced pose="stand" title="Ton avatar au premier jour" />
        <figcaption>
          <span className="eyebrow">Jour 1{first ? ` · ${new Date(first).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : ''}</span>
          <strong className="num">{kg(data.profile.startWeightKg)} <small>kg</small></strong>
        </figcaption>
      </figure>
      <div className="ba-arrow" aria-hidden="true">
        <span className="goth">→</span>
        <span className={`num ${diff > 0 ? 'win' : 'faint'}`}>{diff > 0 ? '+' : ''}{diff.toFixed(1).replace('.', ',')} kg</span>
        <span className="num small faint">Force +{Math.round(look.strength * 50)} %</span>
        <span className="num small faint">Cou +{Math.round(look.neck * 60)} %</span>
      </div>
      <figure className="ba-side is-after">
        <Avatar look={look} gear={gear} pose="flex" reduced={reduced} title="Ton avatar aujourd’hui" />
        <figcaption>
          <span className="eyebrow accent">Maintenant</span>
          <strong className="num">{kg(now)} <small>kg</small></strong>
        </figcaption>
      </figure>
    </div>
  )
}
