import { describe, expect, it } from 'vitest'
import { CONE_TEAR_CENTERS, isTorn, tearDistance, TEAR_GLSL } from './tear'

const flatNoise = () => 0.5
const center = CONE_TEAR_CENTERS[3] ?? ([0.5, 0.6] as const)

describe('tear mask', () => {
  it('tears nothing without damage', () => {
    expect(isTorn(center[0], center[1], center, 0, flatNoise)).toBe(false)
  })

  it('opens from the tear centre outwards', () => {
    expect(isTorn(center[0], center[1], center, 0.1, flatNoise)).toBe(true)
    expect(isTorn(center[0], center[1] + 0.3, center, 0.1, flatNoise)).toBe(false)
    expect(isTorn(center[0], center[1] + 0.3, center, 1, flatNoise)).toBe(true)
  })

  it('runs along the cone (a slit) before it goes around it', () => {
    const along = tearDistance(center[0], center[1] + 0.1, center, 0.5, flatNoise)
    const around = tearDistance(center[0] + 0.1, center[1], center, 0.5, flatNoise)

    expect(along).toBeLessThan(around)
  })

  it('keeps the tear on the side facing the camera', () => {
    CONE_TEAR_CENTERS.forEach(([u]) => expect(Math.abs(u - 0.5)).toBeLessThan(0.1))
    expect(isTorn(0, center[1], center, 1, flatNoise)).toBe(false)
  })

  it('ships the same constants to the shader', () => {
    expect(TEAR_GLSL).toContain('btcTearDistance')
    expect(TEAR_GLSL).toMatch(/vec2\(3\.0+, 1\.20*\)/)
  })
})
