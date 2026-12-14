/**
 * Parcours de la caméra dans le temple : les données (sans three.js, pour
 * que l'interface puisse les lire sans charger le moteur 3D).
 *
 * Chaque « station » est un arrêt de caméra (position + point visé). Les
 * stations sont reliées par deux courbes de Catmull-Rom (une pour la position,
 * une pour la cible) : la caméra glisse toujours le long du même chemin
 * cinématographique, que l'on change d'onglet ou que l'on fasse défiler
 * l'intro. La progression est un nombre continu : 0 = parvis, 7 = sanctuaire.
 *
 * Plan du temple (mètres, sol intérieur à y = 0, l'axe -z s'enfonce dans le temple) :
 *   z = +24  parvis extérieur          z = +9   façade (6 colonnes doriques)
 *   z = +6.5 mur de la cella + portes  z = +6.5 → -42  nef (colonnes ioniques à x = ±5)
 *   z = -38  sanctuaire (autel, trophées, grande statue)
 */
import type { Tab } from '../store/ui'

export interface Station {
  id: string
  /** Nom affiché pendant la visite. */
  name: string
  position: [number, number, number]
  target: [number, number, number]
}

export const STATIONS: Station[] = [
  { id: 'parvis', name: 'Le parvis', position: [0, 1.15, 25], target: [0, 4.6, 8] },
  { id: 'portes', name: 'Les portes', position: [0, 1.75, 13], target: [0, 3.1, 6] },
  { id: 'nef', name: 'La nef', position: [0, 1.95, 3.5], target: [0, 2.5, -20] },
  { id: 'fers', name: 'L’aire des fers', position: [-0.6, 1.7, -4.6], target: [-4.2, 0.9, -10.2] },
  { id: 'statue', name: 'La statue et la balance', position: [0.9, 1.9, -11.6], target: [3.7, 2.1, -17.2] },
  { id: 'palestre', name: 'La palestre', position: [-0.6, 1.7, -18.6], target: [-3.8, 1.3, -24.2] },
  { id: 'frises', name: 'Le mur des frises', position: [0.6, 2.3, -29.2], target: [7.9, 4.2, -31.5] },
  { id: 'sanctuaire', name: 'Le sanctuaire', position: [0, 2.0, -30.4], target: [0, 2.6, -40] },
]

/** Station correspondant à chaque onglet de l'application. */
export const TAB_STATION: Record<Tab, number> = {
  today: 2,
  workouts: 3,
  body: 4,
  handstand: 5,
  pantheon: 7,
}

/** Ouverture des portes (0 = fermées, 1 = grandes ouvertes) selon la progression. */
export function doorOpening(progress: number): number {
  const t = Math.min(1, Math.max(0, (progress - 0.75) / 0.8))
  return t * t * (3 - 2 * t)
}
