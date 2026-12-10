import type { PerformanceMonitorProps } from '@react-three/drei'
import { act, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Pinata3D from './Pinata3D'
import type { PinataSceneProps } from './scene/PinataScene'

// jsdom no tiene WebGL: se sustituye el canvas de R3F y se prueba lo que decide este componente.
const r3f = vi.hoisted(() => ({
  canvas: document.createElement('canvas'),
  dpr: undefined as unknown,
  onFrame: undefined as undefined | (() => void),
  monitor: {} as {
    onDecline?: () => void
    onIncline?: () => void
    flipflops?: number
    hasFallback?: boolean
  },
  scene: vi.fn<(props: PinataSceneProps) => void>(),
  stage: vi.fn<(props: { hasShadows: boolean }) => void>(),
}))

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children, dpr }: { children: ReactNode; dpr: unknown }) => {
    r3f.dpr = dpr
    return <div data-testid='canvas'>{children}</div>
  },
  useThree: (select: (state: { gl: { domElement: HTMLCanvasElement } }) => unknown) =>
    select({ gl: { domElement: r3f.canvas } }),
  useFrame: (callback: () => void) => {
    r3f.onFrame = callback
  },
}))

vi.mock('@react-three/drei', () => ({
  PerformanceMonitor: ({
    children,
    onDecline,
    onIncline,
    onFallback,
    flipflops,
  }: PerformanceMonitorProps) => {
    r3f.monitor = {
      onDecline: () => onDecline?.({} as never),
      onIncline: () => onIncline?.({} as never),
      flipflops,
      hasFallback: onFallback !== undefined,
    }
    return <>{children}</>
  },
}))

vi.mock('./scene/PinataScene', () => ({
  PinataScene: (props: PinataSceneProps) => {
    r3f.scene(props)
    return null
  },
}))

vi.mock('./scene/Stage', () => ({
  Stage: (props: { hasShadows: boolean }) => {
    r3f.stage(props)
    return null
  },
}))

const onFallback = vi.fn()

beforeEach(() => {
  onFallback.mockReset()
  r3f.scene.mockReset()
})

const show = (props: { damage?: number; hitSignal?: number; broken?: boolean } = {}) =>
  render(<Pinata3D damage={0} hitSignal={0} broken={false} onFallback={onFallback} {...props} />)

const piñata = () => screen.getByRole('img', { name: /piñata/i })
const quality = () => piñata().getAttribute('data-quality')

describe('Pinata3D', () => {
  it('describes the piñata for assistive tech and passes the game to the scene', () => {
    show({ damage: 0.5, hitSignal: 50 })

    expect(piñata()).toHaveAttribute('data-renderer', '3d')
    expect(piñata()).toHaveAttribute('data-stage', 'medium')
    expect(r3f.scene).toHaveBeenLastCalledWith(
      expect.objectContaining({ damage: 0.5, hitSignal: 50, broken: false }),
    )
  })

  it('lets the piñata swing beyond its box without catching touches', () => {
    show()

    expect(screen.getByTestId('canvas').parentElement).toHaveClass(
      'pointer-events-none',
      '-inset-[15%]',
    )
  })

  it('names the broken piñata', () => {
    show({ broken: true })

    expect(screen.getByRole('img', { name: 'Piñata rota' })).toHaveAttribute('data-stage', 'broken')
  })

  it('shows the 2D image underneath until the first frames are drawn', () => {
    const { container } = show()
    expect(container.querySelector('img')).not.toBeNull()

    act(() => {
      r3f.onFrame?.()
      r3f.onFrame?.()
    })

    expect(container.querySelector('img')).toBeNull()
  })

  it('starts at the best quality on desktop, with contact shadows and at most 1.75× pixels', () => {
    show()

    expect(quality()).toBe('high')
    expect(r3f.dpr).toEqual([1, 1.75])
    expect(r3f.stage).toHaveBeenLastCalledWith({ hasShadows: true })
  })

  it('degrades step by step and gives up on the 2D piñata when even the lowest is slow', () => {
    show()

    act(() => r3f.monitor.onDecline?.())
    expect(quality()).toBe('medium')
    expect(r3f.stage).toHaveBeenLastCalledWith({ hasShadows: false })

    act(() => r3f.monitor.onDecline?.())
    expect(quality()).toBe('low')
    expect(r3f.dpr).toEqual([1, 1])
    expect(onFallback).not.toHaveBeenCalled()

    act(() => r3f.monitor.onDecline?.())
    expect(onFallback).toHaveBeenCalledWith('low-performance')
  })

  it('keeps measuring the frame rate for the whole round (drei stops after `flipflops` changes)', () => {
    show()

    expect(r3f.monitor.flipflops ?? Number.POSITIVE_INFINITY).toBe(Number.POSITIVE_INFINITY)
    expect(r3f.monitor.hasFallback).toBe(false)
  })

  it('stops climbing back once the frame rate flip-flops', () => {
    show()
    ;['decline', 'incline', 'decline', 'incline', 'decline', 'incline'].forEach((event) =>
      act(() => (event === 'decline' ? r3f.monitor.onDecline : r3f.monitor.onIncline)?.()),
    )

    expect(quality()).toBe('medium')
  })

  it('climbs back when there is room', () => {
    show()
    act(() => r3f.monitor.onDecline?.())
    act(() => r3f.monitor.onIncline?.())

    expect(quality()).toBe('high')
  })

  it('hands over to the 2D piñata when the browser drops the WebGL context', () => {
    const { unmount } = show()

    act(() => {
      r3f.canvas.dispatchEvent(new Event('webglcontextlost'))
    })
    expect(onFallback).toHaveBeenCalledWith('context-lost')

    unmount()
    r3f.canvas.dispatchEvent(new Event('webglcontextlost'))
    expect(onFallback).toHaveBeenCalledTimes(1)
  })
})
