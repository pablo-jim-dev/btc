import { describe, expect, it } from 'vitest'
import {
  allResting,
  type Arena,
  type Body,
  type BodyMaterial,
  FIXED_STEP,
  settle,
  simulate,
  stepBody,
} from './physics'
import { IDENTITY_QUAT, quatFromAxisAngle, rotate } from './vec'

const ARENA: Arena = { floorY: -1, halfWidth: 1, zMin: -1, zMax: 1, gravity: 10 }

const PAPER: BodyMaterial = {
  restitution: 0.4,
  friction: 0.3,
  drag: 0.1,
  spinDrag: 0.5,
  settle: { kind: 'none' },
}

const body = (overrides: Partial<Body> = {}): Body => ({
  position: [0, 0, 0],
  velocity: [0, 0, 0],
  rotation: IDENTITY_QUAT,
  spin: [0, 0, 0],
  radius: 0.1,
  material: PAPER,
  isResting: false,
  ...overrides,
})

describe('stepBody', () => {
  it('falls under gravity without touching the input', () => {
    const start = body()
    const next = stepBody(start, 0.1, ARENA)

    expect(next.velocity[1]).toBeLessThan(0)
    expect(next.position[1]).toBeLessThan(0)
    expect(start.position).toEqual([0, 0, 0])
  })

  it('bounces off the floor losing energy', () => {
    const falling = body({ position: [0, -0.89, 0], velocity: [1, -4, 0] })
    const next = stepBody(falling, 0.02, ARENA)

    expect(next.position[1]).toBeCloseTo(ARENA.floorY + falling.radius)
    expect(next.velocity[1]).toBeGreaterThan(0)
    expect(next.velocity[1]).toBeLessThan(4.3 * PAPER.restitution)
    expect(next.velocity[0]).toBeLessThan(1)
  })

  it('stays inside the side walls', () => {
    const fast = body({ velocity: [40, 0, -40] })
    const bodies = simulate([fast], ARENA, 0.5)
    const [x, , z] = bodies[0]?.position ?? [NaN, NaN, NaN]

    expect(Math.abs(x)).toBeLessThanOrEqual(ARENA.halfWidth - fast.radius + 1e-9)
    expect(z).toBeGreaterThanOrEqual(ARENA.zMin + fast.radius - 1e-9)
  })

  it('slows light bodies with air drag', () => {
    const launch = { velocity: [3, 0, 0] as const }
    const heavy = simulate([body(launch)], { ...ARENA, gravity: 0 }, 1)[0]
    const light = simulate(
      [body({ ...launch, material: { ...PAPER, drag: 4 } })],
      { ...ARENA, gravity: 0 },
      1,
    )[0]

    expect(Math.abs(light?.velocity[0] ?? NaN)).toBeLessThan(
      Math.abs(heavy?.velocity[0] ?? NaN) / 10,
    )
  })

  it('leaves a resting body as it is', () => {
    const resting = body({ isResting: true, position: [0, -0.9, 0] })

    expect(stepBody(resting, 0.1, ARENA)).toBe(resting)
  })
})

describe('settle', () => {
  const thrown = (material: BodyMaterial, rotation = quatFromAxisAngle([1, 1, 0], 0.7)) =>
    body({
      position: [0.2, 0.5, 0],
      velocity: [2, 3, 1],
      spin: [4, -6, 3],
      rotation,
      material,
    })

  it('brings every body to rest on the floor', () => {
    const bodies = settle([thrown(PAPER), thrown({ ...PAPER, restitution: 0.1 })], ARENA)

    expect(allResting(bodies)).toBe(true)
    bodies.forEach((settled) => {
      expect(settled.position[1]).toBeCloseTo(ARENA.floorY + settled.radius, 2)
      expect(settled.velocity).toEqual([0, 0, 0])
    })
  })

  it('is deterministic', () => {
    const start = [thrown(PAPER), thrown({ ...PAPER, restitution: 0.6 })]

    expect(settle(start, ARENA)).toEqual(settle(start, ARENA))
  })

  it('lays an axis flat on the floor (a cone on its side)', () => {
    const local = [0, 1, 0] as const
    const [settled] = settle([thrown({ ...PAPER, settle: { kind: 'axis', local } })], ARENA)
    const axis = rotate(settled?.rotation ?? IDENTITY_QUAT, local)

    expect(Math.abs(axis[1])).toBeLessThan(0.1)
  })

  it('turns a face up or down (a flat shard)', () => {
    const local = [0, 0, 1] as const
    const [settled] = settle([thrown({ ...PAPER, settle: { kind: 'normal', local } })], ARENA)
    const normal = rotate(settled?.rotation ?? IDENTITY_QUAT, local)

    expect(Math.abs(normal[1])).toBeGreaterThan(0.99)
  })

  it('gives up after the time limit if something never lands', () => {
    const floating = body({ velocity: [0, 0, 0] })
    const bodies = settle([floating], { ...ARENA, gravity: 0 }, 1)

    expect(allResting(bodies)).toBe(false)
  })

  it('uses a fixed step so the frame rate does not change the result', () => {
    expect(FIXED_STEP).toBeLessThanOrEqual(1 / 60)
  })
})
