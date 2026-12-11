import { describe, expect, it } from 'vitest'
import {
  type ActorOptions,
  type ActorState,
  advanceActor,
  breakActor,
  createActor,
  receiveHits,
  repairActor,
} from './actor'
import { isBurstSettled } from './burst'
import { PENDULUM_AT_REST } from './pendulum'
import { MAX_BURST_COUNTS } from './quality'
import { SPARK_SECONDS } from './sparks'

const MOTION: ActorOptions = { isReducedMotion: false, burstCounts: MAX_BURST_COUNTS }
const REDUCED: ActorOptions = { ...MOTION, isReducedMotion: true }

const advance = (state: ActorState, seconds: number, fps = 60, options = MOTION): ActorState =>
  Array.from({ length: Math.round(seconds * fps) }).reduce<ActorState>(
    (current) => advanceActor(current, 1 / fps, options),
    state,
  )

describe('createActor', () => {
  it('hangs a new piñata, remembering the hits it already had', () => {
    const actor = createActor({ hits: 12, isBroken: false })

    expect(actor.phase).toBe('hanging')
    expect(actor.hits).toBe(12)
    expect(actor.pendulum).toEqual(PENDULUM_AT_REST)
  })

  it('mounts an already broken piñata at rest, without the explosion', () => {
    const actor = createActor({ hits: 30, isBroken: true })

    expect(actor.phase).toBe('settled')
    expect(actor.burst && isBurstSettled(actor.burst)).toBe(true)
    expect(actor.sinceBreak).toBe(Number.POSITIVE_INFINITY)
  })

  it('settles the same way for the same score', () => {
    expect(createActor({ hits: 30, isBroken: true }).burst).toEqual(
      createActor({ hits: 30, isBroken: true }).burst,
    )
  })
})

describe('receiveHits', () => {
  const hanging = createActor({ hits: 0, isBroken: false })

  it('pushes the piñata on every new hit', () => {
    const hit = receiveHits(hanging, 1, MOTION)

    expect(hit.hits).toBe(1)
    expect(hit.pendulum).not.toEqual(hanging.pendulum)
    expect(receiveHits(hit, 1, MOTION)).toBe(hit)
  })

  it('pushes harder, but once, when several hits arrive together', () => {
    const single = receiveHits(hanging, 1, MOTION).pendulum.squashVelocity
    const batch = receiveHits(hanging, 4, MOTION).pendulum.squashVelocity

    expect(batch).toBeGreaterThan(single)
    expect(batch).toBeLessThan(single * 4)
  })

  it('follows a reset of the counter without moving', () => {
    const reset = receiveHits({ ...hanging, hits: 20 }, 0, MOTION)

    expect(reset.hits).toBe(0)
    expect(reset.pendulum).toEqual(hanging.pendulum)
  })

  it('keeps still with reduced motion', () => {
    expect(receiveHits(hanging, 3, REDUCED).pendulum).toEqual(PENDULUM_AT_REST)
    expect(receiveHits(hanging, 3, REDUCED).sparks).toEqual([])
  })

  it('throws paper bits on every hit, which fade away on their own', () => {
    const hit = receiveHits(receiveHits(hanging, 1, MOTION), 2, MOTION)

    expect(hit.sparks.map((spark) => spark.hit)).toEqual([1, 2])
    expect(advance(hit, SPARK_SECONDS + 0.1).sparks).toEqual([])
  })
})

describe('breaking', () => {
  const swinging = advance(receiveHits(createActor({ hits: 0, isBroken: false }), 25, MOTION), 0.3)

  it('explodes and then settles on the floor', () => {
    const bursting = breakActor(swinging, MOTION)
    expect(bursting.phase).toBe('bursting')
    expect(bursting.sinceBreak).toBe(0)

    const later = advance(bursting, 9)
    expect(later.phase).toBe('settled')
    expect(later.burst && isBurstSettled(later.burst)).toBe(true)
  })

  it('simulates only the sweets and confetti the current quality draws', () => {
    const cheap = { ...MOTION, burstCounts: { candies: 16, confetti: 60 } }
    const bursting = breakActor(swinging, cheap)

    expect(bursting.burst?.candies).toHaveLength(16)
    expect(bursting.burst?.confetti).toHaveLength(60)
    expect(bursting.burst?.pieces).toEqual(breakActor(swinging, MOTION).burst?.pieces)
  })

  it('drops the paper bits of the hits when it explodes', () => {
    const struck = receiveHits(createActor({ hits: 0, isBroken: false }), 1, MOTION)

    expect(breakActor(struck, MOTION).sparks).toEqual([])
  })

  it('ignores hits and a second break once broken', () => {
    const bursting = breakActor(swinging, MOTION)

    expect(receiveHits(bursting, 99, MOTION).pendulum).toBe(bursting.pendulum)
    expect(breakActor(bursting, MOTION)).toBe(bursting)
  })

  it('does not depend on the frame rate', () => {
    const bursting = breakActor(swinging, MOTION)

    expect(advance(bursting, 1, 30).burst).toEqual(advance(bursting, 1, 120).burst)
  })

  it('skips straight to the rest with reduced motion', () => {
    const broken = breakActor(swinging, REDUCED)

    expect(broken.phase).toBe('settled')
    expect(broken.sinceBreak).toBe(Number.POSITIVE_INFINITY)
  })

  it('can be put back together (dev lab reset)', () => {
    const repaired = repairActor(advance(breakActor(swinging, MOTION), 2))

    expect(repaired.phase).toBe('hanging')
    expect(repaired.burst).toBeNull()
    expect(repaired.sinceBreak).toBeNull()
  })
})
