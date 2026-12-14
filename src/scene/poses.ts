/**
 * Squelettes des statues : positions des articulations (mètres, pied au sol,
 * face vers +z). Module pur, partagé par le fil principal et le worker.
 */
export type Pose = 'heracles' | 'handstand' | 'victory'

export type V = [number, number, number]
export interface Skeleton {
  pelvis: V
  neck: V
  head: V
  shoulders: [V, V]
  elbows: [V, V]
  hands: [V, V]
  hips: [V, V]
  knees: [V, V]
  ankles: [V, V]
  /** Direction des pieds (vers l'avant). */
  feet: [V, V]
  extra?: 'club'
}

export const POSES: Record<Pose, Skeleton> = {
  heracles: {
    pelvis: [0.02, 1.0, 0], neck: [0, 1.6, 0.01], head: [0.02, 1.79, 0.03],
    shoulders: [[-0.25, 1.5, 0], [0.25, 1.52, 0]],
    elbows: [[-0.33, 1.22, -0.06], [0.33, 1.2, 0.04]],
    hands: [[-0.2, 1.0, -0.02], [0.4, 0.92, 0.1]],
    hips: [[-0.1, 0.96, 0], [0.11, 0.98, 0]],
    knees: [[-0.12, 0.52, 0.04], [0.16, 0.54, -0.02]],
    ankles: [[-0.13, 0.08, 0], [0.24, 0.09, -0.08]],
    feet: [[-0.14, 0.03, 0.16], [0.27, 0.03, 0.08]],
    extra: 'club',
  },
  handstand: {
    pelvis: [0, 1.22, 0], neck: [0, 0.66, 0], head: [0, 0.46, 0.05],
    shoulders: [[-0.22, 0.7, 0], [0.22, 0.7, 0]],
    elbows: [[-0.22, 0.38, 0.01], [0.22, 0.38, 0.01]],
    hands: [[-0.22, 0.05, 0.02], [0.22, 0.05, 0.02]],
    hips: [[-0.09, 1.2, 0], [0.09, 1.2, 0]],
    knees: [[-0.07, 1.65, 0], [0.07, 1.65, 0]],
    ankles: [[-0.05, 2.08, 0], [0.05, 2.08, 0]],
    feet: [[-0.05, 2.16, 0.06], [0.05, 2.16, 0.06]],
  },
  victory: {
    pelvis: [0, 1.0, 0], neck: [0, 1.6, 0], head: [0, 1.79, 0.02],
    shoulders: [[-0.25, 1.51, 0], [0.25, 1.51, 0]],
    elbows: [[-0.36, 1.78, 0.04], [0.36, 1.78, 0.04]],
    hands: [[-0.16, 2.06, 0.06], [0.16, 2.06, 0.06]],
    hips: [[-0.1, 0.97, 0], [0.1, 0.97, 0]],
    knees: [[-0.1, 0.53, 0.05], [0.13, 0.53, -0.02]],
    ankles: [[-0.11, 0.08, 0.02], [0.17, 0.08, -0.06]],
    feet: [[-0.12, 0.03, 0.18], [0.2, 0.03, 0.1]],
  },
}

