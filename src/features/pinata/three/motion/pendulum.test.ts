import { describe, expect, it } from 'vitest'
import {
  hitPendulum,
  hitSide,
  idleSway,
  MAX_ROLL,
  MAX_SWING,
  type Pendulum,
  PENDULUM_AT_REST,
  stepPendulum,
} from './pendulum'

const run = (state: Pendulum, seconds: number, dt = 1 / 60): Pendulum =>
  Array.from({ length: Math.round(seconds / dt) }).reduce<Pendulum>(
    (current) => stepPendulum(current, dt),
    state,
  )

describe('pendulum', () => {
  it('stays still when nothing hits it', () => {
    expect(run(PENDULUM_AT_REST, 2)).toEqual(PENDULUM_AT_REST)
  })

  it('swings, squashes and gusts the fringes on a hit', () => {
    const hit = hitPendulum(PENDULUM_AT_REST, 1)
    const later = run(hit, 0.1)

    expect(Math.abs(later.swing)).toBeGreaterThan(0.005)
    expect(Math.abs(later.squash)).toBeGreaterThan(0.01)
    expect(hit.gust).toBeGreaterThan(0)
  })

  // iPhone real: el golpe no se notaba. Ahora es una sacudida seca sobre su propio centro.
  it('jolts the star around its own center right after a hit', () => {
    const jolted = run(hitPendulum(PENDULUM_AT_REST, 1), 0.06)

    expect(Math.abs(jolted.roll)).toBeGreaterThan(0.08)
    expect(Math.sign(jolted.roll)).toBe(hitSide(1))
  })

  it('squashes and twists hard enough to read as a hit', () => {
    const hit = hitPendulum(PENDULUM_AT_REST, 1)

    expect(run(hit, 0.03).squash).toBeGreaterThan(0.08)
    expect(Math.abs(run(hit, 0.15).twist)).toBeGreaterThan(0.05)
  })

  it('flashes on a hit and fades within a fraction of a second', () => {
    const hit = hitPendulum(PENDULUM_AT_REST, 1)

    expect(hit.flash).toBe(1)
    expect(run(hit, 0.3).flash).toBeLessThan(0.05)
  })

  it('recovers from the jolt within a second and a half', () => {
    const settled = run(hitPendulum(PENDULUM_AT_REST, 1), 1.5)

    expect(Math.abs(settled.roll)).toBeLessThan(0.01)
  })

  it('caps the jolt however fast the hits come', () => {
    const peak = Array.from({ length: 60 }).reduce<{ state: Pendulum; max: number }>(
      ({ state, max }, _, hit) => {
        const next = run(hitPendulum(state, hit), 1 / 6)
        return { state: next, max: Math.max(max, Math.abs(next.roll)) }
      },
      { state: PENDULUM_AT_REST, max: 0 },
    ).max

    expect(peak).toBeLessThanOrEqual(MAX_ROLL * 1.01)
  })

  it('pushes the same way for the same hit number', () => {
    expect(hitPendulum(PENDULUM_AT_REST, 7)).toEqual(hitPendulum(PENDULUM_AT_REST, 7))
    const directions = new Set(
      Array.from({ length: 12 }, (_, hit) =>
        Math.sign(hitPendulum(PENDULUM_AT_REST, hit).swingVelocity),
      ),
    )
    expect(directions).toEqual(new Set([-1, 1]))
  })

  it('damps back to rest', () => {
    const settled = run(hitPendulum(PENDULUM_AT_REST, 1), 40)

    expect(Math.abs(settled.swing)).toBeLessThan(0.005)
    expect(Math.abs(settled.squash)).toBeLessThan(0.001)
    expect(settled.gust).toBeLessThan(0.001)
  })

  it('recovers the squash within a second', () => {
    const settled = run(hitPendulum(PENDULUM_AT_REST, 1), 1)

    expect(Math.abs(settled.squash)).toBeLessThan(0.01)
  })

  it('caps the swing however fast the hits come', () => {
    const hammered = Array.from({ length: 60 }).reduce<Pendulum>(
      (state, _, hit) => run(hitPendulum(state, hit * 2), 1 / 6),
      PENDULUM_AT_REST,
    )

    const peak = Array.from({ length: 120 }).reduce<{ state: Pendulum; max: number }>(
      ({ state, max }) => {
        const next = stepPendulum(state, 1 / 60)
        return { state: next, max: Math.max(max, Math.abs(next.swing)) }
      },
      { state: hammered, max: 0 },
    ).max

    expect(peak).toBeLessThanOrEqual(MAX_SWING * 1.01)
  })

  it('survives a long frame without blowing up', () => {
    const jumped = stepPendulum(hitPendulum(PENDULUM_AT_REST, 1), 2)

    expect(Number.isFinite(jumped.swing)).toBe(true)
    expect(Math.abs(jumped.squash)).toBeLessThan(1)
  })
})

/** Mayor desviación (en valor absoluto) de un eje durante `seconds`, avanzando a 60 fps. */
const peakOf = (start: Pendulum, seconds: number, pick: (state: Pendulum) => number): number =>
  Array.from({ length: Math.round(seconds * 60) }).reduce<{ state: Pendulum; max: number }>(
    ({ state, max }) => {
      const next = stepPendulum(state, 1 / 60)
      return { state: next, max: Math.max(max, Math.abs(pick(next))) }
    },
    { state: start, max: 0 },
  ).max

// Cliente: los golpes tienen que ser más agresivos, con más movimiento en cada uno.
describe('an aggressive hit', () => {
  const hits = Array.from({ length: 12 }, (_, hit) => hitPendulum(PENDULUM_AT_REST, hit))

  it('whips the star around its center by at least 14° on every hit', () => {
    hits.forEach((hit) => expect(peakOf(hit, 0.3, (state) => state.roll)).toBeGreaterThan(0.26))
  })

  it('squashes the star by at least a fifth of its height on every hit', () => {
    hits.forEach((hit) => expect(peakOf(hit, 0.2, (state) => state.squash)).toBeGreaterThan(0.2))
  })

  it('turns the star at least 28° around its cord on every hit', () => {
    hits.forEach((hit) => expect(peakOf(hit, 1, (state) => state.twist)).toBeGreaterThan(0.5))
  })

  it('hits even harder when several arrive together', () => {
    const single = peakOf(hitPendulum(PENDULUM_AT_REST, 3, 1), 0.3, (state) => state.squash)
    const batch = peakOf(hitPendulum(PENDULUM_AT_REST, 3, 1.6), 0.3, (state) => state.squash)

    expect(batch).toBeGreaterThan(single)
  })
})

describe('idleSway', () => {
  it('moves gently and keeps moving', () => {
    const samples = Array.from({ length: 50 }, (_, step) => idleSway(step * 0.2))

    expect(samples.every((sway) => Math.abs(sway.swing) < 0.08)).toBe(true)
    expect(new Set(samples.map((sway) => sway.swing.toFixed(3))).size).toBeGreaterThan(10)
  })
})
