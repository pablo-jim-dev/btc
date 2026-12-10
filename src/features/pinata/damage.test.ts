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
    [14, 'intact'],
    [15, 'light'],
    [39, 'light'],
    [40, 'medium'],
    [74, 'medium'],
    [75, 'heavy'],
    [1000, 'heavy'],
  ])('shows %d hits as %s', (hits, stage) => {
    expect(stageFromDamage(damageFromHits(hits))).toBe(stage)
  })

  it('never breaks the piñata by damage alone', () => {
    expect(stageFromDamage(1)).not.toBe('broken')
  })
})
