/**
 * Statues : dimensions communes et socles.
 * La sculpture elle-même est calculée par sculpt.ts (dans un worker).
 */
import { BoxGeometry, Matrix4, type BufferGeometry } from 'three'
import { merge } from './geometry'
export type { Pose } from './poses'
import type { Pose } from './poses'

/** Hauteur des statues (pour les socles et la mise à l'échelle des .glb). */
export const FIGURE_HEIGHT: Record<Pose, number> = { heracles: 1.92, handstand: 2.2, victory: 2.12 }

/** Socle : bloc mouluré. Origine au sol, dessus à `height`. */
export function pedestalGeometry(width: number, height: number): BufferGeometry {
  const lip = 0.06
  return merge([
    new BoxGeometry(width + lip * 2, 0.12, width + lip * 2).applyMatrix4(new Matrix4().makeTranslation(0, 0.06, 0)),
    new BoxGeometry(width, height - 0.24, width).applyMatrix4(new Matrix4().makeTranslation(0, height / 2, 0)),
    new BoxGeometry(width + lip * 2, 0.12, width + lip * 2).applyMatrix4(new Matrix4().makeTranslation(0, height - 0.06, 0)),
  ])
}
