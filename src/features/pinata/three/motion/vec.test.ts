import { describe, expect, it } from 'vitest'
import {
  add,
  cross,
  dot,
  IDENTITY_QUAT,
  length,
  normalize,
  angleBetween,
  quatFromAxisAngle,
  quatIntegrate,
  quatMultiply,
  rotate,
  scale,
  sub,
  type Vec3,
} from './vec'

const expectVec = (actual: Vec3, expected: Vec3, digits = 5) => {
  actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index] ?? NaN, digits))
}

describe('vectors', () => {
  it('adds, subtracts and scales without touching the inputs', () => {
    const a: Vec3 = [1, 2, 3]
    const b: Vec3 = [4, 5, 6]

    expect(add(a, b)).toEqual([5, 7, 9])
    expect(sub(b, a)).toEqual([3, 3, 3])
    expect(scale(a, 2)).toEqual([2, 4, 6])
    expect(a).toEqual([1, 2, 3])
  })

  it('measures and normalizes', () => {
    expect(length([3, 4, 0])).toBe(5)
    expectVec(normalize([0, 0, 9]), [0, 0, 1])
    expect(normalize([0, 0, 0])).toEqual([0, 0, 0])
  })

  it('takes dot and cross products', () => {
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32)
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1])
  })
})

describe('quaternions', () => {
  it('rotates a vector around an axis', () => {
    const quarterTurn = quatFromAxisAngle([0, 0, 1], Math.PI / 2)

    expectVec(rotate(quarterTurn, [1, 0, 0]), [0, 1, 0])
    expectVec(rotate(IDENTITY_QUAT, [1, 2, 3]), [1, 2, 3])
  })

  it('composes rotations', () => {
    const quarter = quatFromAxisAngle([0, 1, 0], Math.PI / 2)
    const half = quatMultiply(quarter, quarter)

    expectVec(rotate(half, [1, 0, 0]), [-1, 0, 0])
  })

  it('integrates an angular velocity over time', () => {
    let rotation = IDENTITY_QUAT
    for (let step = 0; step < 100; step += 1) {
      rotation = quatIntegrate(rotation, [0, 0, Math.PI], 0.005)
    }

    expectVec(rotate(rotation, [1, 0, 0]), [0, 1, 0], 3)
    expect(Math.hypot(...rotation)).toBeCloseTo(1, 6)
  })

  it('measures the angle between two vectors', () => {
    expect(angleBetween([1, 0, 0], [0, 1, 0])).toBeCloseTo(Math.PI / 2)
    expect(angleBetween([1, 0, 0], [1, 0, 0])).toBeCloseTo(0)
  })
})
