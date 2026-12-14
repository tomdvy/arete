/**
 * Ouverture d'un coffre : il tombe, tremble (plus longtemps s'il est rare),
 * le couvercle saute, l'objet monte. La lueur de la fente trahit la rareté
 * avant l'ouverture. Clic / Échap : on saute directement à l'objet.
 */
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Continue } from '../fx/Continue'
import { Embers } from '../fx/Embers'
import { usePhases, type FxProps } from '../fx/timing'
import { sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { RARITY_LABEL } from '../ui/game'
import { Button } from '../ui/kit'
import { equip, setBackground, setTitle } from './actions'
import { ChestArt } from './ChestArt'
import { RARITY_HEX } from './palette'
import { ItemArt } from './ItemArt'
import { KIND_LABEL, RARITY_RANK, SLOT_LABEL } from './items'
import type { ChestRoll } from './loot'
import { useGame } from './useGame'

/** Durée du tremblement selon la rareté (ms). */
const SHAKE = { commun: 500, rare: 800, epique: 1200, legendaire: 1700 } as const

const SOURCE_LABEL: Record<ChestRoll['source'], string> = { match: 'Coffre de match', lune: 'Coffre de la Lune de sang', boss: 'Coffre de boss' }

export function ChestFx({ roll, skip, reduced, onIdle, onClose }: FxProps & { roll: ChestRoll }) {
  const level = RARITY_RANK[roll.rarity]
  const shake = SHAKE[roll.rarity]
  // 0 chute · 1 tremblement · 2 ouverture · 3 objet
  const phase = usePhases([450, 450 + shake, 450 + shake + 380], skip, reduced)
  const { look } = useGame()
  const apply = useStore((s) => s.apply)
  const toast = useUI((s) => s.toast)
  const item = roll.item
  const color = RARITY_HEX[roll.rarity]

  useEffect(() => {
    if (skip || reduced) return
    if (phase === 1) sound.rattle(level)
    if (phase === 2) sound.chest(level)
  }, [phase, level, skip, reduced])
  useEffect(() => {
    if (phase >= 3) onIdle()
  }, [phase, onIdle])

  const use = () => {
    if (!item) return
    if (item.kind === 'gear' && item.slot) apply((d) => equip(d, item.slot!, item.id))
    else if (item.kind === 'title') apply((d) => setTitle(d, item.id))
    else if (item.kind === 'background') apply((d) => setBackground(d, item.id))
    toast(`${item.name} : c’est fait`, 'check', 'gold')
    onClose()
  }
  const useLabel = item?.kind === 'gear' ? 'Équiper' : item?.kind === 'title' ? 'Afficher ce titre' : item?.kind === 'background' ? 'Mettre en fond' : null

  return (
    <div className={`chest-fx r-${roll.rarity}`} style={{ '--rar': color, '--lvl': level } as React.CSSProperties}>
      <div className="chest-rays" data-on={phase >= 2} aria-hidden="true" />
      {phase >= 2 && !reduced && !skip && <motion.div className="fx-flash" style={{ background: color }} initial={{ opacity: 0.8 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />}
      {phase >= 2 && !reduced && level >= 2 && <Embers colors={[color, '#f3eee6', '#e0233f']} count={level === 3 ? 220 : 130} />}

      <header className="chest-head">
        <span className="eyebrow">{SOURCE_LABEL[roll.source]}</span>
        <motion.h1
          className="goth-title chest-title"
          initial={false}
          animate={{ opacity: phase >= 2 ? 1 : 0.35 }}
        >
          {phase >= 2 ? `Coffre ${RARITY_LABEL[roll.rarity].toLowerCase()}` : 'Coffre'}
        </motion.h1>
        <div className="chest-reasons">
          {roll.reasons.map((r) => <span key={r} className="chip">{r}</span>)}
          {roll.pity && <span className="chip">Patience récompensée : épique garanti</span>}
        </div>
      </header>

      <div className="chest-stage">
        <motion.div
          className="chest-box"
          initial={reduced || skip ? false : { y: -320, opacity: 0 }}
          animate={phase >= 3 ? { y: 90, opacity: 0, scale: 0.8 } : { y: 0, opacity: 1, scale: 1 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 18 }}
        >
          <ChestArt rarity={roll.rarity} open={phase >= 2} shaking={phase === 1} reduced={reduced} />
        </motion.div>

        {phase >= 3 && (
          <motion.div
            className="chest-item"
            onClick={(e) => e.stopPropagation()}
            initial={reduced || skip ? false : { y: 90, opacity: 0, scale: 0.7 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 17 }}
          >
            {item ? (
              <>
                <ItemArt item={item} look={look} reduced={reduced} />
                <div className="chest-item-text">
                  <span className="eyebrow">{KIND_LABEL[item.kind]}{item.slot ? ` · ${SLOT_LABEL[item.slot]}` : ''} · <b style={{ color: RARITY_HEX[item.rarity] }}>{RARITY_LABEL[item.rarity]}</b></span>
                  <h2 className="goth">{item.name}</h2>
                  <p className="small muted">{item.text}</p>
                  {useLabel && <Button variant="ghost" onClick={(e) => { e.stopPropagation(); use() }}>{useLabel}</Button>}
                </div>
              </>
            ) : (
              <div className="chest-item-text">
                <h2 className="goth">Tout est à toi</h2>
                <p className="small muted">Cette rareté n’a plus de secret. Le coffre ne contenait que de l’encre.</p>
              </div>
            )}
          </motion.div>
        )}
      </div>
      <Continue onClose={onClose} show={phase >= 3} />
    </div>
  )
}
