import { describe, expect, it } from 'vitest'
import { damageFromHits, FULL_DAMAGE_HITS, stageFromDamage } from './damage'

describe('damageFromHits', () => {
  it.each([
    [0, 0],
    [FULL_DAMAGE_HITS / 2, 0.5],
    [FULL_DAMAGE_HITS, 1],
    [FULL_DAMAGE_HITS * 4, 1],
    [-5, 0],
  ])('maps %d hits to %d', (hits, damage) => {
    expect(damageFromHits(hits)).toBe(damage)
  })
})

describe('stageFromDamage', () => {
  it.each([
    [0, 'intact'],
    [4, 'intact'],
    [5, 'light'],
    [20, 'light'],
    [21, 'medium'],
    [41, 'medium'],
    [42, 'heavy'],
    [1000, 'heavy'],
  ])('shows %d hits as %s', (hits, stage) => {
    expect(stageFromDamage(damageFromHits(hits))).toBe(stage)
  })

  // iPhone real: con 100 golpes para el daño máximo los primeros golpes no se notaban.
  it('shows damage after the first few hits and the worst in the first half of a round', () => {
    expect(stageFromDamage(damageFromHits(5))).not.toBe('intact')
    expect(FULL_DAMAGE_HITS).toBeLessThanOrEqual(60)
  })

  it('never breaks the piñata by damage alone', () => {
    expect(stageFromDamage(1)).not.toBe('broken')
  })
})
