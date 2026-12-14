/**
 * Trophées : cartes à collectionner, de commun à légendaire.
 * Filtres par famille, progression vers les cartes verrouillées,
 * fiche détaillée (la carte se retourne).
 */
import { motion } from 'motion/react'
import { useState } from 'react'
import { BADGES, badgeContext, type Badge, type BadgeFamily } from '../core/badges'
import { formatShort } from '../core/dates'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { FAMILY_ICON, FAMILY_LABEL, RARITY, RARITY_COLOR, RARITY_LABEL, type Rarity } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Bar, Card, Modal, Segmented } from '../ui/kit'

export function Trophies() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const openModal = useUI((s) => s.openModal)
  const [family, setFamily] = useState<BadgeFamily | 'all'>('all')
  const ctx = badgeContext(data, d.date)
  const list = BADGES.filter((b) => family === 'all' || b.family === family)
  const unlocked = BADGES.filter((b) => data.badges[b.id]).length
  const byRarity = (r: Rarity) => BADGES.filter((b) => RARITY[b.tier] === r)

  return (
    <div className="screen col-stack">
      <Card tone="raised" className="trophy-head">
        <div className="row between wrap" style={{ gap: 20 }}>
          <div>
            <div className="eyebrow">Collection</div>
            <h2 className="card-title big"><span className="num">{unlocked}</span> / {BADGES.length} trophées</h2>
          </div>
          <div className="rarity-counts">
            {(['commun', 'rare', 'epique', 'legendaire'] as Rarity[]).map((r) => (
              <div key={r} className="rarity-count" style={{ '--rar': RARITY_COLOR[r] } as React.CSSProperties}>
                <span className="rar-gem" />
                <span className="small">{RARITY_LABEL[r]}</span>
                <b className="num">{byRarity(r).filter((b) => data.badges[b.id]).length}/{byRarity(r).length}</b>
              </div>
            ))}
          </div>
          <Segmented
            label="Famille"
            value={family}
            onChange={setFamily}
            options={[{ value: 'all', label: 'Tous' }, ...(Object.keys(FAMILY_LABEL) as BadgeFamily[]).map((f) => ({ value: f, label: FAMILY_LABEL[f] }))]}
          />
        </div>
      </Card>

      <div className="trophy-grid">
        {list.map((b, i) => (
          <TrophyCard key={b.id} badge={b} on={!!data.badges[b.id]} date={data.badges[b.id]} progress={b.progress(ctx)} delay={i * 0.02} onClick={() => openModal({ id: 'badge', badgeId: b.id })} />
        ))}
      </div>
    </div>
  )
}

/** Carte de trophée : cadre et halo de la couleur de rareté. */
export function TrophyCard({ badge, on, date, progress, delay = 0, onClick, size }: {
  badge: Badge
  on: boolean
  date?: string
  progress: number
  delay?: number
  onClick?: () => void
  size?: 'lg'
}) {
  const rarity = RARITY[badge.tier]
  return (
    <motion.button
      className={`trophy ${on ? 'on' : 'locked'} rar-${rarity} ${size ?? ''}`}
      style={{ '--rar': RARITY_COLOR[rarity] } as React.CSSProperties}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25 }}
      whileHover={{ y: -3 }}
      onClick={onClick}
      aria-label={`${badge.name}, ${RARITY_LABEL[rarity]}${on ? '' : ', verrouillé'}`}
    >
      <span className="trophy-rarity">{RARITY_LABEL[rarity]}</span>
      <span className="trophy-art">
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <path d="M40 4 L72 22 L72 58 L40 76 L8 58 L8 22 Z" className="t-hex" />
          <path d="M40 12 L65 26 L65 54 L40 68 L15 54 L15 26 Z" className="t-hex-in" />
        </svg>
        <Icon name={on ? FAMILY_ICON[badge.family] : 'lock'} size={size === 'lg' ? 46 : 28} className="trophy-icon" />
      </span>
      <span className="trophy-name">{badge.name}</span>
      <span className="trophy-desc">{badge.description}</span>
      {on ? (
        <span className="tiny faint">Obtenu le {date ? formatShort(date) : '—'}</span>
      ) : (
        <span className="trophy-progress"><Bar value={progress} thin ticks={1} label={`Progression : ${Math.round(progress * 100)} %`} /><span className="tiny faint num">{Math.round(progress * 100)} %</span></span>
      )}
    </motion.button>
  )
}

/** Fiche d'un trophée : la carte se retourne à l'ouverture. */
export function BadgeModal() {
  const modal = useUI((s) => s.modal)
  const closeModal = useUI((s) => s.closeModal)
  const data = useStore((s) => s.data)
  const d = useDerived()
  const b = modal?.id === 'badge' ? BADGES.find((x) => x.id === modal.badgeId) : null
  const on = b ? data.badges[b.id] : undefined
  const progress = b ? b.progress(badgeContext(data, d.date)) : 0
  return (
    <Modal open={!!b} onClose={closeModal} eyebrow={b ? `${FAMILY_LABEL[b.family]} · ${RARITY_LABEL[RARITY[b.tier]]}` : ''} title={b?.name ?? ''} size="sm">
      {b && (
        <div className="center col" style={{ alignItems: 'center' }}>
          <motion.div initial={{ rotateY: 180, scale: 0.7 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 14 }} style={{ perspective: 800 }}>
            <TrophyCard badge={b} on={!!on} date={on} progress={progress} size="lg" />
          </motion.div>
          <p className="small muted" style={{ marginTop: 6 }}>{on ? `Débloqué le ${formatShort(on)}` : `Progression : ${Math.round(progress * 100)} %`}</p>
        </div>
      )}
    </Modal>
  )
}
