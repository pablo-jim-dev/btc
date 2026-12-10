/** ¿Puede este navegador pintar la piñata 3D? three (r163+) necesita WebGL2. */
interface ContextSource {
  getContext: (type: 'webgl2', attributes?: WebGLContextAttributes) => unknown
}

/** Rechaza el render por software (sin GPU): iría a tirones y frenaría el teléfono. */
const ATTRIBUTES: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true }

export const probeWebGL = (createCanvas: () => ContextSource): boolean => {
  try {
    const context = createCanvas().getContext('webgl2', ATTRIBUTES) as WebGL2RenderingContext | null
    if (!context) return false
    // Los navegadores limitan los contextos vivos: este solo era una prueba.
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

let isAvailable: boolean | undefined

/** Se prueba una vez por carga de página. */
export const isWebGLAvailable = (): boolean => {
  isAvailable ??= probeWebGL(() => document.createElement('canvas'))
  return isAvailable
}
