/**
 * Aperçu d'un objet : l'avatar qui le porte (équipement, geste), la plaque
 * du titre, une vignette du fond, ou la page perdue.
 */
import { Avatar } from './Avatar'
import { Backdrop } from './Backdrop'
import type { Item } from './items'
import type { Look } from './look'
import type { PoseName } from './rig'

export function ItemArt({ item, look, reduced, locked = false }: { item: Item; look: Look; reduced?: boolean; locked?: boolean }) {
  if (locked) {
    return (
      <div className={`item-art is-locked kind-${item.kind}`} aria-hidden="true">
        <span className="goth">?</span>
      </div>
    )
  }
  switch (item.kind) {
    case 'gear':
      return (
        <div className={`item-art kind-gear slot-${item.slot}`}>
          <Avatar look={look} gear={{ [item.slot!]: item.id }} pose={item.slot === 'mains' ? 'flex' : 'stand'} reduced={reduced} />
        </div>
      )
    case 'emote':
      return (
        <div className="item-art kind-emote">
          <Avatar look={look} pose={(item.pose ?? 'flex') as PoseName} reduced={reduced} />
        </div>
      )
    case 'background':
      return (
        <div className="item-art kind-background">
          <Backdrop id={item.id} align="xMinYMid" />
        </div>
      )
    case 'title':
      return (
        <div className={`item-art kind-title r-${item.rarity}`}>
          <span className="title-plate">{item.name}</span>
        </div>
      )
    case 'page':
      return (
        <div className="item-art kind-page">
          <p>{item.text.split('. ')[0]}.</p>
        </div>
      )
  }
}
