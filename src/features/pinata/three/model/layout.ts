/**
 * Medidas de la estrella (radio de las puntas = 1), sacadas del PNG intacto del Figma (3:348):
 * conos con la base escondida en el núcleo, anillo azul, disco dorado y medallón.
 * Espacio "estrella": la piñata en el plano XY mirando a +Z (la cámara) y el cono 0 hacia arriba.
 */
import { scale, type Vec3 } from '../motion/vec'

export const STAR = {
  tipRadius: 1,
  /** La base del cono queda justo dentro del núcleo: al romperse, la pieza no es más grande. */
  coneBaseDistance: 0.3,
  coneBaseRadius: 0.33,
  /** Anillo azul del PNG: de ~0,30 a ~0,46 del radio de las puntas. */
  coreRadius: 0.46,
  /** Grosor del núcleo hacia delante en el centro. */
  coreDepth: 0.36,
  /** Por detrás no se ve: más fino, para que los gajos no abulten al salir volando. */
  coreBackRatio: 0.6,
  coreExponent: 6,
  /** Disco dorado; de aquí al borde, el anillo azul. */
  discRadius: 0.31,
  medallionOuter: 0.24,
  medallionInner: 0.115,
  medallionRimOuter: 0.3,
  medallionRimInner: 0.145,
} as const

export const CONE_COUNT = 5
export const SHARD_COUNT = 3
export const CONE_LENGTH = STAR.tipRadius - STAR.coneBaseDistance
/** Giro de los gajos del núcleo: las juntas no coinciden con ningún cono. */
const SHARD_OFFSET = Math.PI / 5

export const coneAngle = (index: number): number => Math.PI / 2 + (index * 2 * Math.PI) / CONE_COUNT

/** Giro en Z que lleva el eje +Y del cono (three) a su sitio en la estrella. */
export const coneRotationZ = (index: number): number => coneAngle(index) - Math.PI / 2

export const coneAxis = (index: number): Vec3 => [
  Math.cos(coneAngle(index)),
  Math.sin(coneAngle(index)),
  0,
]

export const coneBase = (index: number): Vec3 => scale(coneAxis(index), STAR.coneBaseDistance)

export const coneRadiusAt = (t: number): number => STAR.coneBaseRadius * (1 - t)

/** `t` del cono (0 base → 1 punta) a una distancia del centro de la estrella. */
export const coneTAt = (distance: number): number =>
  (distance - STAR.coneBaseDistance) / CONE_LENGTH

/**
 * Punto de la superficie de un cono. `t`: 0 base → 1 punta; `u`: vuelta (0.5 mira a la cámara),
 * igual que las UV de `ConeGeometry` con `thetaStart = π`.
 */
export const conePoint = (index: number, t: number, u: number): Vec3 => {
  const theta = Math.PI + u * 2 * Math.PI
  const radius = coneRadiusAt(t)
  const local: Vec3 = [radius * Math.sin(theta), t * CONE_LENGTH, radius * Math.cos(theta)]
  const angle = coneRotationZ(index)
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const [base0, base1] = coneBase(index)
  return [
    base0 + local[0] * cos - local[1] * sin,
    base1 + local[0] * sin + local[1] * cos,
    local[2],
  ]
}

const toStar = (index: number, local: Vec3): Vec3 => {
  const angle = coneRotationZ(index)
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return [local[0] * cos - local[1] * sin, local[0] * sin + local[1] * cos, local[2]]
}

export interface SurfaceFrame {
  readonly point: Vec3
  /** Normal hacia fuera. */
  readonly normal: Vec3
  /** Dirección de la superficie hacia la punta. */
  readonly slant: Vec3
}

/** Punto, normal y dirección hacia la punta de la superficie de un cono (espacio estrella). */
export const coneFrame = (index: number, t: number, u: number): SurfaceFrame => {
  const theta = Math.PI + u * 2 * Math.PI
  const [sin, cos] = [Math.sin(theta), Math.cos(theta)]
  const rise = STAR.coneBaseRadius / CONE_LENGTH
  const normal = toStar(index, [sin, rise, cos])
  const slant = toStar(index, [-STAR.coneBaseRadius * sin, CONE_LENGTH, -STAR.coneBaseRadius * cos])
  const size = (v: Vec3) => Math.hypot(v[0], v[1], v[2])
  return {
    point: conePoint(index, t, u),
    normal: scale(normal, 1 / size(normal)),
    slant: scale(slant, 1 / size(slant)),
  }
}

/** Profundidad (z) de la cara delantera del núcleo a una distancia `radius` del centro. */
export const coreDepthAt = (radius: number): number => {
  const ratio = Math.min(1, Math.abs(radius) / STAR.coreRadius)
  return STAR.coreDepth * (1 - ratio ** STAR.coreExponent) ** (1 / STAR.coreExponent)
}

export const shardPhiStart = (index: number): number =>
  SHARD_OFFSET + (index * 2 * Math.PI) / SHARD_COUNT

export const SHARD_PHI_LENGTH = (2 * Math.PI) / SHARD_COUNT

/**
 * Dirección (en XY) hacia el centro de un gajo. `LatheGeometry` gira alrededor de Y y luego
 * se tumba (rotateX 90°): el ángulo φ acaba apuntando a (sin φ, −cos φ).
 */
export const shardDirection = (index: number): Vec3 => {
  const phi = shardPhiStart(index) + SHARD_PHI_LENGTH / 2
  return [Math.sin(phi), -Math.cos(phi), 0]
}

/** Gajo del núcleo que contiene el ángulo `angle` (radianes en XY, 0 = +X). */
export const shardAt = (angle: number): number => {
  const phi = angle + Math.PI / 2 - shardPhiStart(0)
  const wrapped = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  return Math.min(SHARD_COUNT - 1, Math.floor(wrapped / SHARD_PHI_LENGTH))
}

/** Vértices del contorno de una estrella de 5 puntas (punta hacia arriba). */
export const starOutline = (outer: number, inner: number): readonly Vec3[] =>
  Array.from({ length: CONE_COUNT * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner
    const angle = Math.PI / 2 + (index * Math.PI) / CONE_COUNT
    return [radius * Math.cos(angle), radius * Math.sin(angle), 0]
  })

export type PieceKind = 'cone' | 'shard' | 'medallion'

export interface PieceSpec {
  readonly id: string
  readonly kind: PieceKind
  readonly index: number
  /** Centro de masas en espacio estrella. */
  readonly center: Vec3
  /** Radio de contacto con el suelo. */
  readonly radius: number
  /** Eje que queda tumbado (cono) o vertical (trozos planos) al reposar. */
  readonly settleAxis: Vec3
}

const cone = (index: number): PieceSpec => ({
  id: `cone-${index}`,
  kind: 'cone',
  index,
  center: scale(coneAxis(index), STAR.coneBaseDistance + CONE_LENGTH / 3),
  radius: 0.15,
  settleAxis: coneAxis(index),
})

const shard = (index: number): PieceSpec => ({
  id: `shard-${index}`,
  kind: 'shard',
  index,
  center: scale(shardDirection(index), STAR.coreRadius * 0.45),
  radius: 0.12,
  settleAxis: [0, 0, 1],
})

const MEDALLION: PieceSpec = {
  id: 'medallion',
  kind: 'medallion',
  index: 0,
  center: [0, 0, STAR.coreDepth + 0.03],
  radius: 0.07,
  settleAxis: [0, 0, 1],
}

/** Piezas pre-separadas que salen volando al romperse. */
export const PIECES: readonly PieceSpec[] = [
  ...Array.from({ length: CONE_COUNT }, (_, index) => cone(index)),
  ...Array.from({ length: SHARD_COUNT }, (_, index) => shard(index)),
  MEDALLION,
]
