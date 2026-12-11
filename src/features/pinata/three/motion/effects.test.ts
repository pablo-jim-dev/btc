import { describe, expect, it } from 'vitest'
import {
  FLASH_SECONDS,
  flashAt,
  framingAt,
  HIT_KICK,
  HIT_LIGHT_SHARE,
  hitKick,
  hitLight,
  shakeAt,
} from './effects'
import { length } from './vec'

describe('break effects', () => {
  it('flashes at the break and fades out', () => {
    expect(flashAt(0)).toBe(1)
    expect(flashAt(FLASH_SECONDS / 2)).toBeGreaterThan(0)
    expect(flashAt(FLASH_SECONDS / 2)).toBeLessThan(1)
    expect(flashAt(FLASH_SECONDS)).toBe(0)
    expect(flashAt(-1)).toBe(0)
    expect(flashAt(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('shakes the camera hard at first and then calms down', () => {
    const early = Math.max(...[0.02, 0.05, 0.08].map((t) => length(shakeAt(t))))
    const late = Math.max(...[1.5, 1.6, 1.7].map((t) => length(shakeAt(t))))

    expect(early).toBeGreaterThan(0.02)
    expect(late).toBeLessThan(0.002)
    expect(shakeAt(-1)).toEqual([0, 0, 0])
    expect(shakeAt(Number.POSITIVE_INFINITY)).toEqual([0, 0, 0])
  })

  it('moves the framing from the hanging piñata to the floor', () => {
    expect(framingAt(0)).toBe(0)
    expect(framingAt(10)).toBe(1)
    const steps = [0.2, 0.5, 0.8, 1.1, 1.4].map(framingAt)
    steps
      .slice(1)
      .forEach((value, index) => expect(value).toBeGreaterThanOrEqual(steps[index] ?? 1))
  })
})

describe('hit effects', () => {
  const times = Array.from({ length: 30 }, (_, step) => step / 60)

  it('kicks the camera hard enough to read on a phone (at least 0.05 units)', () => {
    expect(HIT_KICK).toBeGreaterThanOrEqual(0.05)
  })

  it('kicks the camera on a hit, never more than HIT_KICK', () => {
    const kicks = times.map((time) => length(hitKick(1, time)))

    expect(Math.max(...kicks)).toBeGreaterThan(HIT_KICK / 2)
    expect(Math.max(...kicks)).toBeLessThanOrEqual(HIT_KICK)
  })

  it('leaves the camera alone without a hit', () => {
    expect(times.every((time) => length(hitKick(0, time)) === 0)).toBe(true)
  })

  it('lights the piñata on a hit, softer than the break flash', () => {
    expect(hitLight(1)).toBe(HIT_LIGHT_SHARE)
    expect(HIT_LIGHT_SHARE).toBeLessThan(flashAt(0))
    expect(hitLight(0)).toBe(0)
    expect(hitLight(0.5)).toBeLessThan(hitLight(1))
  })
})
