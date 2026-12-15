/** Backend falso y montaje del panel admin para los tests de sus flujos. */
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { Toaster } from 'sonner'
import { AdminScreen } from '@/features/admin/AdminScreen'
import { dropAdminCacheOnSignOut } from '@/lib/api/adminCache'
import { adminSession } from '@/lib/api/adminSession'
import { adminHttp, publicHttp } from '@/lib/api/http'
import { createQueryClient } from '@/lib/api/queryClient'
import * as fx from './fixtures'
import { mockAdapter, type MockReply } from './mockAdapter'

type Route = (config: InternalAxiosRequestConfig) => MockReply | Promise<MockReply>

export const ok = (data: unknown, status = 200): MockReply => ({ status, data })

export const apiError = (status: number, code: string, details?: unknown): MockReply => ({
  status,
  data: { error: { code, message: `servidor: ${code}`, details } },
})

const defaults: Record<string, Route> = {
  'get /admin/stats': () => ok(fx.adminStats),
  'get /admin/allowlist': () => ok(fx.allowlistPage),
  'get /admin/prizes': () => ok(fx.prizesPage),
  'get /admin/rehearsal': () => ok(fx.rehearsalStatus),
  'get /admin/participants': () => ok(fx.participantsPage),
  'get /admin/draw': () => apiError(404, 'NO_DRAW'),
}

/** `routes` se indexa por "método url"; lo no definido usa la respuesta feliz o falla. */
export const fakeAdminApi = (overrides: Record<string, Route> = {}) => {
  const routes = { ...defaults, ...overrides }
  const mock = mockAdapter((config) => {
    const key = `${config.method} ${config.url}`
    const route = routes[key]
    if (!route) throw new Error(`Petición no esperada: ${key}`)
    return route(config)
  })
  adminHttp.defaults.adapter = mock.adapter
  publicHttp.defaults.adapter = mock.adapter
  const calls = (key: string) =>
    mock.requests.filter((config) => `${config.method} ${config.url}` === key)
  return { ...mock, calls }
}

export const renderAdmin = ({ isSignedIn = true } = {}) => {
  if (isSignedIn) adminSession.setToken('jwt')
  else adminSession.clear()
  const client = createQueryClient({ retryDelay: 0 })
  dropAdminCacheOnSignOut(client)
  render(
    <QueryClientProvider client={client}>
      <AdminScreen />
      <Toaster />
    </QueryClientProvider>,
  )
  return { client, user: userEvent.setup() }
}

export const dialog = (name: RegExp) => within(screen.getByRole('dialog', { name }))

export const openTab = async (user: ReturnType<typeof userEvent.setup>, name: RegExp) =>
  user.click(await screen.findByRole('tab', { name }))
