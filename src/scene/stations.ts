/**
 * Courbes de caméra reliant les stations du parcours (voir route.ts).
 */
import { CatmullRomCurve3, Vector3 } from 'three'
import { STATIONS } from './route'

export * from './route'

const positionCurve = new CatmullRomCurve3(STATIONS.map((s) => new Vector3(...s.position)), false, 'centripetal')
const targetCurve = new CatmullRomCurve3(STATIONS.map((s) => new Vector3(...s.target)), false, 'centripetal')

/**
 * Les courbes de Catmull-Rom sont paramétrées de 0 à 1 ; chaque station tombe
 * exactement sur i / (n - 1) car on utilise getPoint (paramètre « brut »),
 * pas getPointAt (abscisse curviligne).
 */
export function cameraAt(progress: number, outPos: Vector3, outTarget: Vector3) {
  const t = Math.min(1, Math.max(0, progress / (STATIONS.length - 1)))
  positionCurve.getPoint(t, outPos)
  targetCurve.getPoint(t, outTarget)
}
