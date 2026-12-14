/**
 * Laboratoire de l'avatar (développement seulement) : ?lab dans l'URL.
 * Montre l'avatar à différents stades, poses et équipements.
 */
import { Avatar } from '../game/Avatar'
import type { GearSlot } from '../game/items'
import { FIRST_LOOK, type Look } from '../game/look'
import type { PoseName } from '../game/rig'

const L = (p: Partial<Look>): Look => ({ ...FIRST_LOOK, ...p })

const CASES: { label: string; look: Look; pose?: PoseName; gear?: Partial<Record<GearSlot, string>>; sweat?: number; shade?: boolean }[] = [
  { label: 'départ 55 kg · Fer', look: FIRST_LOOK },
  { label: '58 kg · Argent', look: L({ mass: 0.45, strength: 0.4, neck: 0.4, aura: 0.3, rank: 2, mood: 'fier' }) },
  { label: '62 kg · Diamant', look: L({ mass: 1, strength: 0.85, neck: 0.9, aura: 0.7, rank: 5, mood: 'fier' }) },
  { label: 'las', look: L({ mass: 0.3, strength: 0.2, rank: 1, aura: 0.15, mood: 'las' }), pose: 'tired' },
  { label: 'flex', look: L({ mass: 0.7, strength: 0.6, neck: 0.5, aura: 0.5, rank: 3 }), pose: 'flex', gear: { mains: 'bandes', tete: 'bandeau-rouge' } },
  { label: 'garde + sueur', look: L({ mass: 0.6, strength: 0.5, rank: 3, aura: 0.4 }), pose: 'guard', sweat: 1, gear: { mains: 'bandes-rouges' } },
  { label: 'victoire', look: L({ mass: 0.8, strength: 0.7, rank: 6, aura: 0.85 }), pose: 'victory', gear: { dos: 'cape-dechiree', cou: 'echarpe' } },
  { label: 'rugir', look: L({ mass: 0.9, strength: 0.9, neck: 1, rank: 7, aura: 1 }), pose: 'roar', gear: { dos: 'ailes', tete: 'couronne', peau: 'sceau', mains: 'gantelets' } },
  { label: 'manteau + harnais', look: L({ mass: 0.6, strength: 0.5, rank: 4, aura: 0.6 }), gear: { dos: 'manteau', torse: 'harnais', cou: 'collier', tete: 'masque', mains: 'brassards' } },
  { label: 'chaînes + ronces', look: L({ mass: 0.5, strength: 0.5, rank: 3, aura: 0.45 }), gear: { torse: 'chaines-x', peau: 'ronces', cou: 'chaine-cou', tete: 'bandeau-noir' } },
  { label: 'bandages + balafre', look: L({ mass: 0.5, strength: 0.6, rank: 2, aura: 0.3 }), pose: 'crack', gear: { torse: 'bandages', peau: 'balafre', tete: 'bandeau-blanc' } },
  { label: 'ombre (boss)', look: L({ mass: 1.1, strength: 1, neck: 1, rank: 7, aura: 1 }), pose: 'roar', shade: true },
]

export function AvatarLab() {
  return (
    <div className="lab">
      {CASES.map((c) => (
        <figure key={c.label}>
          <Avatar look={c.look} pose={c.pose} gear={c.gear} sweat={c.sweat} shade={c.shade ? { horns: 1, eyes: 4, spikes: true } : undefined} />
          <figcaption>{c.label}</figcaption>
        </figure>
      ))}
    </div>
  )
}
