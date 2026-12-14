/// <reference lib="webworker" />
/** Worker : sculpte les statues hors du fil principal. */
import type { Pose } from './poses'
import { sculpt } from './sculpt'

self.onmessage = (e: MessageEvent<{ id: number; pose: Pose; resolution: number }>) => {
  const { positions, normals } = sculpt(e.data.pose, e.data.resolution)
  ;(self as unknown as DedicatedWorkerGlobalScope).postMessage({ id: e.data.id, positions, normals }, [positions.buffer, normals.buffer])
}
