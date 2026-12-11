/**
 * Péndulo amortiguado de la piñata colgada: balanceo (en el plano de la pantalla), cabeceo
 * (hacia la cámara), giro sobre el cordel, sacudida sobre su propio centro, squash elástico,
 * destello y ráfaga de los flecos. Cada eje es un muelle amortiguado; los golpes son impulsos
 * deterministas. El balanceo está limitado por el encuadre: la sacudida es lo que "se ve" del golpe.
 */
import { createRandom } from './random'

export interface Pendulum {
  readonly swing: number
  readonly swingVelocity: number
  readonly tilt: number
  readonly tiltVelocity: number
  readonly twist: number
  readonly twistVelocity: number
  /** > 0 aplasta en vertical, < 0 estira. */
  readonly squash: number
  readonly squashVelocity: number
  /** Sacudida (rad) sobre el centro de la estrella: rápida y seca, no saca la piñata del cuadro. */
  readonly roll: number
  readonly rollVelocity: number
  /** Destello del golpe: 1 al golpear → 0 en unas décimas. */
  readonly flash: number
  /** Viento extra en los flecos tras un golpe (decae solo). */
  readonly gust: number
}

export const PENDULUM_AT_REST: Pendulum = {
  swing: 0,
  swingVelocity: 0,
  tilt: 0,
  tiltVelocity: 0,
  twist: 0,
  twistVelocity: 0,
  squash: 0,
  squashVelocity: 0,
  roll: 0,
  rollVelocity: 0,
  flash: 0,
  gust: 0,
}

interface Spring {
  readonly frequency: number
  readonly damping: number
}

const SWING: Spring = { frequency: 1.9, damping: 0.07 }
const TILT: Spring = { frequency: 1.9, damping: 0.12 }
const TWIST: Spring = { frequency: 2.6, damping: 0.1 }
const SQUASH: Spring = { frequency: 26, damping: 0.3 }
const ROLL: Spring = { frequency: 20, damping: 0.18 }
const GUST_DECAY = 2.5
const FLASH_DECAY = 14
const MAX_STEP = 1 / 120
const MAX_FRAME = 0.1

/**
 * Amplitud máxima (rad) por muchos golpes que lleguen: la energía se recorta, no solo la velocidad.
 * El balanceo desplaza la estrella de lado y es lo que más come del canvas: se deja corto para que
 * la sacudida (que casi no lo ocupa) pueda ser grande. Orden del cliente: golpes más agresivos.
 */
export const MAX_SWING = 0.06
/** Sacudida máxima (rad, ≈ 23°): con el balanceo máximo y el tirón de cámara, la estrella cabe. */
export const MAX_ROLL = 0.4
const MAX_TILT = 0.22
const MAX_TWIST = 0.7
const MAX_GUST = 1.5
const HIT_SEED = 0x9e3779b9

/** Recorta la velocidad para que la amplitud resultante no pase de `maxAmplitude`. */
const capAmplitude = (
  position: number,
  velocity: number,
  spring: Spring,
  maxAmplitude: number,
): number => {
  const room = Math.max(0, maxAmplitude ** 2 - position ** 2)
  const limit = spring.frequency * Math.sqrt(room)
  return Math.min(limit, Math.max(-limit, velocity))
}

/** Euler semi-implícito: estable con los pasos cortos que usamos. */
const stepSpring = (
  position: number,
  velocity: number,
  spring: Spring,
  dt: number,
): readonly [number, number] => {
  const omega = spring.frequency
  const acceleration = -omega * omega * position - 2 * spring.damping * omega * velocity
  const nextVelocity = velocity + acceleration * dt
  return [position + nextVelocity * dt, nextVelocity]
}

const substep = (state: Pendulum, dt: number): Pendulum => {
  const [swing, swingVelocity] = stepSpring(state.swing, state.swingVelocity, SWING, dt)
  const [tilt, tiltVelocity] = stepSpring(state.tilt, state.tiltVelocity, TILT, dt)
  const [twist, twistVelocity] = stepSpring(state.twist, state.twistVelocity, TWIST, dt)
  const [squash, squashVelocity] = stepSpring(state.squash, state.squashVelocity, SQUASH, dt)
  const [roll, rollVelocity] = stepSpring(state.roll, state.rollVelocity, ROLL, dt)
  return {
    swing,
    swingVelocity,
    tilt,
    tiltVelocity,
    twist,
    twistVelocity,
    squash,
    squashVelocity,
    roll,
    rollVelocity,
    flash: state.flash * Math.exp(-FLASH_DECAY * dt),
    gust: state.gust * Math.exp(-GUST_DECAY * dt),
  }
}

/** Avanza `dt` segundos (un frame largo, p. ej. al volver a la pestaña, se recorta). */
export const stepPendulum = (state: Pendulum, dt: number): Pendulum => {
  const frame = Math.min(Math.max(dt, 0), MAX_FRAME)
  const steps = Math.ceil(frame / MAX_STEP)
  if (steps === 0 || state === PENDULUM_AT_REST) return state
  return Array.from({ length: steps }).reduce<Pendulum>(
    (current) => substep(current, frame / steps),
    state,
  )
}

const sideFrom = (random: () => number): -1 | 1 => (random() < 0.5 ? -1 : 1)

/** Lado (-1 izquierda, 1 derecha) hacia el que empuja el golpe número `hitIndex`. */
export const hitSide = (hitIndex: number): -1 | 1 => sideFrom(createRandom(HIT_SEED ^ hitIndex))

/** Golpe número `hitIndex`: siempre empuja igual para el mismo número (rotura reproducible). */
export const hitPendulum = (state: Pendulum, hitIndex: number, strength = 1): Pendulum => {
  const random = createRandom(HIT_SEED ^ hitIndex)
  const side = sideFrom(random)
  const push = (0.12 + random() * 0.04) * strength
  const jolt = (8.2 + random() * 1.2) * strength
  return {
    ...state,
    swingVelocity: capAmplitude(state.swing, state.swingVelocity + side * push, SWING, MAX_SWING),
    tiltVelocity: capAmplitude(
      state.tilt,
      state.tiltVelocity + (random() - 0.5) * 0.6 * strength,
      TILT,
      MAX_TILT,
    ),
    twistVelocity: capAmplitude(
      state.twist,
      state.twistVelocity + (random() < 0.5 ? -1 : 1) * (1.7 + random() * 0.9) * strength,
      TWIST,
      MAX_TWIST,
    ),
    squashVelocity: state.squashVelocity + 9.5 * strength,
    rollVelocity: capAmplitude(state.roll, state.rollVelocity + side * jolt, ROLL, MAX_ROLL),
    flash: 1,
    gust: Math.min(MAX_GUST, state.gust + 1 * strength),
  }
}

/** Vaivén de reposo (se suma al péndulo): la piñata nunca se queda congelada. */
export const idleSway = (time: number): { swing: number; tilt: number; twist: number } => ({
  swing: 0.035 * Math.sin(time * 0.9) + 0.012 * Math.sin(time * 1.7 + 1),
  tilt: 0.02 * Math.sin(time * 0.7 + 2),
  twist: 0.07 * Math.sin(time * 0.45),
})
