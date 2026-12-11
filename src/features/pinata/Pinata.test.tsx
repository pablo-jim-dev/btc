import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pinataFallback } from './fallback'
import { preloadPinata3D } from './loadPinata3D'
import { Pinata } from './Pinata'
import type { Pinata3DProps } from './types'

const three = vi.hoisted(() => ({
  isWebGLAvailable: vi.fn(() => false),
  render: vi.fn<(props: Pinata3DProps) => void>(),
  loads: vi.fn(),
}))

const config = vi.hoisted(() => ({ isPinata3DEnabled: true }))

vi.mock('./webgl', () => ({ isWebGLAvailable: three.isWebGLAvailable }))
vi.mock('@/config/env', () => ({ env: config }))

vi.mock('./three/Pinata3D', () => {
  three.loads()
  return {
    default: (props: Pinata3DProps) => {
      three.render(props)
      return <div role='img' aria-label='Piñata' data-renderer='3d' />
    },
  }
})

const animate = vi.fn()

const stubAnimate = () => {
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate })
}

beforeEach(() => {
  config.isPinata3DEnabled = true
  three.isWebGLAvailable.mockReturnValue(false)
  three.render.mockImplementation(() => undefined)
})

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'animate')
  animate.mockClear()
  three.render.mockReset()
})

const piñata = () => screen.getByRole('img', { name: /piñata/i })
const stage = () => piñata().getAttribute('data-stage')
const renderer = () => piñata().getAttribute('data-renderer')

describe('Pinata 2D', () => {
  it.each([
    [0, 'intact'],
    [0.2, 'light'],
    [0.5, 'medium'],
    [1, 'heavy'],
  ])('shows damage %d as %s', (damage, expected) => {
    render(<Pinata damage={damage} hitSignal={0} broken={false} />)

    expect(stage()).toBe(expected)
  })

  it('breaks only when told to, whatever the damage', () => {
    render(<Pinata damage={0} hitSignal={0} broken />)

    expect(stage()).toBe('broken')
    expect(screen.getByRole('img', { name: 'Piñata rota' })).toBeInTheDocument()
  })

  it('preloads every stage and shows one', () => {
    const { container } = render(<Pinata damage={0} hitSignal={0} broken={false} />)
    const images = [...container.querySelectorAll('img')]

    expect(images).toHaveLength(5)
    expect(images.filter((img) => !img.classList.contains('opacity-0'))).toHaveLength(1)
  })

  it('shakes on every new hit, not on the first render', () => {
    stubAnimate()
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)
    expect(animate).not.toHaveBeenCalled()

    rerender(<Pinata damage={0.1} hitSignal={1} broken={false} />)
    rerender(<Pinata damage={0.1} hitSignal={1} broken={false} />)
    rerender(<Pinata damage={0.1} hitSignal={2} broken={false} />)

    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('jolts the piñata to alternating sides, with a flash, so every hit reads', () => {
    stubAnimate()
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)

    rerender(<Pinata damage={0} hitSignal={1} broken={false} />)
    rerender(<Pinata damage={0} hitSignal={2} broken={false} />)
    const [first, second] = animate.mock.calls.map(([frames]) => (frames as Keyframe[])[1])

    expect(first?.transform).toMatch(/translateX/)
    expect(first?.transform).not.toBe(second?.transform)
    expect(first?.filter).toMatch(/brightness/)
  })

  it('jolts the 2D piñata hard: a wide shove and at least a 20° turn on every hit', () => {
    stubAnimate()
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)

    rerender(<Pinata damage={0} hitSignal={1} broken={false} />)
    const peak = (animate.mock.calls[0]?.[0] as Keyframe[])[1]?.transform as string
    const shove = Math.abs(Number(/translateX\((-?[\d.]+)%\)/.exec(peak)?.[1]))
    const turn = Math.abs(Number(/rotate\((-?[\d.]+)deg\)/.exec(peak)?.[1]))

    expect(shove).toBeGreaterThanOrEqual(14)
    expect(turn).toBeGreaterThanOrEqual(20)
  })

  it('works in browsers without the Web Animations API', () => {
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)

    expect(() => rerender(<Pinata damage={0} hitSignal={1} broken={false} />)).not.toThrow()
  })
})

describe('Pinata 3D or 2D', () => {
  it('draws the 2D piñata where there is no WebGL (jsdom, old phones)', () => {
    render(<Pinata damage={0} hitSignal={0} broken={false} />)

    expect(renderer()).toBe('2d')
  })

  it('draws the 3D piñata with WebGL, showing the 2D one while it loads', async () => {
    three.isWebGLAvailable.mockReturnValue(true)
    render(<Pinata damage={0.5} hitSignal={3} broken={false} />)
    expect(renderer()).toBe('2d')

    await waitFor(() => expect(renderer()).toBe('3d'))
    expect(three.render).toHaveBeenLastCalledWith(
      expect.objectContaining({ damage: 0.5, hitSignal: 3, broken: false }),
    )
  })

  it('keeps the 2D piñata when asked for it', () => {
    three.isWebGLAvailable.mockReturnValue(true)
    render(<Pinata variant='2d' damage={0} hitSignal={0} broken={false} />)

    expect(renderer()).toBe('2d')
  })

  it('falls back to 2D for the rest of the session when the 3D gives up', async () => {
    three.isWebGLAvailable.mockReturnValue(true)
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)
    await waitFor(() => expect(renderer()).toBe('3d'))
    const { onFallback } = three.render.mock.lastCall?.[0] ?? { onFallback: () => undefined }

    act(() => onFallback('context-lost'))
    expect(renderer()).toBe('2d')

    rerender(<Pinata damage={0.5} hitSignal={40} broken={false} />)
    expect(stage()).toBe('medium')
    expect(pinataFallback.get()).toBe('context-lost')
  })

  it('falls back to 2D when the 3D scene throws, without losing the game', async () => {
    three.isWebGLAvailable.mockReturnValue(true)
    three.render.mockImplementation(() => {
      throw new Error('shader failed')
    })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)
    await act(async () => {})
    rerender(<Pinata damage={0} hitSignal={1} broken />)

    expect(renderer()).toBe('2d')
    expect(stage()).toBe('broken')
    expect(pinataFallback.get()).toBe('render-error')
  })

  it('draws the 2D piñata everywhere when VITE_PINATA_3D=off (event rollback)', () => {
    three.isWebGLAvailable.mockReturnValue(true)
    config.isPinata3DEnabled = false

    render(<Pinata damage={0} hitSignal={0} broken={false} />)

    expect(renderer()).toBe('2d')
    expect(three.render).not.toHaveBeenCalled()
  })

  it('stays in 2D once a fallback happened, without trying 3D again', () => {
    three.isWebGLAvailable.mockReturnValue(true)
    pinataFallback.report('low-performance')

    render(<Pinata damage={0} hitSignal={0} broken={false} />)

    expect(renderer()).toBe('2d')
    expect(three.render).not.toHaveBeenCalled()
  })
})

describe('preloadPinata3D', () => {
  it('downloads nothing when the 3D is turned off', () => {
    three.isWebGLAvailable.mockReturnValue(true)
    three.isWebGLAvailable.mockClear()
    config.isPinata3DEnabled = false

    preloadPinata3D()

    expect(three.isWebGLAvailable).not.toHaveBeenCalled()
  })

  it('downloads the 3D chunk only where it can run', async () => {
    preloadPinata3D()
    three.isWebGLAvailable.mockReturnValue(true)
    preloadPinata3D()
    await act(async () => {})

    expect(three.isWebGLAvailable).toHaveBeenCalled()
    expect(pinataFallback.get()).toBeNull()
  })
})
