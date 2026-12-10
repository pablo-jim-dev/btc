/**
 * Dónde va cada tira de flecos (papel de china recortado): anillos alrededor de los conos,
 * filas en la cara del núcleo y el contorno rojo del medallón. Cada tira lleva su base
 * ortonormal: X a lo ancho, −Y hacia el extremo libre y Z hacia fuera (con el extremo levantado).
 */
import { createRandom, type Random, range } from '../motion/random'
import { add, cross, dot, normalize, scale, sub, type Vec3 } from '../motion/vec'
import {
  CONE_COUNT,
  CONE_LENGTH,
  coneFrame,
  coneRadiusAt,
  coneTAt,
  coreDepthAt,
  PIECES,
  shardAt,
  STAR,
  starOutline,
} from './layout'
import { coneBand, type FringeColor } from './palette'

export interface FringeStrip {
  /** Índice en `PIECES`. */
  readonly piece: number
  /** Punto donde va pegada (centro del borde superior). */
  readonly position: Vec3
  readonly xAxis: Vec3
  readonly yAxis: Vec3
  readonly zAxis: Vec3
  readonly width: number
  readonly height: number
  readonly color: FringeColor
  /** UV sobre el cono (para la máscara de desgarro); `null` fuera de los conos. */
  readonly coneUv: readonly [number, number] | null
  /** 0..1 al azar: con menos calidad se pintan solo las de rango bajo. */
  readonly rank: number
}

const SLANT_LENGTH = Math.hypot(CONE_LENGTH, STAR.coneBaseRadius)
// Filas desde el borde del núcleo hasta casi la punta (en distancia al centro de la estrella).
const CONE_RING = {
  from: coneTAt(STAR.coreRadius + 0.006),
  to: coneTAt(0.968),
  step: 0.045 / SLANT_LENGTH,
  spacing: 0.045,
} as const
/** Filas del núcleo, en fracción de su radio: azul en el anillo y dorado en el disco. */
interface CoreRing {
  readonly radius: number
  readonly color: FringeColor
  readonly lift: number
}
const CORE_RINGS: readonly CoreRing[] = (
  [
    { radius: 0.97, color: 'blue', lift: 0.7 },
    { radius: 0.89, color: 'blue', lift: 0.45 },
    { radius: 0.81, color: 'blue', lift: 0.45 },
    { radius: 0.73, color: 'blue', lift: 0.45 },
    { radius: 0.66, color: 'gold', lift: 0.5 },
    { radius: 0.6, color: 'gold', lift: 0.5 },
  ] satisfies CoreRing[]
).map((ring) => ({ ...ring, radius: ring.radius * STAR.coreRadius }))
const CORE_SPACING = 0.042
const MEDALLION_SPACING = 0.035
const SURFACE_OFFSET = 0.004
const MEDALLION_INDEX = PIECES.findIndex((piece) => piece.kind === 'medallion')
const firstShard = PIECES.findIndex((piece) => piece.kind === 'shard')

/** Base de la tira a partir de la normal y la dirección libre, levantando el extremo `lift` rad. */
const stripBasis = (normal: Vec3, free: Vec3, lift: number) => {
  const z = normalize(normal)
  const back = scale(free, -1)
  const y = normalize(sub(back, scale(z, dot(back, z))))
  const x = cross(y, z)
  const [cos, sin] = [Math.cos(lift), Math.sin(lift)]
  return {
    xAxis: x,
    yAxis: sub(scale(y, cos), scale(z, sin)),
    zAxis: add(scale(z, cos), scale(y, sin)),
  }
}

const coneStrips = (index: number, random: Random): FringeStrip[] => {
  const rings = Math.floor((CONE_RING.to - CONE_RING.from) / CONE_RING.step) + 1
  return Array.from({ length: rings }).flatMap((_, ring) => {
    const t = CONE_RING.from + ring * CONE_RING.step
    const count = Math.max(3, Math.round((2 * Math.PI * coneRadiusAt(t)) / CONE_RING.spacing))
    const offset = random()
    return Array.from({ length: count }, (_, slot) => {
      const u = ((((slot + offset + range(random, -0.15, 0.15)) / count) % 1) + 1) % 1
      const frame = coneFrame(index, t, u)
      return {
        piece: index,
        position: add(frame.point, scale(frame.normal, SURFACE_OFFSET)),
        ...stripBasis(frame.normal, scale(frame.slant, -1), range(random, 0.25, 0.45)),
        width: range(random, 0.05, 0.06),
        height: range(random, 0.07, 0.09),
        color: coneBand(t),
        coneUv: [u, t] as const,
        rank: random(),
      }
    })
  })
}

/** Normal y dirección "cuesta abajo" de la cara del núcleo a una distancia del centro. */
const coreSurface = (radius: number, angle: number) => {
  const slope = (coreDepthAt(radius + 0.002) - coreDepthAt(radius - 0.002)) / 0.004
  const radial: Vec3 = [Math.cos(angle), Math.sin(angle), 0]
  return {
    point: add(scale(radial, radius), [0, 0, coreDepthAt(radius)]),
    normal: normalize(add(scale(radial, -slope), [0, 0, 1])),
    free: normalize(add(radial, [0, 0, slope])),
  }
}

const coreStrips = (random: Random): FringeStrip[] =>
  CORE_RINGS.flatMap(({ radius, color, lift }) => {
    const count = Math.round((2 * Math.PI * radius) / CORE_SPACING)
    const offset = random()
    return Array.from({ length: count }, (_, slot) => {
      const angle = (2 * Math.PI * (slot + offset + range(random, -0.15, 0.15))) / count
      const surface = coreSurface(radius, angle)
      return {
        piece: firstShard + shardAt(angle),
        position: add(surface.point, scale(surface.normal, SURFACE_OFFSET)),
        ...stripBasis(surface.normal, surface.free, lift + range(random, -0.1, 0.1)),
        width: range(random, 0.045, 0.055),
        height: range(random, 0.055, 0.07),
        color,
        coneUv: null,
        rank: random(),
      }
    })
  })

const medallionStrips = (random: Random): FringeStrip[] => {
  const outline = starOutline(STAR.medallionRimOuter, STAR.medallionRimInner)
  const depth = STAR.coreDepth + 0.03
  return outline.flatMap((from, index) => {
    const to = outline[(index + 1) % outline.length] ?? from
    const edge = sub(to, from)
    const count = Math.max(1, Math.round(Math.hypot(edge[0], edge[1]) / MEDALLION_SPACING))
    const outward = normalize([edge[1], -edge[0], 0])
    return Array.from({ length: count }, (_, slot) => ({
      piece: MEDALLION_INDEX,
      position: add(add(from, scale(edge, (slot + 0.5) / count)), [0, 0, depth]),
      ...stripBasis([0, 0, 1], outward, range(random, 0.4, 0.6)),
      width: range(random, 0.034, 0.042),
      height: range(random, 0.045, 0.055),
      color: 'red' as const,
      coneUv: null,
      rank: random(),
    }))
  })
}

export const buildFringes = (seed = 23): readonly FringeStrip[] => {
  const random = createRandom(seed)
  return [
    ...Array.from({ length: CONE_COUNT }).flatMap((_, index) => coneStrips(index, random)),
    ...coreStrips(random),
    ...medallionStrips(random),
  ]
}
