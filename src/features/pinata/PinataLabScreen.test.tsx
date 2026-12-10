import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pinataFallback } from './fallback'
import { PinataLabScreen } from './PinataLabScreen'
import type { Pinata3DProps } from './types'

const three = vi.hoisted(() => ({ isWebGLAvailable: vi.fn(() => true), mounts: vi.fn() }))

vi.mock('./webgl', () => ({ isWebGLAvailable: three.isWebGLAvailable }))

vi.mock('./three/Pinata3D', async () => {
  const { useEffect } = await import('react')
  const FakePinata3D = ({ broken, damage, hitSignal, className }: Pinata3DProps) => {
    useEffect(() => three.mounts(), [])
    return (
      <div
        role='img'
        aria-label={broken ? 'Piñata rota' : 'Piñata'}
        data-renderer='3d'
        data-damage={damage}
        data-hits={hitSignal}
        className={className}
      />
    )
  }
  return { default: FakePinata3D }
})

beforeEach(() => {
  three.isWebGLAvailable.mockReturnValue(true)
})

afterEach(() => {
  vi.useRealTimers()
  three.mounts.mockClear()
  pinataFallback.clear()
})

const piñata = () => screen.getByRole('img', { name: /piñata/i })
const press = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))

const showLab = async () => {
  render(<PinataLabScreen />)
  await waitFor(() => expect(piñata()).toHaveAttribute('data-renderer', '3d'))
}

describe('PinataLabScreen', () => {
  it('is the dev-only piñata lab', async () => {
    await showLab()

    expect(screen.getByRole('heading', { name: /laboratorio de piñata/i })).toBeInTheDocument()
    expect(screen.getByText(/se ve: 3d/i)).toBeInTheDocument()
  })

  it('hits the piñata and raises its damage', async () => {
    await showLab()

    press(/^golpe$/i)
    press(/^golpe$/i)
    expect(piñata()).toHaveAttribute('data-hits', '2')

    press(/daño \+/i)
    expect(piñata()).toHaveAttribute('data-damage', '0.15')
    expect(screen.getByText(/2 golpes · daño 15 %/i)).toBeInTheDocument()
  })

  it('breaks it and puts it back together on the same instance', async () => {
    await showLab()

    press(/romper/i)
    expect(screen.getByRole('img', { name: 'Piñata rota' })).toBeInTheDocument()

    press(/reset/i)
    expect(screen.getByRole('img', { name: 'Piñata' })).toBeInTheDocument()
    expect(three.mounts).toHaveBeenCalledTimes(1)
  })

  it('remounts the piñata to try the resume of a broken one', async () => {
    await showLab()
    press(/romper/i)

    press(/montar de nuevo/i)

    await waitFor(() => expect(three.mounts).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('img', { name: 'Piñata rota' })).toBeInTheDocument()
  })

  it('switches to the 2D piñata and back', async () => {
    await showLab()

    press(/^2d$/i)
    expect(piñata()).toHaveAttribute('data-renderer', '2d')
    expect(screen.getByText(/se ve: 2d \(elegida\)/i)).toBeInTheDocument()

    press(/^3d$/i)
    await waitFor(() => expect(piñata()).toHaveAttribute('data-renderer', '3d'))
  })

  it('tries every size the game uses', async () => {
    await showLab()

    press(/^272$/i)

    expect(piñata()).toHaveClass('w-68')
    expect(screen.getByRole('button', { name: /^272$/i })).toHaveAttribute('aria-pressed', 'true')
  })

  it('says why the 2D piñata is showing and lets the 3D try again', async () => {
    await showLab()

    act(() => pinataFallback.report('low-performance'))
    expect(screen.getByText(/se ve: 2d \(rendimiento bajo\)/i)).toBeInTheDocument()

    press(/reintentar 3d/i)
    await waitFor(() => expect(piñata()).toHaveAttribute('data-renderer', '3d'))
  })

  it('tells when the browser has no WebGL', () => {
    three.isWebGLAvailable.mockReturnValue(false)
    render(<PinataLabScreen />)

    expect(screen.getByText(/se ve: 2d \(sin webgl\)/i)).toBeInTheDocument()
  })

  it('hits on its own at the fastest pace of the game', async () => {
    await showLab()
    vi.useFakeTimers()

    press(/golpes automáticos/i)
    act(() => vi.advanceTimersByTime(1050))
    expect(piñata()).toHaveAttribute('data-hits', '6')

    press(/golpes automáticos/i)
    act(() => vi.advanceTimersByTime(1050))
    expect(piñata()).toHaveAttribute('data-hits', '6')
  })
})
