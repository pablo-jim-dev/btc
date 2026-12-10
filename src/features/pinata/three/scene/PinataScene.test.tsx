import ReactThreeTestRenderer from '@react-three/test-renderer'
import { type Group, type InstancedMesh, Matrix4, type Object3D, Vector3 } from 'three'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { damageFromHits } from '../../damage'
import { BURST_ARENA } from '../motion/burst'
import { QUALITY_TIERS } from '../motion/quality'
import { PinataScene, type PinataSceneProps } from './PinataScene'

type Renderer = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>

const FRAME = 1 / 60
const renderers: Renderer[] = []

// El test renderer usa `act` de React: así vacía los efectos al momento y sin avisos.
const actEnvironment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
const previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT
beforeAll(() => {
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true
})
afterAll(() => {
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment
})

// De uno en uno: dos `act()` solapados dejan la cola de React a medias para el test siguiente.
afterEach(async () => {
  for (const renderer of renderers.splice(0)) await renderer.unmount()
})

const props = (overrides: Partial<PinataSceneProps> = {}): PinataSceneProps => ({
  damage: 0,
  hitSignal: 0,
  broken: false,
  tier: QUALITY_TIERS[0],
  isReducedMotion: false,
  ...overrides,
})

const mount = async (overrides: Partial<PinataSceneProps> = {}) => {
  const renderer = await ReactThreeTestRenderer.create(<PinataScene {...props(overrides)} />)
  renderers.push(renderer)
  await renderer.advanceFrames(1, FRAME)
  return renderer
}

const byName = <T extends Object3D>(renderer: Renderer, name: string) =>
  renderer.scene.find((node) => node.instance.name === name).instance as T

const positionOf = (object: Object3D) => new Vector3().setFromMatrixPosition(object.matrix)

const hiddenStrips = (mesh: InstancedMesh) => {
  const matrix = new Matrix4()
  return Array.from({ length: mesh.count }).filter((_, index) => {
    mesh.getMatrixAt(index, matrix)
    return matrix.determinant() === 0
  }).length
}

const fringesOf = (renderer: Renderer, piece: string) =>
  byName<Group>(renderer, piece).children.find(
    (child) => 'isInstancedMesh' in child,
  ) as InstancedMesh

describe('PinataScene', () => {
  it('hangs five cones, three core shards and the medallion, all dressed in fringes', async () => {
    const renderer = await mount()
    const pieces = [
      'cone-0',
      'cone-1',
      'cone-2',
      'cone-3',
      'cone-4',
      'shard-0',
      'shard-1',
      'shard-2',
      'medallion',
    ]

    pieces.forEach((name) => expect(fringesOf(renderer, name).count).toBeGreaterThan(10))
    expect(byName(renderer, 'cord')).toBeDefined()
    expect(byName(renderer, 'candies').visible).toBe(false)
  })

  it('swings when hit', async () => {
    const still = await mount()
    const hit = await mount()
    await hit.update(<PinataScene {...props({ hitSignal: 1 })} />)
    await still.advanceFrames(20, FRAME)
    await hit.advanceFrames(20, FRAME)

    expect(positionOf(byName(hit, 'cone-0')).x).not.toBeCloseTo(
      positionOf(byName(still, 'cone-0')).x,
      3,
    )
  })

  it('keeps still with reduced motion', async () => {
    const renderer = await mount({ isReducedMotion: true })
    const before = positionOf(byName(renderer, 'cone-0'))
    await renderer.update(<PinataScene {...props({ isReducedMotion: true, hitSignal: 5 })} />)
    await renderer.advanceFrames(20, FRAME)

    expect(positionOf(byName(renderer, 'cone-0')).distanceTo(before)).toBeCloseTo(0, 5)
  })

  it('tears the lower right cone and drops its fringes as the damage grows', async () => {
    const renderer = await mount()
    expect(hiddenStrips(fringesOf(renderer, 'cone-3'))).toBe(0)

    await renderer.update(<PinataScene {...props({ damage: damageFromHits(45) })} />)

    expect(hiddenStrips(fringesOf(renderer, 'cone-3'))).toBeGreaterThan(0)
    expect(hiddenStrips(fringesOf(renderer, 'cone-0'))).toBe(0)
  })

  it('draws fewer fringes at a lower quality', async () => {
    const renderer = await mount()
    const full = fringesOf(renderer, 'cone-0').count

    await renderer.update(<PinataScene {...props({ tier: QUALITY_TIERS[2] })} />)

    expect(fringesOf(renderer, 'cone-0').count).toBeLessThan(full)
  })

  it('explodes when it breaks and the remains land on the floor', async () => {
    const renderer = await mount({ hitSignal: 30 })
    const hanging = positionOf(byName(renderer, 'cone-0'))
    await renderer.update(<PinataScene {...props({ hitSignal: 30, broken: true })} />)
    await renderer.advanceFrames(3, FRAME)

    expect(byName(renderer, 'candies').visible).toBe(true)
    expect(byName(renderer, 'glow').visible).toBe(true)

    await renderer.advanceFrames(600, FRAME)
    const landed = positionOf(byName(renderer, 'cone-0'))
    expect(landed.y).toBeLessThan(hanging.y - 1)
    expect(landed.y).toBeLessThan(BURST_ARENA.floorY + 0.3)
    expect(byName(renderer, 'glow').visible).toBe(false)
  })

  it('mounts an already broken piñata straight on the floor, without the explosion', async () => {
    const renderer = await mount({ hitSignal: 30, broken: true })

    expect(positionOf(byName(renderer, 'cone-0')).y).toBeLessThan(BURST_ARENA.floorY + 0.3)
    expect(byName(renderer, 'candies').visible).toBe(true)
    expect(byName(renderer, 'glow').visible).toBe(false)
  })

  it('can be put back together (dev lab reset)', async () => {
    const renderer = await mount({ broken: true })
    await renderer.update(<PinataScene {...props({ broken: false })} />)
    await renderer.advanceFrames(2, FRAME)

    expect(byName(renderer, 'candies').visible).toBe(false)
    expect(positionOf(byName(renderer, 'cone-0')).y).toBeGreaterThan(-0.5)
  })
})
