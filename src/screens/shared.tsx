/**
 * Éléments partagés entre les écrans.
 */
import { motion } from 'motion/react'
import type { ReactNode } from 'react'

/** En-tête d'écran : sur-titre, grand titre gravé, sous-titre et actions. */
export function ScreenHeader({ eyebrow, title, sub, actions }: { eyebrow?: string; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <motion.header
      className="screen-header"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="grow">
        {eyebrow && <div className="eyebrow" style={{ textShadow: '0 1px 8px rgba(0,0,0,.9)' }}>{eyebrow}</div>}
        <h1 className="screen-title" style={{ marginTop: eyebrow ? 6 : 0 }}>{title}</h1>
        {sub && <p className="screen-sub">{sub}</p>}
      </div>
      {actions && <div className="row" style={{ gap: 8, alignSelf: 'flex-start' }}>{actions}</div>}
    </motion.header>
  )
}
