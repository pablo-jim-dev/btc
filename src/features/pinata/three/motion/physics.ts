/**
 * Física balística propia para la rotura: gravedad, arrastre, giro, rebote en suelo y paredes
 * invisibles (todo queda dentro del encuadre). Sin wasm ni motor externo. Paso fijo: el mismo
 * punto de partida termina igual a 30 o a 120 fps.
 */
import {
  add,
  angleBetween,
  cross,
  length,
  normalize,
  type Quat,
  quatFromAxisAngle,
  quatIntegrate,
  quatMultiply,
  rotate,
  scale,
  type Vec3,
  ZERO,
} from './vec'

/** Cómo queda en el suelo: `axis` tumbado (un cono), `normal` boca arriba o abajo (un trozo plano). */
export type SettleMode =
  { readonly kind: 'none' } | { readonly kind: 'axis' | 'normal'; readonly local: Vec3 }

export interface BodyMaterial {
  readonly restitution: number
  /** 0..1: cuánto frena al deslizar por el suelo. */
  readonly friction: number
  /** Arrastre del aire (1/s): alto en el confeti. */
  readonly drag: number
  readonly spinDrag: number
  readonly settle: SettleMode
}

export interface Body {
  readonly position: Vec3
  readonly velocity: Vec3
  readonly rotation: Quat
  /** Velocidad angular en rad/s (ejes del mundo). */
  readonly spin: Vec3
  /** Radio de contacto con suelo y paredes. */
  readonly radius: number
  readonly material: BodyMaterial
  readonly isResting: boolean
}

export interface Arena {
  readonly floorY: number
  readonly halfWidth: number
  readonly zMin: number
  readonly zMax: number
  readonly gravity: number
}

export const FIXED_STEP = 1 / 120
const MAX_SETTLE_SECONDS = 8

const CONTACT_EPSILON = 1e-3
const BOUNCE_STOP = 0.3
const FRICTION_RATE = 8
const FLOOR_SPIN_DRAG = 6
const SETTLE_RATE = 10
const REST_SPEED = 0.05
const REST_SPIN = 0.2
const REST_ANGLE = 0.03

interface Contact {
  readonly position: Vec3
  readonly velocity: Vec3
  readonly isOnFloor: boolean
}

const bounceBetween = (
  value: number,
  speed: number,
  min: number,
  max: number,
  restitution: number,
): readonly [number, number] => {
  if (value < min) return [min, Math.abs(speed) * restitution]
  if (value > max) return [max, -Math.abs(speed) * restitution]
  return [value, speed]
}

const collide = (position: Vec3, velocity: Vec3, body: Body, arena: Arena, dt: number): Contact => {
  const { radius, material } = body
  const limit = arena.halfWidth - radius
  const [x, vx] = bounceBetween(position[0], velocity[0], -limit, limit, material.restitution)
  const [z, vz] = bounceBetween(
    position[2],
    velocity[2],
    arena.zMin + radius,
    arena.zMax - radius,
    material.restitution,
  )
  const floor = arena.floorY + radius
  const isBelow = position[1] < floor
  const y = isBelow ? floor : position[1]
  const bounced = isBelow ? Math.abs(velocity[1]) * material.restitution : velocity[1]
  const vy = isBelow && bounced < BOUNCE_STOP ? 0 : bounced
  const isOnFloor = y <= floor + CONTACT_EPSILON
  const grip = isOnFloor ? Math.max(0, 1 - material.friction * FRICTION_RATE * dt) : 1

  return { position: [x, y, z], velocity: [vx * grip, vy, vz * grip], isOnFloor }
}

/** Ángulo y eje que faltan para que el cuerpo quede estable en el suelo. */
const settleError = (rotation: Quat, mode: SettleMode): { axis: Vec3; angle: number } => {
  if (mode.kind === 'none') return { axis: ZERO, angle: 0 }
  const current = rotate(rotation, mode.local)
  const flat = normalize([current[0], 0, current[2]])
  const target: Vec3 =
    mode.kind === 'normal' ? [0, current[1] < 0 ? -1 : 1, 0] : length(flat) > 0 ? flat : [1, 0, 0]
  return { axis: normalize(cross(current, target)), angle: angleBetween(current, target) }
}

const settleTowardsRest = (rotation: Quat, mode: SettleMode, dt: number): Quat => {
  const { axis, angle } = settleError(rotation, mode)
  if (angle === 0 || length(axis) === 0) return rotation
  return quatMultiply(quatFromAxisAngle(axis, angle * Math.min(1, SETTLE_RATE * dt)), rotation)
}

const isStill = (body: Body): boolean =>
  length(body.velocity) < REST_SPEED &&
  length(body.spin) < REST_SPIN &&
  settleError(body.rotation, body.material.settle).angle < REST_ANGLE

export const stepBody = (body: Body, dt: number, arena: Arena): Body => {
  if (body.isResting) return body
  const { material } = body
  const falling = add(body.velocity, [0, -arena.gravity * dt, 0])
  const velocity = scale(falling, Math.exp(-material.drag * dt))
  const contact = collide(add(body.position, scale(velocity, dt)), velocity, body, arena, dt)
  const spinDrag = material.spinDrag + (contact.isOnFloor ? FLOOR_SPIN_DRAG : 0)
  const spin = scale(body.spin, Math.exp(-spinDrag * dt))
  const spun = quatIntegrate(body.rotation, spin, dt)
  const next: Body = {
    ...body,
    position: contact.position,
    velocity: contact.velocity,
    rotation: contact.isOnFloor ? settleTowardsRest(spun, material.settle, dt) : spun,
    spin,
  }
  return contact.isOnFloor && isStill(next)
    ? { ...next, velocity: ZERO, spin: ZERO, isResting: true }
    : next
}

export const stepBodies = (bodies: readonly Body[], dt: number, arena: Arena): readonly Body[] =>
  bodies.map((body) => stepBody(body, dt, arena))

export const allResting = (bodies: readonly Body[]): boolean =>
  bodies.every((body) => body.isResting)

/** Simula `seconds` a paso fijo. */
export const simulate = (
  bodies: readonly Body[],
  arena: Arena,
  seconds: number,
): readonly Body[] => {
  const steps = Math.round(seconds / FIXED_STEP)
  return Array.from({ length: steps }).reduce<readonly Body[]>(
    (current) => stepBodies(current, FIXED_STEP, arena),
    bodies,
  )
}

/** Simula hasta que todo repose (o se acabe el tiempo): la piñata que se monta ya rota. */
export const settle = (
  bodies: readonly Body[],
  arena: Arena,
  maxSeconds: number = MAX_SETTLE_SECONDS,
): readonly Body[] => {
  const maxSteps = Math.round(maxSeconds / FIXED_STEP)
  let current = bodies
  for (let step = 0; step < maxSteps && !allResting(current); step += 1) {
    current = stepBodies(current, FIXED_STEP, arena)
  }
  return current
}
