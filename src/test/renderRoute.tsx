import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/lib/api/queryClient'

/** Monta una pantalla en `path`; el resto de rutas muestran su propio nombre. */
export const renderRoute = (path: string, element: ReactElement, state?: unknown) => {
  const others = ['/', '/play', '/done']
    .filter((route) => route !== path)
    .map((route) => ({ path: route, element: <p>ruta {route}</p> }))
  const router = createMemoryRouter([{ path, element }, ...others], {
    initialEntries: [{ pathname: path, state }],
  })
  render(
    <QueryClientProvider client={createQueryClient({ retryDelay: 0 })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}
