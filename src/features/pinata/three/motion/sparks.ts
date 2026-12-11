/**
 * Papelitos que saltan en cada golpe: trayectorias balísticas deterministas (sin física), que se
 * pintan con la malla del confeti mientras la piñata cuelga. Hacen que cada golpe se vea.
 */
import { hitSide } from './pendulum'
import { createRandom, hashSeed, range } from './random'
import { add, normalize, type Quat, quatFromAxisAngle, type Vec3 } from './vec'

export interface HitSpark {
  /** Número de golpe (seed y lado). */
  readonly hit: number
  /** Segundos desde el golpe. */
  readonly age: number
  /** 1 = un golpe; más si llegaron varios juntos. */
  readonly strength: number
}

export interface ParticlePose {
  readonly position: Vec3
  readonly rotation: Quat
  readonly scale: number
}

export const SPARKS_PER_HIT = 15
export const SPARK_SECONDS = 0.7
/** Más grandes que el confeti de la rotura: en un móvil tienen que verse. */
export const SPARK_SIZE = 1.6
/** Grupos vivos a la vez (a ~6 golpes/s duran ~4 golpes). */
export const MAX_SPARK_GROUPS = 4

const SPARK_SEED = 0x5eed
const GRAVITY = 7
const MAX_STRENGTH = 1.6

export const addSpark = (
  sparks: readonly HitSpark[],
  hit: number,
  strength: number,
): readonly HitSpark[] => [
  ...sparks.slice(-(MAX_SPARK_GROUPS - 1)),
  { hit, age: 0, strength: Math.min(MAX_STRENGTH, strength) },
]

export const ageSparks = (sparks: readonly HitSpark[], dt: number): readonly HitSpark[] =>
  sparks.map((spark) => ({ ...spark, age: spark.age + dt })).filter((s) => s.age < SPARK_SECONDS)

const sparkPose = (spark: HitSpark, index: number, origin: Vec3): ParticlePose => {
  const random = createRandom(hashSeed(SPARK_SEED, spark.hit, index))
  // El palo golpea del lado contrario al empuje: los papelitos saltan hacia ese lado.
  const side = -hitSide(spark.hit)
  const push = Math.sqrt(spark.strength)
  const start: Vec3 = [side * range(random, 0.45, 0.75), range(random, -0.35, 0.4), 0.3]
  const velocity: Vec3 = [
    side * range(random, 1, 2.8) * push,
    range(random, 0.9, 2.8) * push,
    range(random, 0.1, 0.9),
  ]
  const axis = normalize([random() - 0.5, random() - 0.5, random() - 0.5])
  const spin = range(random, 8, 20)
  const t = spark.age
  return {
    position: add(origin, [
      start[0] + velocity[0] * t,
      start[1] + velocity[1] * t - 0.5 * GRAVITY * t * t,
      start[2] + velocity[2] * t,
    ]),
    rotation: quatFromAxisAngle(axis, spin * t),
    scale: SPARK_SIZE * Math.max(0, 1 - (t / SPARK_SECONDS) ** 3),
  }
}

/** Poses de todos los papelitos vivos; `origin` es el centro de la estrella colgada. */
export const sparkPoses = (sparks: readonly HitSpark[], origin: Vec3): readonly ParticlePose[] =>
  sparks.flatMap((spark) =>
    Array.from({ length: SPARKS_PER_HIT }, (_, index) => sparkPose(spark, index, origin)),
  )
