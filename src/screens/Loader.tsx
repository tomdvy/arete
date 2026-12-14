/**
 * Écran de chargement : le nom gravé, une barre en méandre, la phrase du jour.
 * Première visite → « Entrer dans le temple » (visite guidée).
 * Visites suivantes → « Accès direct » au tableau de bord, ou revoir la visite.
 */
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { startAmbience } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Button, Meander, QuoteBlock } from '../ui/kit'

export function Loader() {
  const hydrated = useStore((s) => s.hydrated)
  const introSeen = useStore((s) => s.data.settings.introSeen)
  const quote = useStore((s) => s.quote)
  const { sceneReady, sceneProgress, setMode } = useUI()
  const [fonts, setFonts] = useState(false)
  useEffect(() => { void document.fonts?.ready.then(() => setFonts(true)) }, [])

  // Progression : données (20 %), polices (20 %), scène 3D (60 %).
  const progress = (hydrated ? 0.2 : 0) + (fonts ? 0.2 : 0) + (sceneReady ? 0.6 : sceneProgress * 0.55)
  const ready = hydrated && fonts && sceneReady

  const enter = (mode: 'intro' | 'app') => {
    startAmbience()
    setMode(mode)
  }

  // Ouverture par un raccourci de l'icône : on entre directement, sans attendre un geste.
  const shortcut = introSeen && new URLSearchParams(location.search).has('action')
  useEffect(() => {
    if (shortcut && ready) setMode('app')
  }, [shortcut, ready, setMode])

  return (
    <motion.div className="loader" exit={{ opacity: 0, transition: { duration: 1.1, ease: [0.65, 0, 0.35, 1] } }}>
      <div className="loader-inner">
        <motion.div initial={{ opacity: 0, letterSpacing: '0.6em' }} animate={{ opacity: 1, letterSpacing: '0.32em' }} transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }} className="loader-title engraved">
          ΑΡΕΤΗ
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 1 }} className="eyebrow" style={{ color: 'var(--marble-3)' }}>
          L’excellence par l’effort répété
        </motion.div>
        <div style={{ width: 220, marginTop: 34 }}>
          <Meander value={progress} label="Chargement" />
          <div className="tiny muted num" style={{ textAlign: 'center', marginTop: 8 }}>{ready ? 'Le temple est prêt' : `${Math.round(progress * 100)} %`}</div>
        </div>
        {quote && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1.2 }} style={{ maxWidth: 380, textAlign: 'center', marginTop: 34 }}>
            <QuoteBlock quote={quote} size="sm" />
          </motion.div>
        )}
        <motion.div className="loader-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 12 }} transition={{ duration: 0.8 }}>
          {introSeen ? (
            <>
              <Button variant="primary" size="lg" block onClick={() => enter('app')} disabled={!ready}>Accès direct</Button>
              <Button variant="quiet" onClick={() => enter('intro')} disabled={!ready}>Revoir la visite du temple</Button>
            </>
          ) : (
            <Button variant="primary" size="lg" block onClick={() => enter('intro')} disabled={!ready}>Entrer dans le temple</Button>
          )}
        </motion.div>
      </div>
    </motion.div>
  )
}
