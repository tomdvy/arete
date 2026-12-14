/**
 * État partagé de la caméra, lu à chaque image (sans re-rendu React).
 * `progress` avance le long du parcours (0 = parvis … 7 = sanctuaire).
 */
export const rig = {
  progress: 2,
  /** La caméra est-elle en mouvement (transition ou visite) ? */
  moving: false,
  /** Décalage optique vertical (−1…1) : remonte le sujet dans le cadre. */
  lensShift: 0.5,
  /** Instant (ms) de la dernière demande d'image rapide. */
  wakeUntil: 0,
  /** Embrasement des braseros (0–1) : la flamme monte après une victoire. */
  flare: 0,
}

/** Demande des images fluides pendant `ms` millisecondes. */
export function wake(ms = 1200) {
  rig.wakeUntil = Math.max(rig.wakeUntil, performance.now() + ms)
}
