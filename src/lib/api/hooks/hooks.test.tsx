import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { AxiosError } from 'axios'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as fx from '@/test/fixtures'
import { mockAdapter, type MockReply } from '@/test/mockAdapter'
import { adminSession } from '../adminSession'
import { adminHttp, publicHttp } from '../http'
import { createQueryClient } from '../queryClient'
import * as admin from './admin'
import * as pub from './public'
import { queryKeys } from './queryKeys'

let respond: (url: string) => MockReply
const mock = mockAdapter((config) => respond(config.url ?? ''))
const originals = [publicHttp.defaults.adapter, adminHttp.defaults.adapter]
let client: QueryClient

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

type MutationHook = () => { mutateAsync: (input: unknown) => Promise<unknown> }
type QueryHook = () => { isSuccess: boolean }

const apiError = (status: number, code: string): MockReply => ({
  status,
  data: { error: { code, message: code } },
})

beforeEach(() => {
  publicHttp.defaults.adapter = mock.adapter
  adminHttp.defaults.adapter = mock.adapter
  mock.requests.length = 0
  client = createQueryClient({ retryDelay: 0 })
})

afterEach(() => {
  client.clear()
  onlineManager.setOnline(true)
  ;[publicHttp.defaults.adapter, adminHttp.defaults.adapter] = originals
})

describe('public hooks', () => {
  it('does not retry when the draw cannot be made (NO_ELIGIBLE)', async () => {
    respond = () => apiError(422, 'NO_ELIGIBLE')

    const { result } = renderHook(() => pub.useGetOrRunDraw(), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({ code: 'NO_ELIGIBLE' })
    expect(mock.requests).toHaveLength(1)
  })

  it('retries the draw request after a server failure (the server never repeats a draw)', async () => {
    respond = () =>
      mock.requests.length < 3
        ? apiError(500, 'INTERNAL_ERROR')
        : { status: 200, data: fx.latestDraw }

    const { result } = renderHook(() => pub.useGetOrRunDraw(), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(mock.requests).toHaveLength(3)
    expect(mock.requests.every((config) => config.url === '/draw/run')).toBe(true)
  })

  it('retries a server failure twice', async () => {
    respond = () => apiError(500, 'INTERNAL_ERROR')

    const { result } = renderHook(() => pub.usePublicStats(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(mock.requests).toHaveLength(3)
  })

  it('retries finish after ATTEMPT_CHANGED', async () => {
    respond = () =>
      mock.requests.length === 1
        ? apiError(409, 'ATTEMPT_CHANGED')
        : { status: 200, data: fx.finishResponse }
    const { result } = renderHook(() => pub.useFinishAttempt(), { wrapper })

    await act(() => result.current.mutateAsync({ attemptToken: 't', score: 5 }))

    expect(mock.requests).toHaveLength(2)
  })

  it('does not retry finish after INVALID_SCORE', async () => {
    respond = () => apiError(422, 'INVALID_SCORE')
    const { result } = renderHook(() => pub.useFinishAttempt(), { wrapper })

    await act(() =>
      expect(result.current.mutateAsync({ attemptToken: 't', score: 0 })).rejects.toThrow(),
    )

    expect(mock.requests).toHaveLength(1)
  })

  it('fails instead of pausing when the phone is offline', async () => {
    onlineManager.setOnline(false)
    respond = () => {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK)
    }
    const { result } = renderHook(() => pub.useFinishAttempt(), { wrapper })

    act(() => result.current.mutate({ attemptToken: 't', score: 5 }))

    await waitFor(() => expect(result.current.error).toMatchObject({ code: 'NETWORK_ERROR' }))
  })

  it('starts an attempt once, without retries', async () => {
    respond = () => apiError(500, 'INTERNAL_ERROR')
    const { result } = renderHook(() => pub.useStartAttempt(), { wrapper })

    await act(() =>
      expect(
        result.current.mutateAsync({ name: 'A', lastname: 'B', email: 'a@b.co' }),
      ).rejects.toThrow(),
    )

    expect(mock.requests).toHaveLength(1)
  })
})

describe('admin hooks', () => {
  it('stays idle without a session and fetches once logged in', async () => {
    respond = (url) =>
      url === '/admin/login'
        ? { status: 200, data: fx.loginResponse }
        : { status: 200, data: fx.adminStats }
    const { result } = renderHook(
      () => ({ login: admin.useAdminLogin(), stats: admin.useAdminStats() }),
      { wrapper },
    )
    expect(result.current.stats.fetchStatus).toBe('idle')

    await act(() => result.current.login.mutateAsync('password'))

    await waitFor(() => expect(result.current.stats.data).toEqual(fx.adminStats))
    expect(adminSession.getToken()).toBe(fx.loginResponse.token)
  })

  it('removes cached admin data on logout', () => {
    adminSession.setToken('jwt')
    client.setQueryData(queryKeys.admin.stats, fx.adminStats)
    const { result } = renderHook(() => admin.useAdminLogout(), { wrapper })

    act(() => result.current())

    expect(adminSession.getToken()).toBeNull()
    expect(client.getQueryData(queryKeys.admin.stats)).toBeUndefined()
  })

  it.each([
    [
      'add',
      () => admin.useAddAllowed(),
      { email: 'a@b.co' },
      { status: 201, data: fx.allowedEmail },
    ],
    ['remove', () => admin.useRemoveAllowed(), 'a@b.co', { status: 204, data: '' }],
    ['draw', () => admin.useRunDraw(), { confirm: false }, { status: 201, data: fx.adminDraw }],
    [
      'restart',
      () => admin.useRestartEvent(),
      'REINICIAR btc-2026',
      { status: 201, data: fx.restartResponse },
    ],
    [
      'archive',
      () => admin.useSetRunStatus(),
      { id: 'run-1', status: 'archived' },
      { status: 200, data: fx.runResponse },
    ],
    [
      'delete run',
      () => admin.useDeleteRun(),
      { id: 'run-1', confirm: 'ELIMINAR 1' },
      { status: 200, data: fx.deletedRun },
    ],
  ])('invalidates admin queries after %s', async (_label, useHook, variables, response) => {
    respond = () => response
    adminSession.setToken('jwt')
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(useHook as MutationHook, { wrapper })

    await act(() => result.current.mutateAsync(variables))

    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.admin.all })
  })

  it('clears the draw from a mounted panel after a restart', async () => {
    let isRestarted = false
    respond = (url) => {
      if (url === '/admin/event/restart') {
        isRestarted = true
        return { status: 201, data: fx.restartResponse }
      }
      return isRestarted ? apiError(404, 'NO_DRAW') : { status: 200, data: fx.adminDraw }
    }
    adminSession.setToken('jwt')
    const panel = renderHook(() => admin.useAdminDraw(), { wrapper })
    const restart = renderHook(() => admin.useRestartEvent(), { wrapper })
    await waitFor(() => expect(panel.result.current.isSuccess).toBe(true))

    await act(() => restart.result.current.mutateAsync('REINICIAR btc-2026'))

    await waitFor(() => expect(panel.result.current.data).toBeUndefined())
  })

  it('does not show the archived participants when their table is opened again after a restart', async () => {
    respond = (url) =>
      url === '/admin/event/restart'
        ? { status: 201, data: fx.restartResponse }
        : { status: 200, data: fx.participantsPage }
    adminSession.setToken('jwt')
    const params = { page: 1, pageSize: 25, inAllowlist: false }
    const firstVisit = renderHook(() => admin.useAdminParticipants(params), { wrapper })
    await waitFor(() => expect(firstVisit.result.current.isSuccess).toBe(true))
    firstVisit.unmount() // el admin se va a la pestaña Evento
    const restart = renderHook(() => admin.useRestartEvent(), { wrapper })

    await act(() => restart.result.current.mutateAsync('REINICIAR btc-2026'))
    const secondVisit = renderHook(() => admin.useAdminParticipants(params), { wrapper })

    // Primer pintado de la vuelta: carga, no la caché de antes del reinicio.
    expect(secondVisit.result.current.data).toBeUndefined()
  })

  it('refreshes the run list after a restart', async () => {
    respond = (url) =>
      url === '/admin/event/restart'
        ? { status: 201, data: fx.restartResponse }
        : { status: 200, data: fx.runsPage }
    adminSession.setToken('jwt')
    const list = renderHook(() => admin.useRuns({ status: 'executed' }), { wrapper })
    const restart = renderHook(() => admin.useRestartEvent(), { wrapper })
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true))
    const before = list.result.current.dataUpdatedAt

    await act(() => restart.result.current.mutateAsync('REINICIAR btc-2026'))

    await waitFor(() => expect(list.result.current.dataUpdatedAt).toBeGreaterThan(before))
  })

  it('keeps the cache after a dry run import', async () => {
    respond = () => ({ status: 200, data: { ...fx.importReport, dryRun: true } })
    adminSession.setToken('jwt')
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => admin.useImportAllowlist(), { wrapper })

    await act(() =>
      result.current.mutateAsync({ file: new File(['x'], 'a.csv'), mode: 'merge', dryRun: true }),
    )

    expect(invalidate).not.toHaveBeenCalled()
  })

  it.each([
    ['allowlist', () => admin.useAllowlist({ page: 1 }), fx.allowlistPage],
    ['participants', () => admin.useAdminParticipants({}), fx.participantsPage],
    ['draw', () => admin.useAdminDraw(), fx.adminDraw],
  ])('fetches %s with a session', async (_label, useHook, data) => {
    respond = () => ({ status: 200, data })
    adminSession.setToken('jwt')

    const { result } = renderHook(useHook as QueryHook, { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it.each([
    ['template', () => admin.useDownloadTemplate()],
    ['export', () => admin.useExportDraw()],
    ['backup', () => admin.useExportParticipants()],
  ])('saves the downloaded %s', async (_label, useHook) => {
    respond = () => ({ status: 200, data: new Blob(['x']) })
    adminSession.setToken('jwt')
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const { result } = renderHook(useHook, { wrapper })

    await act(() => result.current.mutateAsync())

    expect(click).toHaveBeenCalledOnce()
    click.mockRestore()
  })
})
