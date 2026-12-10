import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { pinataFallback } from './fallback'
import { preloadPinata3D } from './loadPinata3D'
import { Pinata } from './Pinata'

vi.mock('./webgl', () => ({ isWebGLAvailable: () => true }))

// Simula que el chunk 3D no llega (red caída, despliegue nuevo con otro hash…).
vi.mock('./three/Pinata3D', () => {
  throw new Error('Failed to fetch dynamically imported module')
})

describe('Pinata when the 3D chunk fails to load', () => {
  it('keeps the 2D piñata on screen and remembers why', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Pinata damage={0.2} hitSignal={20} broken={false} />)
    await act(async () => {})

    const piñata = screen.getByRole('img', { name: 'Piñata' })
    expect(piñata).toHaveAttribute('data-renderer', '2d')
    expect(piñata).toHaveAttribute('data-stage', 'light')
    expect(pinataFallback.get()).toBe('chunk-error')
  })

  it('reports it from the preload too', async () => {
    preloadPinata3D()
    await act(async () => {})

    expect(pinataFallback.get()).toBe('chunk-error')
  })
})
