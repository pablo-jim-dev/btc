import { type BufferGeometry, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { MAX_BURST_COUNTS, QUALITY_TIERS } from '../motion/quality'
import { buildFringes } from './fringeLayout'
import {
  createCandyGeometry,
  createConeGeometry,
  createConfettiGeometry,
  createCordGeometry,
  createMedallionGeometry,
  createShardGeometry,
  createStripGeometry,
  triangleCount,
} from './geometry'
import { CONE_COUNT, SHARD_COUNT, STAR } from './layout'

const vertices = (geometry: BufferGeometry) => {
  const position = geometry.getAttribute('position')
  return Array.from({ length: position.count }, (_, index) =>
    new Vector3().fromBufferAttribute(position, index),
  )
}

const MOBILE_TRIANGLE_BUDGET = 60_000

describe('piñata geometry', () => {
  it('puts each cone tip on the star radius', () => {
    for (let index = 0; index < CONE_COUNT; index += 1) {
      const farthest = Math.max(...vertices(createConeGeometry(index)).map((v) => v.length()))
      expect(farthest).toBeCloseTo(STAR.tipRadius, 2)
    }
  })

  it('paints the core shards gold in the middle and blue at the rim', () => {
    const geometry = createShardGeometry(0)
    const colors = geometry.getAttribute('color')
    const points = vertices(geometry)
    const inner = points.findIndex((point) => Math.hypot(point.x, point.y) < 0.2)
    const outer = points.findIndex((point) => Math.hypot(point.x, point.y) > STAR.discRadius + 0.05)

    expect(colors.getX(inner)).toBeGreaterThan(colors.getZ(inner))
    expect(colors.getZ(outer)).toBeGreaterThan(colors.getX(outer))
  })

  it('bulges the core towards the camera', () => {
    const depth = Math.max(...vertices(createShardGeometry(1)).map((point) => point.z))

    expect(depth).toBeCloseTo(STAR.coreDepth, 2)
  })

  it('keeps the back of the core thinner than the front, so its shards are not bulky', () => {
    const back = Math.min(...vertices(createShardGeometry(1)).map((point) => point.z))

    expect(back).toBeCloseTo(-STAR.coreDepth * STAR.coreBackRatio, 2)
    expect(STAR.coreBackRatio).toBeLessThan(1)
  })

  it('stacks the gold star on top of the red one', () => {
    const points = vertices(createMedallionGeometry())

    expect(Math.max(...points.map((point) => point.z))).toBeGreaterThan(STAR.coreDepth)
    expect(Math.max(...points.map((point) => point.y))).toBeCloseTo(STAR.medallionRimOuter, 1)
  })

  it('stays under 60k triangles with every particle at the highest quality', () => {
    const fringes = buildFringes().length
    const total =
      Array.from({ length: CONE_COUNT }, (_, index) => triangleCount(createConeGeometry(index)))
        .concat(
          Array.from({ length: SHARD_COUNT }, (_, index) =>
            triangleCount(createShardGeometry(index)),
          ),
        )
        .reduce((sum, value) => sum + value, 0) +
      triangleCount(createMedallionGeometry()) +
      triangleCount(createCordGeometry()) +
      fringes * triangleCount(createStripGeometry()) +
      MAX_BURST_COUNTS.candies * triangleCount(createCandyGeometry()) +
      MAX_BURST_COUNTS.confetti * triangleCount(createConfettiGeometry())

    expect(QUALITY_TIERS[0].candies).toBeLessThanOrEqual(MAX_BURST_COUNTS.candies)
    expect(total).toBeLessThan(MOBILE_TRIANGLE_BUDGET)
  })
})
