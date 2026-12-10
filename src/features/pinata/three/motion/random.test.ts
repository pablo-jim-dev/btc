import { describe, expect, it } from 'vitest'
import { createRandom, hashSeed, pick, range } from './random'

const take = (seed: number, count: number) => {
  const random = createRandom(seed)
  return Array.from({ length: count }, () => random())
}

describe('createRandom', () => {
  it('repeats the same sequence for the same seed', () => {
    expect(take(42, 20)).toEqual(take(42, 20))
  })

  it('gives a different sequence for another seed', () => {
    expect(take(42, 5)).not.toEqual(take(43, 5))
  })

  it('stays in [0, 1) and spreads over the range', () => {
    const values = take(7, 2_000)

    expect(Math.min(...values)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...values)).toBeLessThan(1)
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    expect(mean).toBeCloseTo(0.5, 1)
  })
})

describe('range and pick', () => {
  it('maps the next value into [min, max)', () => {
    const random = createRandom(1)
    const values = Array.from({ length: 200 }, () => range(random, -2, 3))

    expect(values.every((value) => value >= -2 && value < 3)).toBe(true)
  })

  it('picks every item eventually', () => {
    const random = createRandom(3)
    const picked = new Set(Array.from({ length: 100 }, () => pick(random, ['a', 'b', 'c'])))

    expect(picked).toEqual(new Set(['a', 'b', 'c']))
  })
})

describe('hashSeed', () => {
  it('is stable and depends on every value', () => {
    expect(hashSeed(1, 2)).toBe(hashSeed(1, 2))
    expect(hashSeed(1, 2)).not.toBe(hashSeed(2, 1))
    expect(hashSeed(1, 2)).not.toBe(hashSeed(1, 3))
  })

  it('returns an unsigned 32-bit integer', () => {
    const seed = hashSeed(-5, 1e9)

    expect(Number.isInteger(seed)).toBe(true)
    expect(seed).toBeGreaterThanOrEqual(0)
    expect(seed).toBeLessThan(2 ** 32)
  })
})
