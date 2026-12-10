import { describe, expect, it } from 'vitest'
import { PIECES } from '../model/layout'
import {
  BURST_ARENA,
  type BurstInput,
  createBurst,
  isBurstSettled,
  restingPoses,
  settleBurst,
  stepBurst,
} from './burst'
import { length, sub } from './vec'

const input = (seed: number): BurstInput => ({
  seed,
  poses: restingPoses(),
  origin: [0, 0, 0],
  counts: { candies: 12, confetti: 30 },
})

describe('createBurst', () => {
  it('launches every piece, candy and confetti', () => {
    const burst = createBurst(input(1))

    expect(burst.pieces).toHaveLength(PIECES.length)
    expect(burst.candies).toHaveLength(12)
    expect(burst.confetti).toHaveLength(30)
  })

  it('throws the pieces away from the centre and upwards', () => {
    const burst = createBurst(input(1))

    burst.pieces.forEach((piece, index) => {
      const [outwardX] = sub(restingPoses()[index]?.center ?? [0, 0, 0], [0, 0, 0])
      expect(outwardX * piece.velocity[0]).toBeGreaterThanOrEqual(0)
      expect(piece.velocity[1]).toBeGreaterThan(0)
    })
  })

  it('repeats exactly with the same seed and changes with another', () => {
    expect(createBurst(input(5))).toEqual(createBurst(input(5)))
    expect(createBurst(input(5))).not.toEqual(createBurst(input(6)))
  })

  it('starts the pieces where the piñata was', () => {
    const burst = createBurst(input(2))

    burst.pieces.forEach((piece, index) => {
      expect(piece.position).toEqual(restingPoses()[index]?.center)
    })
  })
})

describe('stepping the burst', () => {
  it('moves everything and keeps it inside the frame', () => {
    const start = createBurst(input(3))
    const later = stepBurst(start, 0.2)

    expect(later.pieces[0]?.position).not.toEqual(start.pieces[0]?.position)
    ;[...later.pieces, ...later.candies, ...later.confetti].forEach((body) => {
      expect(Math.abs(body.position[0])).toBeLessThanOrEqual(BURST_ARENA.halfWidth)
    })
  })

  it('settles on the floor, the same way every time', () => {
    const settled = settleBurst(createBurst(input(4)))

    expect(isBurstSettled(settled)).toBe(true)
    expect(settleBurst(createBurst(input(4)))).toEqual(settled)
    settled.candies.forEach((candy) => {
      expect(candy.position[1]).toBeCloseTo(BURST_ARENA.floorY + candy.radius, 2)
    })
  })

  it('spreads the debris instead of piling it in one spot', () => {
    const settled = settleBurst(createBurst(input(8)))
    const xs = settled.candies.map((candy) => candy.position[0])

    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.8)
    expect(length(sub(settled.pieces[0]?.position ?? [0, 0, 0], [0, 0, 0]))).toBeGreaterThan(0.5)
  })
})
