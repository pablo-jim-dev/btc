import { describe, expect, it } from 'vitest'
import { hitSide } from './pendulum'
import { MAX_BURST_COUNTS, QUALITY_TIERS } from './quality'
import {
  addSpark,
  ageSparks,
  type HitSpark,
  MAX_SPARK_GROUPS,
  SPARK_SECONDS,
  SPARK_SIZE,
  SPARKS_PER_HIT,
  sparkPoses,
} from './sparks'

const ORIGIN = [0, 0, 0] as const
const at = (hit: number, age: number): HitSpark => ({ hit, age, strength: 1 })
const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length

describe('hit sparks', () => {
  it('throws a handful of paper bits per hit while they live', () => {
    expect(sparkPoses([at(1, 0.1), at(2, 0)], ORIGIN)).toHaveLength(2 * SPARKS_PER_HIT)
    expect(ageSparks([at(1, 0.1)], SPARK_SECONDS)).toEqual([])
  })

  it('throws a burst of at least 15 paper bits per hit so it reads as a blow', () => {
    expect(SPARKS_PER_HIT).toBeGreaterThanOrEqual(15)
  })

  it('fits in the confetti mesh of the cheapest quality', () => {
    const lowest = Math.min(...QUALITY_TIERS.map((tier) => tier.confetti))

    expect(SPARKS_PER_HIT * MAX_SPARK_GROUPS).toBeLessThanOrEqual(lowest)
    expect(SPARKS_PER_HIT * MAX_SPARK_GROUPS).toBeLessThanOrEqual(MAX_BURST_COUNTS.confetti)
  })

  it('keeps only the latest groups however fast the hits come', () => {
    const many = Array.from({ length: 10 }).reduce<readonly HitSpark[]>(
      (sparks, _, hit) => addSpark(sparks, hit, 1),
      [],
    )

    expect(many).toHaveLength(MAX_SPARK_GROUPS)
    expect(many.at(-1)?.hit).toBe(9)
  })

  it('flies out of the struck side, opposite to the push', () => {
    const hit = 3
    const xs = sparkPoses([at(hit, 0.2)], ORIGIN).map((pose) => pose.position[0])

    expect(Math.sign(mean(xs))).toBe(-hitSide(hit))
  })

  it('falls and shrinks away before it disappears', () => {
    const heights = (age: number) =>
      mean(sparkPoses([at(5, age)], ORIGIN).map((p) => p.position[1]))
    const scales = (age: number) => sparkPoses([at(5, age)], ORIGIN).map((p) => p.scale)

    expect(heights(SPARK_SECONDS * 0.95)).toBeLessThan(heights(SPARK_SECONDS * 0.4))
    expect(Math.max(...scales(SPARK_SECONDS * 0.98))).toBeLessThan(0.1 * SPARK_SIZE)
    expect(Math.min(...scales(0))).toBe(SPARK_SIZE)
  })

  it('throws the same bits for the same hit, from wherever the star hangs', () => {
    const here = sparkPoses([at(4, 0.3)], ORIGIN)
    const moved = sparkPoses([at(4, 0.3)], [0.5, 0, 0])

    expect(sparkPoses([at(4, 0.3)], ORIGIN)).toEqual(here)
    expect(moved[0]?.position[0]).toBeCloseTo((here[0]?.position[0] ?? 0) + 0.5)
  })

  it('never mutates the list it ages', () => {
    const sparks = [at(1, 0)]

    ageSparks(sparks, 0.1)

    expect(sparks).toEqual([at(1, 0)])
  })
})
