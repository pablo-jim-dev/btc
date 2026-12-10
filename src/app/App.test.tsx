import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { attemptStore } from '@/features/game/attemptStore'
import { startResponse } from '@/test/fixtures'
import { App } from './App'
import { Providers } from './providers'
import { RouteError } from './RouteError'
import { routes } from './routes'

const renderAt = (path: string) => {
  const router = createMemoryRouter([...routes], { initialEntries: [path] })
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  )
  return router
}

const title = (name: RegExp) => screen.findByRole('heading', { level: 1, name })

const stubPointer = (isTouch: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: isTouch }))

beforeEach(() => {
  stubPointer(true)
})

describe('routes', () => {
  it.each([
    ['/', /bienvenido/i],
    ['/done', /ahora toca esperar/i],
    ['/display', /piñata digital/i],
    ['/admin', /panel/i],
    ['/dev/pinata', /laboratorio/i],
  ])('lazy loads %s', async (path, name) => {
    renderAt(path)

    expect(await title(name)).toBeInTheDocument()
  })

  it('lazy loads /play for an attempt in progress', async () => {
    const { attemptToken, rules } = startResponse
    attemptStore.saveAttempt({ attemptToken, rules, score: null, startedAt: Date.now() })

    renderAt('/play')

    expect(await title(/instrucciones/i)).toBeInTheDocument()
  })

  it.each(['/', '/play', '/done'])('sends a desktop from %s to the big screen', async (path) => {
    stubPointer(false)
    const router = renderAt(path)

    expect(await title(/piñata digital/i)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/display')
  })

  it('can force the mobile flow on a desktop with ?view=mobile', async () => {
    stubPointer(false)

    renderAt('/?view=mobile')

    expect(await title(/bienvenido/i)).toBeInTheDocument()
  })

  it('redirects unknown paths to the registration', async () => {
    const router = renderAt('/delete')

    expect(await title(/bienvenido/i)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('offers to reload when a screen chunk cannot be loaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    const router = createMemoryRouter(
      [
        {
          path: '/',
          errorElement: <RouteError />,
          loader: () => Promise.reject(new Error('Failed to fetch dynamically imported module')),
          element: <p>nunca</p>,
        },
      ],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)

    await userEvent.click(await screen.findByRole('button', { name: /recargar/i }))

    expect(reload).toHaveBeenCalledOnce()
    vi.restoreAllMocks()
  })
})

describe('App', () => {
  it('mounts the router with the toaster', async () => {
    render(<App />)
    expect(await title(/bienvenido/i)).toBeInTheDocument()

    toast('El sorteo aún no se realiza')

    expect(await screen.findByText('El sorteo aún no se realiza')).toBeInTheDocument()
  })
})
