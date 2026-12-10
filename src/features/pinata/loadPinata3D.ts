import { env } from '@/config/env'
import { pinataFallback } from './fallback'
import { isWebGLAvailable } from './webgl'

/** El chunk de la piñata 3D no se pudo descargar. */
export class ChunkLoadError extends Error {
  constructor(cause: unknown) {
    super('No se pudo cargar la piñata 3D', { cause })
    this.name = 'ChunkLoadError'
  }
}

export const loadPinata3D = () =>
  import('./three/Pinata3D').catch((error: unknown) => {
    throw new ChunkLoadError(error)
  })

/** Descarga el 3D antes de necesitarlo (instrucciones, bienvenida). */
export const preloadPinata3D = (): void => {
  if (!env.isPinata3DEnabled || pinataFallback.get() !== null || !isWebGLAvailable()) return
  loadPinata3D().catch(() => pinataFallback.report('chunk-error'))
}
