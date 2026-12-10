import { describe, expect, it } from 'vitest'
import { length } from '../motion/vec'
import {
  CONE_COUNT,
  coneAxis,
  conePoint,
  coreDepthAt,
  PIECES,
  SHARD_COUNT,
  shardDirection,
  STAR,
} from './layout'

describe('star layout', () => {
  it('spreads five cones every 72° starting at the top', () => {
    expect(CONE_COUNT).toBe(5)
    expect(coneAxis(0)[0]).toBeCloseTo(0)
    expect(coneAxis(0)[1]).toBeCloseTo(1)
    expect(coneAxis(3)[0]).toBeGreaterThan(0)
    expect(coneAxis(3)[1]).toBeLessThan(0)
  })

  it('puts every cone tip on the star radius and the base inside the core', () => {
    for (let index = 0; index < CONE_COUNT; index += 1) {
      expect(length(conePoint(index, 1, 0))).toBeCloseTo(STAR.tipRadius)
      expect(length(conePoint(index, 0, 0.5))).toBeLessThan(STAR.coreRadius)
    }
  })

  it('faces the cone seam away from the camera (u = 0.5 looks at +z)', () => {
    const front = conePoint(0, 0.5, 0.5)

    expect(front[2]).toBeGreaterThan(0)
    expect(front[0]).toBeCloseTo(0)
  })

  it('makes the core thickest in the middle and thin at the rim', () => {
    expect(coreDepthAt(0)).toBeCloseTo(STAR.coreDepth)
    expect(coreDepthAt(STAR.coreRadius)).toBeCloseTo(0)
    expect(coreDepthAt(STAR.coreRadius * 2)).toBe(0)
    expect(coreDepthAt(0.3)).toBeGreaterThan(coreDepthAt(0.5))
  })

  it('hides the base of every cone behind the front of the core', () => {
    const samples = Array.from({ length: 21 }, (_, step) => step / 20)
    const poking = samples.flatMap((u) =>
      samples
        .map((t) => conePoint(2, t * 0.4, u))
        .filter(([x, y]) => Math.hypot(x, y) < STAR.coreRadius - 0.03)
        .filter(([x, y, z]) => z > coreDepthAt(Math.hypot(x, y))),
    )

    expect(poking).toEqual([])
  })

  it('splits the core in shards that cover the whole circle', () => {
    const directions = Array.from({ length: SHARD_COUNT }, (_, index) => shardDirection(index))
    const sum = directions.reduce<[number, number]>(
      (total, [x, y]) => [total[0] + x, total[1] + y],
      [0, 0],
    )

    expect(sum[0]).toBeCloseTo(0)
    expect(sum[1]).toBeCloseTo(0)
  })

  it('lists the pieces that fly apart: 5 cones, the core shards and the medallion', () => {
    const kinds = PIECES.map((piece) => piece.kind)

    expect(kinds.filter((kind) => kind === 'cone')).toHaveLength(CONE_COUNT)
    expect(kinds.filter((kind) => kind === 'shard')).toHaveLength(SHARD_COUNT)
    expect(kinds.filter((kind) => kind === 'medallion')).toHaveLength(1)
    expect(new Set(PIECES.map((piece) => piece.id)).size).toBe(PIECES.length)
  })
})
