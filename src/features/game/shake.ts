/**
 * Detector de golpes (puro): cuenta un golpe por cada pico de aceleración.
 * Umbrales en m/s² sin gravedad, calibrados en un iPhone real (punto 1.7).
 */
export const HIT_THRESHOLD = 10
/**
 * Se rearma si el movimiento baja de aquí… o si la aceleración cambia de sentido: al agitar con la
 * muñeca el móvil gira y la aceleración centrípeta no deja que el módulo baje (7 golpes en 40 s).
 */
export const RELEASE_THRESHOLD = 7
/** Como mucho ~6 golpes por segundo: filtra el rebote de un mismo gesto. */
export const MIN_HIT_INTERVAL_MS = 160
/** Filtro paso bajo con el que se estima la gravedad cuando el sensor no la separa. */
const GRAVITY_SMOOTHING = 0.9

type Vector = readonly [number, number, number]

export interface ShakeState {
  readonly hits: number
  readonly isPeak: boolean
  readonly lastHitAt: number
  /** Aceleración del pico en curso: si se invierte (> 90°), es la vuelta del gesto. */
  readonly peakDirection: Vector | null
  readonly gravity: Vector | null
}

export const INITIAL_SHAKE: ShakeState = Object.freeze({
  hits: 0,
  isPeak: false,
  lastHitAt: Number.NEGATIVE_INFINITY,
  peakDirection: null,
  gravity: null,
})

const toVector = (axes: DeviceMotionEventAcceleration | null): Vector | null => {
  if (!axes || (axes.x === null && axes.y === null && axes.z === null)) return null
  return [axes.x ?? 0, axes.y ?? 0, axes.z ?? 0]
}

const smooth = (previous: Vector, next: Vector): Vector => {
  const mix = (a: number, b: number) => a * GRAVITY_SMOOTHING + b * (1 - GRAVITY_SMOOTHING)
  return [mix(previous[0], next[0]), mix(previous[1], next[1]), mix(previous[2], next[2])]
}

const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const release = (state: ShakeState): ShakeState => ({
  ...state,
  isPeak: false,
  peakDirection: null,
})

const detectPeak = (state: ShakeState, motion: Vector, now: number): ShakeState => {
  const magnitude = Math.hypot(...motion)
  const isReversed = state.peakDirection !== null && dot(motion, state.peakDirection) < 0
  const armed =
    state.isPeak && (magnitude < RELEASE_THRESHOLD || isReversed) ? release(state) : state
  if (armed.isPeak) return armed
  if (magnitude < HIT_THRESHOLD || now - armed.lastHitAt < MIN_HIT_INTERVAL_MS) return armed
  return { ...armed, hits: armed.hits + 1, isPeak: true, lastHitAt: now, peakDirection: motion }
}

export const hasMotionData = (event: DeviceMotionEvent): boolean =>
  toVector(event.acceleration) !== null || toVector(event.accelerationIncludingGravity) !== null

export const registerMotion = (
  state: ShakeState,
  event: DeviceMotionEvent,
  now: number,
): ShakeState => {
  const linear = toVector(event.acceleration)
  if (linear) return detectPeak(state, linear, now)

  // Algunos Android solo entregan la aceleración con gravedad: hay que restarla.
  const total = toVector(event.accelerationIncludingGravity)
  if (!total) return state
  const gravity = state.gravity ? smooth(state.gravity, total) : total
  const motion: Vector = [total[0] - gravity[0], total[1] - gravity[1], total[2] - gravity[2]]
  return detectPeak({ ...state, gravity }, motion, now)
}
