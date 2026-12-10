/**
 * Detector de golpes (puro): cuenta un golpe por cada pico de aceleración.
 * Umbrales en m/s² sin gravedad; se calibran en dispositivos reales (punto 1.7).
 */
export const HIT_THRESHOLD = 12
/** El movimiento tiene que bajar de aquí para que cuente otro golpe. */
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
  readonly gravity: Vector | null
}

export const INITIAL_SHAKE: ShakeState = Object.freeze({
  hits: 0,
  isPeak: false,
  lastHitAt: Number.NEGATIVE_INFINITY,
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

const detectPeak = (state: ShakeState, magnitude: number, now: number): ShakeState => {
  if (state.isPeak) {
    return magnitude < RELEASE_THRESHOLD ? { ...state, isPeak: false } : state
  }
  if (magnitude < HIT_THRESHOLD || now - state.lastHitAt < MIN_HIT_INTERVAL_MS) return state
  return { ...state, hits: state.hits + 1, isPeak: true, lastHitAt: now }
}

export const hasMotionData = (event: DeviceMotionEvent): boolean =>
  toVector(event.acceleration) !== null || toVector(event.accelerationIncludingGravity) !== null

export const registerMotion = (
  state: ShakeState,
  event: DeviceMotionEvent,
  now: number,
): ShakeState => {
  const linear = toVector(event.acceleration)
  if (linear) return detectPeak(state, Math.hypot(...linear), now)

  // Algunos Android solo entregan la aceleración con gravedad: hay que restarla.
  const total = toVector(event.accelerationIncludingGravity)
  if (!total) return state
  const gravity = state.gravity ? smooth(state.gravity, total) : total
  const magnitude = Math.hypot(total[0] - gravity[0], total[1] - gravity[1], total[2] - gravity[2])
  return detectPeak({ ...state, gravity }, magnitude, now)
}
