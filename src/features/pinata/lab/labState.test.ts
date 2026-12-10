import { describe, expect, it } from 'vitest'
import { damageFromHits } from '../damage'
import {
  describeRenderer,
  INITIAL_LAB,
  labReducer,
  type LabAction,
  type LabState,
} from './labState'

const run = (actions: readonly LabAction[], from: LabState = INITIAL_LAB) =>
  actions.reduce(labReducer, from)

describe('labReducer', () => {
  it('starts with an intact 3D piñata at the mobile size', () => {
    expect(INITIAL_LAB).toMatchObject({
      hits: 0,
      damage: 0,
      broken: false,
      variant: '3d',
      size: 'mobile',
    })
  })

  it('counts hits and lets the damage follow them, as in the game', () => {
    const state = run([{ type: 'hit' }, { type: 'hit' }, { type: 'hit' }])

    expect(state.hits).toBe(3)
    expect(state.damage).toBe(damageFromHits(3))
  })

  it('jumps the damage to the next stage without hitting', () => {
    const states = [1, 2, 3, 4, 5].map((count) =>
      run(Array.from({ length: count }, () => ({ type: 'damage-up' }) as const)),
    )

    expect(states.map((state) => state.damage)).toEqual([0.15, 0.4, 0.75, 1, 1])
    expect(states.every((state) => state.hits === 0)).toBe(true)
  })

  it('keeps the damage reached with damage-up when hitting afterwards', () => {
    const state = run([{ type: 'damage-up' }, { type: 'damage-up' }, { type: 'hit' }])

    expect(state.damage).toBe(0.4)
  })

  it('ignores hits and damage once broken', () => {
    const broken = run([{ type: 'hit' }, { type: 'break' }])

    expect(run([{ type: 'hit' }, { type: 'damage-up' }], broken)).toBe(broken)
  })

  it('resets to an intact piñata on the same instance', () => {
    const state = run([
      { type: 'hit' },
      { type: 'damage-up' },
      { type: 'break' },
      { type: 'reset' },
    ])

    expect(state).toMatchObject({ hits: 0, damage: 0, broken: false, generation: 0 })
  })

  it('remounts the piñata with the current props (resuming a broken one)', () => {
    const state = run([{ type: 'hit' }, { type: 'break' }, { type: 'remount' }])

    expect(state).toMatchObject({ hits: 1, broken: true, generation: 1 })
  })

  it('switches renderer and size', () => {
    const state = run([
      { type: 'variant', variant: '2d' },
      { type: 'size', size: 'desktop' },
    ])

    expect(state).toMatchObject({ variant: '2d', size: 'desktop' })
  })
})

describe('describeRenderer', () => {
  it.each([
    [{ variant: '3d', fallback: null, hasWebGL: true, isEnabled: true }, '3D'],
    [{ variant: '2d', fallback: null, hasWebGL: true, isEnabled: true }, '2D (elegida)'],
    [
      { variant: '3d', fallback: null, hasWebGL: true, isEnabled: false },
      '2D (VITE_PINATA_3D=off)',
    ],
    [{ variant: '3d', fallback: null, hasWebGL: false, isEnabled: true }, '2D (sin WebGL)'],
    [
      { variant: '3d', fallback: 'chunk-error', hasWebGL: true, isEnabled: true },
      '2D (no cargó el 3D)',
    ],
    [
      { variant: '3d', fallback: 'render-error', hasWebGL: true, isEnabled: true },
      '2D (error al pintar)',
    ],
    [
      { variant: '3d', fallback: 'context-lost', hasWebGL: true, isEnabled: true },
      '2D (contexto WebGL perdido)',
    ],
  ] as const)('%o → %s', (signals, label) => {
    expect(describeRenderer(signals)).toBe(label)
  })
})
