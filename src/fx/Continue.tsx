import { motion } from 'motion/react'
import { Button, Kbd } from '../ui/kit'

/** Bouton « Continuer » des écrans d'animation (Entrée), avec l'aide « Échap passer ». */
export function Continue({ onClose, label = 'Continuer', show = true }: { onClose: () => void; label?: string; show?: boolean }) {
  return (
    <motion.div className="fx-actions" initial={{ opacity: 0, y: 8 }} animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }} transition={{ duration: 0.25 }}>
      <Button variant="primary" size="lg" kbd="Entrée" onClick={(e) => { e.stopPropagation(); onClose() }} disabled={!show}>{label}</Button>
      <span className="tiny faint"><Kbd>Échap</Kbd> passer</span>
    </motion.div>
  )
}

