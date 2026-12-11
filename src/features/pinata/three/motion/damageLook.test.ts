import { describe, expect, it } from 'vitest'
import { damageFromHits } from '../../damage'
import { damageLook } from './damageLook'

const LOWER_RIGHT = 3
const LEFT = 1
const LOWER_LEFT = 2

const tears = (damage: number) => damageLook(damage).cones.map((cone) => cone.tear)

describe('damageLook', () => {
  it('leaves an intact piñata untouched', () => {
    const look = damageLook(0)

    expect(look.cones.every((cone) => cone.tear === 0 && cone.loosen === 0)).toBe(true)
    expect(look.coreGap).toBe(0)
  })

  it('cracks only the lower right cone at light damage (Figma 3:371)', () => {
    const light = tears(damageFromHits(6))

    expect(light[LOWER_RIGHT]).toBeGreaterThan(0)
    expect(light[LOWER_RIGHT]).toBeLessThan(0.2)
    expect(light.filter((tear) => tear > 0)).toHaveLength(1)
  })

  it('opens the lower right cone at medium damage (Figma 3:417)', () => {
    const look = damageLook(damageFromHits(27))

    expect(look.cones[LOWER_RIGHT]?.tear).toBeGreaterThan(0.6)
    expect(look.coreGap).toBe(0)
  })

  it('tears the left cones and cracks the core at heavy damage (Figma 3:463)', () => {
    const look = damageLook(damageFromHits(51))

    expect(look.cones[LEFT]?.tear).toBeGreaterThan(0.5)
    expect(look.cones[LOWER_LEFT]?.tear).toBeGreaterThan(0)
    expect(look.coreGap).toBeGreaterThan(0)
  })

  it('cracks the paper from the first hits', () => {
    expect(damageLook(damageFromHits(3)).cones[LOWER_RIGHT]?.tear).toBeGreaterThan(0)
  })

  it('only grows with damage and never goes past 1', () => {
    const steps = Array.from({ length: 101 }, (_, hit) => damageLook(hit / 100))

    steps.slice(1).forEach((look, index) => {
      const previous = steps[index]
      look.cones.forEach((cone, coneIndex) => {
        expect(cone.tear).toBeGreaterThanOrEqual(previous?.cones[coneIndex]?.tear ?? 0)
        expect(cone.tear).toBeLessThanOrEqual(1)
      })
      expect(look.coreGap).toBeGreaterThanOrEqual(previous?.coreGap ?? 0)
    })
  })

  it('clamps damage outside 0..1', () => {
    expect(damageLook(-1)).toEqual(damageLook(0))
    expect(damageLook(7)).toEqual(damageLook(1))
  })
})
