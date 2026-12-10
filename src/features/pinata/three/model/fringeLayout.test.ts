import { describe, expect, it } from 'vitest'
import { cross, dot, length, sub, type Vec3 } from '../motion/vec'
import { buildFringes, type FringeStrip } from './fringeLayout'
import {
  coneAxis,
  coneBase,
  coneRadiusAt,
  coneTAt,
  CONE_LENGTH,
  coreDepthAt,
  PIECES,
  shardDirection,
} from './layout'

const strips = buildFringes()
const ofKind = (kind: string) => strips.filter((strip) => PIECES[strip.piece]?.kind === kind)

/** Distancia al eje del cono y altura `t` de un punto. */
const coneCoordinates = (index: number, point: Vec3) => {
  const relative = sub(point, coneBase(index))
  const along = dot(relative, coneAxis(index))
  const radial = length(
    sub(relative, [
      coneAxis(index)[0] * along,
      coneAxis(index)[1] * along,
      coneAxis(index)[2] * along,
    ]),
  )
  return { t: along / CONE_LENGTH, radial }
}

const freeEnd = (strip: FringeStrip): Vec3 =>
  sub(strip.position, [
    strip.yAxis[0] * strip.height,
    strip.yAxis[1] * strip.height,
    strip.yAxis[2] * strip.height,
  ])

describe('buildFringes', () => {
  it('is deterministic and stays inside the triangle budget', () => {
    expect(buildFringes()).toEqual(strips)
    expect(strips.length).toBeGreaterThan(700)
    // El presupuesto real (<60k triángulos) se comprueba en geometry.test.
    expect(strips.length).toBeLessThan(1_800)
  })

  it('dresses every piece', () => {
    PIECES.forEach((_, index) => {
      expect(strips.some((strip) => strip.piece === index)).toBe(true)
    })
  })

  it('gives each strip an orthonormal, right-handed frame', () => {
    strips.forEach(({ xAxis, yAxis, zAxis }) => {
      expect(length(xAxis)).toBeCloseTo(1)
      expect(dot(xAxis, yAxis)).toBeCloseTo(0)
      const z = cross(xAxis, yAxis)
      z.forEach((value, axis) => expect(value).toBeCloseTo(zAxis[axis] ?? NaN))
    })
  })

  it('glues the cone strips on the cone and lifts their free end off it', () => {
    ofKind('cone').forEach((strip) => {
      const index = PIECES[strip.piece]?.index ?? 0
      const attached = coneCoordinates(index, strip.position)
      expect(attached.radial).toBeCloseTo(coneRadiusAt(attached.t), 1)
      const free = coneCoordinates(index, freeEnd(strip))
      expect(free.radial).toBeGreaterThan(coneRadiusAt(free.t))
      expect(strip.coneUv).not.toBeNull()
    })
  })

  it('colours the cone rings blue at the base, gold in the middle and red near the tip', () => {
    const colourAt = (t: number) =>
      ofKind('cone').find((strip) => Math.abs((strip.coneUv?.[1] ?? -1) - t) < 0.03)?.color

    // En distancia al centro de la estrella, como las bandas del PNG.
    expect(colourAt(coneTAt(0.49))).toBe('blue')
    expect(colourAt(coneTAt(0.72))).toBe('gold')
    expect(colourAt(coneTAt(0.9))).toBe('red')
  })

  it('lays the core strips on the front face of the shard they belong to', () => {
    ofKind('shard').forEach((strip) => {
      const [x, y, z] = strip.position
      expect(z).toBeCloseTo(coreDepthAt(Math.hypot(x, y)), 1)
      const direction = shardDirection(PIECES[strip.piece]?.index ?? 0)
      expect((x * direction[0] + y * direction[1]) / Math.hypot(x, y)).toBeGreaterThan(0.49)
      expect(strip.coneUv).toBeNull()
    })
  })

  it('outlines the medallion in red', () => {
    const medallion = ofKind('medallion')

    expect(medallion.length).toBeGreaterThan(30)
    expect(medallion.every((strip) => strip.color === 'red')).toBe(true)
  })

  it('ranks strips at random so a lower quality drops them evenly', () => {
    const ranks = strips.map((strip) => strip.rank)

    expect(Math.min(...ranks)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...ranks)).toBeLessThan(1)
  })
})
