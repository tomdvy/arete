/**
 * Navigation : libellés et icônes des onglets, touche de commande du système.
 */
import type { Tab } from '../store/ui'
import type { IconName } from './Icon'

export const TABS: Record<Tab, { label: string; icon: IconName }> = {
  home: { label: 'Accueil', icon: 'home' },
  play: { label: 'Jouer', icon: 'play' },
  planning: { label: 'Planning', icon: 'calendar' },
  body: { label: 'Corps', icon: 'scale' },
  balance: { label: 'Équilibre', icon: 'handstand' },
  career: { label: 'Carrière', icon: 'chart' },
  trophies: { label: 'Trophées', icon: 'trophy' },
  collection: { label: 'Collection', icon: 'chest' },
}

/** ⌘ sur Mac, Ctrl ailleurs (affichage des raccourcis). */
export const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl'
