import { describe, expect, it } from 'vitest'
import { coneAxis, PIECES, STAR } from '../model/layout'
import { damageLook } from './damageLook'
import { PENDULUM_AT_REST } from './pendulum'
import {
  offsetPoint,
  pieceOffset,
  PIVOT,
  piecePoses,
  rigAngles,
  rigPoint,
  rigRotation,
} from './rig'
import { IDENTITY_QUAT, scale } from './vec'

const STILL = { swing: 0, tilt: 0, twist: 0, roll: 0 }

describe('rig', () => {
  it('hangs the piñata straight when nothing moves', () => {
    expect(rigRotation(STILL)).toEqual(IDENTITY_QUAT)
    expect(rigPoint(IDENTITY_QUAT, [0, 0, 0])).toEqual([0, 0, 0])
  })

  it('swings around the hook above the frame', () => {
    const rotation = rigRotation({ ...STILL, swing: 0.2 })
    const center = rigPoint(rotation, [0, 0, 0])

    expect(PIVOT[1]).toBeGreaterThan(1.5)
    expect(Math.abs(center[0])).toBeGreaterThan(0.3)
    expect(Math.hypot(center[0], center[1] - PIVOT[1])).toBeCloseTo(PIVOT[1])
  })

  it('places every piece where the rig puts it', () => {
    piecePoses(STILL).forEach((pose, index) => {
      pose.center.forEach((value, axis) =>
        expect(value).toBeCloseTo(PIECES[index]?.center[axis] ?? NaN, 9),
      )
    })
    expect(piecePoses({ ...STILL, swing: 0.1 })[0]?.center).not.toEqual(PIECES[0]?.center)
  })

  it('adds the idle sway unless motion is reduced', () => {
    expect(rigAngles(PENDULUM_AT_REST, 3, false)).not.toEqual(STILL)
    expect(rigAngles({ ...PENDULUM_AT_REST, swing: 0.2 }, 3, true)).toEqual(STILL)
  })

  it('carries the hit jolt, except with reduced motion', () => {
    const jolted = { ...PENDULUM_AT_REST, roll: 0.15 }

    expect(rigAngles(jolted, 3, false).roll).toBe(0.15)
    expect(rigAngles(jolted, 3, true).roll).toBe(0)
  })
})

describe('pieceOffset', () => {
  const tip = (index: number) => scale(coneAxis(index), STAR.tipRadius)
  const LOWER_RIGHT = PIECES.findIndex((piece) => piece.id === 'cone-3')

  it('leaves an intact piñata in place', () => {
    const intact = damageLook(0)

    PIECES.forEach((piece) => {
      const moved = offsetPoint(pieceOffset(piece, intact), piece.center)
      moved.forEach((value, axis) => expect(value).toBeCloseTo(piece.center[axis] ?? NaN))
    })
  })

  it('lets a loose cone droop towards the floor', () => {
    const piece = PIECES[LOWER_RIGHT]
    if (!piece) throw new Error('missing cone')
    const drooped = offsetPoint(pieceOffset(piece, damageLook(1)), tip(3))

    expect(drooped[1]).toBeLessThan(tip(3)[1] - 0.02)
  })

  it('opens a gap between the core shards', () => {
    const shards = PIECES.filter((piece) => piece.kind === 'shard')
    const cracked = damageLook(1)

    shards.forEach((piece) => {
      const moved = offsetPoint(pieceOffset(piece, cracked), piece.center)
      expect(Math.hypot(moved[0], moved[1])).toBeGreaterThan(
        Math.hypot(piece.center[0], piece.center[1]),
      )
    })
  })
})
