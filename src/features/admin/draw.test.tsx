import { act, screen, waitFor } from '@testing-library/react'
import { AxiosError } from 'axios'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryKeys } from '@/lib/api/hooks/queryKeys'
import { apiError, dialog, fakeAdminApi, ok, openTab, renderAdmin } from '@/test/admin'
import * as fx from '@/test/fixtures'

afterEach(() => {
  toast.dismiss()
  vi.restoreAllMocks()
})

const body = (config?: { data?: unknown }) => JSON.parse(config?.data as string) as unknown

const goTo = async (routes: Parameters<typeof fakeAdminApi>[0], tab: RegExp) => {
  const api = fakeAdminApi(routes)
  const { user } = renderAdmin()
  await openTab(user, tab)
  return { api, user }
}

const confirmTwice = async (user: ReturnType<typeof renderAdmin>['user']) => {
  await user.click(dialog(/realizar el sorteo/i).getByRole('button', { name: 'Continuar' }))
  await user.click(dialog(/última confirmación/i).getByRole('button', { name: 'Sortear ahora' }))
}

describe('draw', () => {
  it('needs two confirmations and then shows the winners', async () => {
    let hasDraw = false
    const { api, user } = await goTo(
      {
        'get /admin/draw': () => (hasDraw ? ok(fx.adminDraw) : apiError(404, 'NO_DRAW')),
        'post /admin/draw': () => {
          hasDraw = true
          return ok(fx.adminDraw, 201)
        },
      },
      /sorteo/i,
    )
    expect(await screen.findByText(/aún no se ha realizado el sorteo/i)).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: /^(realizar|volver a) sorte/i }))
    expect(dialog(/realizar el sorteo/i).getByText(/20 ganadores/i)).toBeInTheDocument()
    expect(dialog(/realizar el sorteo/i).getByText(/por puntuación/i)).toBeInTheDocument()
    expect(api.calls('post /admin/draw')).toHaveLength(0)
    await confirmTwice(user)

    expect(await screen.findByRole('cell', { name: 'Ana Ruiz' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(body(api.calls('post /admin/draw')[0])).toEqual({ confirm: false })
  })

  it('lists the winners with their prize but without the number of hits', async () => {
    await goTo({ 'get /admin/draw': () => ok(fx.adminDraw) }, /sorteo/i)

    expect(await screen.findByRole('cell', { name: 'Ana Ruiz' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Premio' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: /golpes|puntuaci/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('cell', { name: '87' })).not.toBeInTheDocument()
  })

  it('marks a rehearsal draw so it is not mistaken for the real one', async () => {
    await goTo(
      { 'get /admin/draw': () => ok({ draw: { ...fx.adminDraw.draw, rehearsal: true } }) },
      /sorteo/i,
    )

    expect(await screen.findByText(/sorteo de ensayo/i)).toBeInTheDocument()
  })

  it('shows no rehearsal mark on a real draw', async () => {
    await goTo({ 'get /admin/draw': () => ok(fx.adminDraw) }, /sorteo/i)

    await screen.findByRole('cell', { name: 'Ana Ruiz' })

    expect(screen.queryByText(/sorteo de ensayo/i)).not.toBeInTheDocument()
  })

  it('asks again before voiding an existing draw', async () => {
    const { api, user } = await goTo(
      {
        'get /admin/draw': () => ok(fx.adminDraw),
        'post /admin/draw': (config) =>
          (body(config) as { confirm: boolean }).confirm
            ? ok(fx.adminDraw, 201)
            : apiError(409, 'DRAW_EXISTS', {
                drawId: 'draw-1',
                createdAt: fx.adminDraw.draw.createdAt,
              }),
      },
      /sorteo/i,
    )

    await user.click(await screen.findByRole('button', { name: 'Volver a sortear' }))
    await confirmTwice(user)

    const redraw = await screen.findByRole('dialog', { name: /ya hay un sorteo/i })
    expect(redraw).toHaveTextContent(/anula el anterior/i)
    expect(redraw).toHaveTextContent(/dic/i)
    await user.click(
      dialog(/ya hay un sorteo/i).getByRole('button', { name: 'Anular y sortear de nuevo' }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.calls('post /admin/draw').map(body)).toEqual([{ confirm: false }, { confirm: true }])
  })

  it.each(['NO_ELIGIBLE', 'NO_PRIZES', 'DRAW_CONFLICT'])('explains %s', async (code) => {
    const copy = {
      NO_ELIGIBLE: /nadie es elegible/i,
      NO_PRIZES: /no hay premios activos/i,
      DRAW_CONFLICT: /otro sorteo al mismo tiempo/i,
    }[code] as RegExp
    const { user } = await goTo({ 'post /admin/draw': () => apiError(422, code) }, /sorteo/i)

    await user.click(await screen.findByRole('button', { name: /^(realizar|volver a) sorte/i }))
    await confirmTwice(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(copy)
  })

  it('reloads the draw after a failure that may have reached the server', async () => {
    let hasDraw = false
    const { user } = await goTo(
      {
        'get /admin/draw': () => (hasDraw ? ok(fx.adminDraw) : apiError(404, 'NO_DRAW')),
        'post /admin/draw': () => {
          hasDraw = true
          throw new AxiosError('Network Error', AxiosError.ERR_NETWORK)
        },
      },
      /sorteo/i,
    )

    await user.click(await screen.findByRole('button', { name: /^(realizar|volver a) sorte/i }))
    await confirmTwice(user)

    expect(await screen.findByRole('cell', { name: 'Ana Ruiz' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/sin conexión/i)
  })

  it('follows a draw made from another device', async () => {
    let id = 'draw-1'
    let name = 'Ana'
    const api = fakeAdminApi({
      'get /admin/stats': () =>
        ok({ ...fx.adminStats, latestDraw: { ...fx.adminStats.latestDraw, id } }),
      'get /admin/draw': () => {
        const [winner] = fx.adminDraw.draw.winners
        return ok({ draw: { ...fx.adminDraw.draw, id, winners: [{ ...winner, name }] } })
      },
    })
    const { user, client } = renderAdmin()
    await openTab(user, /sorteo/i)
    await screen.findByRole('cell', { name: 'Ana Ruiz' })

    id = 'draw-2'
    name = 'Beto'
    // El sondeo de las cifras es lo que descubre el cambio.
    await act(() => client.refetchQueries({ queryKey: queryKeys.admin.stats }))

    expect(await screen.findByRole('cell', { name: 'Beto Ruiz' })).toBeInTheDocument()
    expect(api.calls('get /admin/draw').length).toBeGreaterThan(1)
  })

  it('does not offer a draw without eligible players', async () => {
    await goTo(
      { 'get /admin/stats': () => ok({ ...fx.adminStats, eligible: 0, latestDraw: null }) },
      /sorteo/i,
    )

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Realizar sorteo' })).toBeDisabled(),
    )
  })

  it('exports the winners', async () => {
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const { user } = await goTo(
      {
        'get /admin/draw': () => ok(fx.adminDraw),
        'get /admin/draw/export.xlsx': () => ok(new Blob(['x'])),
      },
      /sorteo/i,
    )

    await user.click(await screen.findByRole('button', { name: 'Exportar XLSX' }))

    await waitFor(() => expect(click).toHaveBeenCalledOnce())
  })
})

describe('event restart', () => {
  const key = 'post /admin/event/restart'
  const open = async (user: ReturnType<typeof renderAdmin>['user']) => {
    await user.click(await screen.findByRole('button', { name: 'Reiniciar evento' }))
    return dialog(/reiniciar el evento/i)
  }

  it('requires the exact phrase and then archives the run', async () => {
    const { api, user } = await goTo({ [key]: () => ok(fx.restartResponse, 201) }, /evento/i)

    const modal = await open(user)
    const confirm = modal.getByRole('button', { name: 'Reiniciar y archivar' })
    const phrase = modal.getByLabelText(/escribe REINICIAR btc-2026/i)
    await user.type(phrase, 'reiniciar btc-2026')
    expect(confirm).toBeDisabled()

    await user.clear(phrase)
    await user.type(phrase, 'REINICIAR btc-2026')
    await user.click(confirm)

    expect(await screen.findByText(/ejecución 1 quedó archivada/i)).toHaveTextContent(
      /41 participantes/i,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(body(api.calls(key)[0])).toEqual({ confirm: 'REINICIAR btc-2026' })
  })

  it('says that nothing is deleted', async () => {
    const { user } = await goTo({}, /evento/i)

    const modal = await open(user)

    expect(modal.getByText(/no se borra nada/i)).toBeInTheDocument()
    expect(modal.getByText(/pestaña ejecuciones/i)).toBeInTheDocument()
  })

  it('no longer offers the direct delete of participants and draws', async () => {
    await goTo({}, /evento/i)

    await screen.findByRole('button', { name: 'Reiniciar evento' })

    expect(screen.queryByRole('button', { name: /borrar participantes/i })).not.toBeInTheDocument()
  })

  it('exports participants and allowlist as a backup of the live event', async () => {
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const { api, user } = await goTo(
      { 'get /admin/participants/export.xlsx': () => ok(new Blob(['x'])) },
      /evento/i,
    )

    await user.click(await screen.findByRole('button', { name: 'Exportar participantes (XLSX)' }))

    await waitFor(() => expect(click).toHaveBeenCalledOnce())
    expect(api.calls('get /admin/participants/export.xlsx')).toHaveLength(1)
  })

  it('explains INVALID_CONFIRMATION', async () => {
    const { user } = await goTo({ [key]: () => apiError(400, 'INVALID_CONFIRMATION') }, /evento/i)

    const modal = await open(user)
    await user.type(modal.getByLabelText(/escribe/i), 'REINICIAR btc-2026')
    await user.click(modal.getByRole('button', { name: 'Reiniciar y archivar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/frase no coincide/i)
  })

  it('explains that there is nothing to archive yet', async () => {
    const { user } = await goTo({ [key]: () => apiError(409, 'EVENT_EMPTY') }, /evento/i)

    const modal = await open(user)
    await user.type(modal.getByLabelText(/escribe/i), 'REINICIAR btc-2026')
    await user.click(modal.getByRole('button', { name: 'Reiniciar y archivar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/nadie ha jugado/i)
  })
})
