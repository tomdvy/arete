/// <reference lib="webworker" />
/** Worker : calcule les pixels des textures procédurales hors du fil principal. */
import { runJob, type PixelJob } from './noise'

self.onmessage = (e: MessageEvent<{ id: number; job: PixelJob }>) => {
  const pixels = runJob(e.data.job)
  ;(self as unknown as DedicatedWorkerGlobalScope).postMessage({ id: e.data.id, pixels }, [pixels.buffer])
}
