/**
 * La rotura: piezas, dulces y confeti salen del centro con velocidades sacadas de una seed y
 * caen al suelo del encuadre. Misma seed → misma rotura (y el mismo reposo final).
 */
import { PIECES, type PieceSpec } from '../model/layout'
import { allResting, type Arena, type Body, type BodyMaterial, settle, stepBodies } from './physics'
import { createRandom, type Random, range } from './random'
import { add, IDENTITY_QUAT, normalize, type Quat, scale, sub, type Vec3 } from './vec'

/** Suelo y paredes invisibles: todo cae dentro del cuadro de la piñata. */
export const BURST_ARENA: Arena = {
  floorY: -1.3,
  halfWidth: 0.9,
  // Poco fondo hacia la cámara: una pieza cerca de ella se vería enorme.
  zMin: -0.7,
  zMax: 0.45,
  gravity: 7,
}

const PIECE_MATERIAL = { restitution: 0.28, friction: 0.45, drag: 0.05, spinDrag: 0.4 } as const
const CANDY_MATERIAL: BodyMaterial = {
  restitution: 0.45,
  friction: 0.3,
  drag: 0.1,
  spinDrag: 0.3,
  settle: { kind: 'axis', local: [1, 0, 0] },
}
const CONFETTI_MATERIAL: BodyMaterial = {
  restitution: 0,
  friction: 1,
  drag: 2.2,
  spinDrag: 0.2,
  settle: { kind: 'normal', local: [0, 0, 1] },
}
export const CANDY_RADIUS = 0.05
const CONFETTI_RADIUS = 0.012

export interface PiecePose {
  /** Centro de masas en el mundo. */
  readonly center: Vec3
  readonly rotation: Quat
}

export interface BurstCounts {
  readonly candies: number
  readonly confetti: number
}

export interface BurstInput {
  readonly seed: number
  /** Una pose por pieza, en el orden de `PIECES`. */
  readonly poses: readonly PiecePose[]
  readonly origin: Vec3
  readonly counts: BurstCounts
}

export interface Burst {
  /** Centro de la explosión (el destello sale de aquí). */
  readonly origin: Vec3
  readonly pieces: readonly Body[]
  readonly candies: readonly Body[]
  readonly confetti: readonly Body[]
}

/** Poses de la piñata quieta y sin girar (montarla ya rota). */
export const restingPoses = (): readonly PiecePose[] =>
  PIECES.map((piece) => ({ center: piece.center, rotation: IDENTITY_QUAT }))

const randomDirection = (random: Random): Vec3 =>
  normalize([range(random, -1, 1), range(random, -1, 1), range(random, -1, 1)])

const pieceBody = (spec: PieceSpec, pose: PiecePose, origin: Vec3, random: Random): Body => {
  const [dx, dy] = sub(pose.center, origin)
  const [outX, outY] = normalize([dx, dy, 0])
  const speed = range(random, 1.6, 2.6)
  // Hacia fuera, pero todo sale con "pop" hacia arriba (también los conos de abajo).
  const launch: Vec3 = [
    outX * speed,
    outY * speed * 0.5 + range(random, 1.8, 3),
    range(random, -0.2, 0.5),
  ]
  const settleKind = spec.kind === 'cone' ? 'axis' : 'normal'
  return {
    position: pose.center,
    velocity: launch,
    rotation: pose.rotation,
    spin: scale(randomDirection(random), range(random, 2, 6)),
    radius: spec.radius,
    material: { ...PIECE_MATERIAL, settle: { kind: settleKind, local: spec.settleAxis } },
    isResting: false,
  }
}

const particle = (
  random: Random,
  origin: Vec3,
  speed: readonly [number, number],
  spin: readonly [number, number],
  material: BodyMaterial,
  radius: number,
): Body => {
  const angle = range(random, 0, Math.PI * 2)
  const power = range(random, speed[0], speed[1])
  return {
    position: add(origin, scale(randomDirection(random), 0.12)),
    velocity: [
      Math.cos(angle) * power,
      Math.abs(Math.sin(angle)) * power + 1,
      range(random, -0.5, 1.2),
    ],
    rotation: IDENTITY_QUAT,
    spin: scale(randomDirection(random), range(random, spin[0], spin[1])),
    radius,
    material,
    isResting: false,
  }
}

export const createBurst = ({ seed, poses, origin, counts }: BurstInput): Burst => {
  const random = createRandom(seed)
  const pieces = PIECES.map((spec, index) =>
    pieceBody(
      spec,
      poses[index] ?? { center: spec.center, rotation: IDENTITY_QUAT },
      origin,
      random,
    ),
  )
  const candies = Array.from({ length: counts.candies }, () =>
    particle(random, origin, [1.5, 3.5], [3, 9], CANDY_MATERIAL, CANDY_RADIUS),
  )
  const confetti = Array.from({ length: counts.confetti }, () =>
    particle(random, origin, [1.5, 4.5], [6, 14], CONFETTI_MATERIAL, CONFETTI_RADIUS),
  )
  return { origin, pieces, candies, confetti }
}

export const stepBurst = (burst: Burst, dt: number, arena: Arena = BURST_ARENA): Burst => ({
  origin: burst.origin,
  pieces: stepBodies(burst.pieces, dt, arena),
  candies: stepBodies(burst.candies, dt, arena),
  confetti: stepBodies(burst.confetti, dt, arena),
})

export const isBurstSettled = (burst: Burst): boolean =>
  allResting(burst.pieces) && allResting(burst.candies) && allResting(burst.confetti)

export const settleBurst = (burst: Burst, arena: Arena = BURST_ARENA): Burst => ({
  origin: burst.origin,
  pieces: settle(burst.pieces, arena),
  candies: settle(burst.candies, arena),
  confetti: settle(burst.confetti, arena),
})
