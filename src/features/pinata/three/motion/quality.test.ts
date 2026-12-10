import { describe, expect, it } from 'vitest'
import {
  fpsBounds,
  initialQuality,
  QUALITY_TIERS,
  type QualityEvent,
  qualityReducer,
  type QualityState,
} from './quality'

const LOWEST = QUALITY_TIERS.length - 1

describe('quality tiers', () => {
  it('never renders above 1.75× pixels and gets cheaper at every step', () => {
    expect(QUALITY_TIERS[0]?.maxDpr).toBe(1.75)
    QUALITY_TIERS.slice(1).forEach((tier, index) => {
      const better = QUALITY_TIERS[index]
      expect(tier.maxDpr).toBeLessThanOrEqual(better?.maxDpr ?? 0)
      expect(tier.confetti).toBeLessThan(better?.confetti ?? 0)
      expect(tier.fringeRatio).toBeLessThan(better?.fringeRatio ?? 0)
    })
    expect(QUALITY_TIERS[LOWEST]?.maxDpr).toBe(1)
  })
})

describe('initialQuality', () => {
  it.each([
    [{ isDesktop: true, cores: 2 }, 0],
    [{ isDesktop: false, cores: 8, memoryGb: 8 }, 0],
    [{ isDesktop: false, cores: 6 }, 0],
    [{ isDesktop: false, cores: 4, memoryGb: 4 }, 1],
    [{ isDesktop: false, cores: 8, memoryGb: 2 }, 1],
    [{ isDesktop: false, cores: 2 }, 2],
    [{ isDesktop: false, memoryGb: 1 }, 2],
    [{ isDesktop: false }, 1],
  ])('starts %o at tier %d', (hints, tier) => {
    expect(initialQuality(hints)).toMatchObject({ tier, shouldFallback: false })
  })
})

describe('qualityReducer', () => {
  const at = (tier: number): QualityState => ({ ...initialQuality({ isDesktop: true }), tier })
  const run = (state: QualityState, events: readonly QualityEvent[]) =>
    events.reduce(qualityReducer, state)

  it('degrades one step when the frame rate drops', () => {
    expect(run(at(0), ['decline']).tier).toBe(1)
  })

  it('asks for the 2D piñata when even the cheapest tier is too slow', () => {
    expect(run(at(LOWEST), ['decline'])).toMatchObject({ tier: LOWEST, shouldFallback: true })
  })

  it('upgrades again when there is room', () => {
    expect(run(at(2), ['incline']).tier).toBe(1)
  })

  it('ignores upgrades at the best tier, however long the round runs smoothly', () => {
    const smooth = at(0)
    const afterRound = run(smooth, Array<QualityEvent>(20).fill('incline'))

    expect(afterRound).toBe(smooth)
    expect(run(afterRound, ['decline', 'incline']).tier).toBe(0)
  })

  it('stops upgrading after flip-flopping 3 times, but can still degrade', () => {
    const flipFlopped = run(at(0), ['decline', 'incline', 'decline', 'incline', 'decline'])

    expect(run(flipFlopped, ['incline']).tier).toBe(1)
    expect(run(flipFlopped, ['incline', 'decline']).tier).toBe(2)
  })
})

describe('fpsBounds', () => {
  it('targets 45 fps or more on a 60 Hz screen', () => {
    const [lower] = fpsBounds(60)

    expect(lower).toBeLessThanOrEqual(45)
    expect(lower).toBeGreaterThanOrEqual(35)
  })

  it('treats a steady 30 fps as fine when the browser caps animation at 30 (iOS Low Power Mode)', () => {
    const [lower, upper] = fpsBounds(30)

    expect(30).toBeGreaterThanOrEqual(upper)
    expect(lower).toBeLessThan(25)
    expect(lower).toBeGreaterThanOrEqual(18)
  })

  it('expects more from a 120 Hz screen', () => {
    expect(fpsBounds(120)[0]).toBeGreaterThan(fpsBounds(60)[0])
  })
})
