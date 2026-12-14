/**
 * État du jeu calculé pour l'interface : apparence de l'avatar, objets
 * possédés, équipement réellement porté (seulement ce qui est possédé).
 */
import { useMemo } from 'react'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { ITEM, type GearSlot } from './items'
import { ownedIds } from './inventory'
import { computeLook } from './look'

export function useGame() {
  const data = useStore((s) => s.data)
  const { date } = useDerived()
  return useMemo(() => {
    const owned = ownedIds(data, date)
    const gear: Partial<Record<GearSlot, string>> = {}
    for (const [slot, id] of Object.entries(data.game.equipped)) {
      if (owned.has(id) && ITEM[id]?.slot === slot) gear[slot as GearSlot] = id
    }
    const title = data.game.title && owned.has(data.game.title) ? ITEM[data.game.title] : null
    const background = owned.has(data.game.background) ? data.game.background : 'nuit'
    const emotes = [...owned].map((id) => ITEM[id]).filter((i) => i?.kind === 'emote')
    return { look: computeLook(data, date), owned, gear, title, background, emotes }
  }, [data, date])
}
