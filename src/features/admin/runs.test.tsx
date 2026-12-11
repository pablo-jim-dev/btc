import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiError, dialog, fakeAdminApi, ok, openTab, renderAdmin } from '@/test/admin'
import * as fx from '@/test/fixtures'

afterEach(() => {
  toast.dismiss()
  vi.restoreAllMocks()
})

const body = (config?: { data?: unknown }) => JSON.parse(config?.data as string) as unknown

const LIST = 'get /admin/event/runs'

const goTo = async (routes: Parameters<typeof fakeAdminApi>[0] = {}) => {
  const api = fakeAdminApi({ [LIST]: () => ok(fx.runsPage), ...routes })
  const { user } = renderAdmin()
  await openTab(user, /ejecuciones/i)
  return { api, user }
}

/** La fila de una ejecución, localizada por su número (la celda `#n`). */
const runRow = async (number: number) => {
  const cell = await screen.findByRole('cell', { name: `#${number}` })
  const row = cell.closest('tr')
  if (!row) throw new Error(`Sin fila para la ejecución ${number}`)
  return within(row)
}

describe('runs tab', () => {
  it('lists the executed runs with what happened in each', async () => {
    const { api } = await goTo()

    const run = await runRow(1)

    expect(run.getByRole('cell', { name: '41' })).toBeInTheDocument()
    expect(run.getByRole('cell', { name: '38' })).toBeInTheDocument()
    expect(run.getByRole('cell', { name: '33' })).toBeInTheDocument()
    expect(api.calls(LIST)[0]?.params).toMatchObject({ status: 'executed' })
  })

  it('never shows the number of hits', async () => {
    await goTo()

    await runRow(1)

    expect(screen.queryByRole('columnheader', { name: /golpes|puntuaci/i })).not.toBeInTheDocument()
  })

  it('explains where runs come from when there are none', async () => {
    await goTo({ [LIST]: () => ok({ ...fx.runsPage, items: [], total: 0 }) })

    expect(await screen.findByText(/aún no hay ejecuciones/i)).toHaveTextContent(
      /reinicia el evento/i,
    )
  })

  it('shows the archived ones on request', async () => {
    const { api, user } = await goTo({
      [LIST]: (config) =>
        ok(
          (config.params as { status: string }).status === 'archived'
            ? { ...fx.runsPage, items: [fx.archivedRun] }
            : fx.runsPage,
        ),
    })

    await user.click(await screen.findByRole('button', { name: 'Archivadas' }))

    expect(await screen.findByRole('cell', { name: '#2' })).toBeInTheDocument()
    expect(api.calls(LIST).at(-1)?.params).toMatchObject({ status: 'archived' })
  })

  it('does not show the executed runs while the archived ones are loading', async () => {
    let release: () => void = () => undefined
    const { user } = await goTo({
      [LIST]: async (config) => {
        if ((config.params as { status: string }).status !== 'archived') return ok(fx.runsPage)
        await new Promise<void>((resolve) => {
          release = resolve
        })
        return ok({ ...fx.runsPage, items: [fx.archivedRun] })
      },
    })
    await runRow(1)

    await user.click(screen.getByRole('button', { name: 'Archivadas' }))

    expect(screen.queryByRole('cell', { name: '#1' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /eliminar ejecución 1/i })).not.toBeInTheDocument()
    release()
    expect(await screen.findByRole('cell', { name: '#2' })).toBeInTheDocument()
  })

  it('sends the delete only once when it is activated twice at the same time', async () => {
    const { api, user } = await goTo({
      'delete /admin/event/runs/run-1': () => ok(fx.deletedRun),
    })
    await user.click((await runRow(1)).getByRole('button', { name: /eliminar ejecución 1/i }))
    const confirm = dialog(/eliminar la ejecución 1/i)
    await user.type(confirm.getByLabelText(/escribe/i), fx.run.deletePhrase)

    const button = confirm.getByRole('button', { name: 'Eliminar para siempre' })
    fireEvent.click(button)
    fireEvent.click(button)

    await waitFor(() => expect(api.calls('delete /admin/event/runs/run-1')).toHaveLength(1))
  })

  it('offers a retry when the list cannot be loaded', async () => {
    await goTo({ [LIST]: () => apiError(500, 'INTERNAL_ERROR') })

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  describe('archive and restore', () => {
    const PATCH = 'patch /admin/event/runs/run-1'

    it('archives a run', async () => {
      const { api, user } = await goTo({
        [PATCH]: () => ok({ run: { ...fx.run, status: 'archived', archivedAt: fx.run.closedAt } }),
      })

      await user.click(await screen.findByRole('button', { name: 'Archivar ejecución 1' }))

      expect(await screen.findByText(/ejecución 1 archivada/i)).toBeInTheDocument()
      expect(body(api.calls(PATCH)[0])).toEqual({ status: 'archived' })
    })

    it('restores an archived run', async () => {
      const { api, user } = await goTo({
        [LIST]: () => ok({ ...fx.runsPage, items: [fx.archivedRun] }),
        'patch /admin/event/runs/run-2': () => ok({ run: fx.run }),
      })
      await user.click(await screen.findByRole('button', { name: 'Archivadas' }))

      await user.click(await screen.findByRole('button', { name: 'Restaurar ejecución 2' }))

      expect(await screen.findByText(/ejecución 2 restaurada/i)).toBeInTheDocument()
      expect(body(api.calls('patch /admin/event/runs/run-2')[0])).toEqual({ status: 'executed' })
    })

    it('explains a failure instead of failing silently', async () => {
      const { user } = await goTo({ [PATCH]: () => apiError(404, 'RUN_NOT_FOUND') })

      await user.click(await screen.findByRole('button', { name: 'Archivar ejecución 1' }))

      expect(await screen.findByText(/esa ejecución ya no existe/i)).toBeInTheDocument()
    })
  })

  describe('delete', () => {
    const DELETE = 'delete /admin/event/runs/run-1'
    const open = async (user: Awaited<ReturnType<typeof goTo>>['user']) => {
      await user.click(await screen.findByRole('button', { name: 'Eliminar ejecución 1' }))
      return dialog(/eliminar la ejecución 1/i)
    }

    it('requires the phrase the server gave and then deletes for good', async () => {
      const { api, user } = await goTo({ [DELETE]: () => ok(fx.deletedRun) })

      const modal = await open(user)
      const confirm = modal.getByRole('button', { name: 'Eliminar para siempre' })
      const phrase = modal.getByLabelText(/escribe ELIMINAR 1/i)
      await user.type(phrase, 'eliminar 1')
      expect(confirm).toBeDisabled()
      expect(api.calls(DELETE)).toHaveLength(0)

      await user.clear(phrase)
      await user.type(phrase, 'ELIMINAR 1')
      await user.click(confirm)

      expect(await screen.findByText(/ejecución 1 eliminada/i)).toHaveTextContent(
        /41 participantes/i,
      )
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(body(api.calls(DELETE)[0])).toEqual({ confirm: 'ELIMINAR 1' })
    })

    it('warns that it cannot be undone and points to the exports', async () => {
      const { user } = await goTo()

      const modal = await open(user)

      expect(modal.getByText(/no se puede deshacer/i)).toBeInTheDocument()
      expect(modal.getByText(/descarga antes/i)).toBeInTheDocument()
    })

    it('keeps the run in the list when the server refuses', async () => {
      const { user } = await goTo({ [DELETE]: () => apiError(409, 'RUN_IN_PROGRESS') })

      const modal = await open(user)
      await user.type(modal.getByLabelText(/escribe/i), 'ELIMINAR 1')
      await user.click(modal.getByRole('button', { name: 'Eliminar para siempre' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/se está archivando/i)
      expect(screen.getByRole('cell', { name: '#1' })).toBeInTheDocument()
    })
  })

  describe('exports', () => {
    const stubDownload = () => {
      Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })
      return vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    }

    it('downloads the participants of a run', async () => {
      const click = stubDownload()
      const { api, user } = await goTo({
        'get /admin/event/runs/run-1/participants.xlsx': () => ok(new Blob(['x'])),
      })

      await user.click(
        await screen.findByRole('button', { name: 'Participantes de la ejecución 1' }),
      )

      await waitFor(() => expect(click).toHaveBeenCalledOnce())
      expect(api.calls('get /admin/event/runs/run-1/participants.xlsx')).toHaveLength(1)
    })

    it('downloads the winners of a run', async () => {
      const click = stubDownload()
      const { user } = await goTo({
        'get /admin/event/runs/run-1/winners.xlsx': () => ok(new Blob(['x'])),
      })

      await user.click(await screen.findByRole('button', { name: 'Ganadores de la ejecución 1' }))

      await waitFor(() => expect(click).toHaveBeenCalledOnce())
    })

    it('has no winners to download when the run had no draw', async () => {
      await goTo({
        [LIST]: () => ok({ ...fx.runsPage, items: [{ ...fx.run, winnersCount: 0, drawAt: null }] }),
      })

      expect(
        await screen.findByRole('button', { name: 'Ganadores de la ejecución 1' }),
      ).toBeDisabled()
    })
  })
})
