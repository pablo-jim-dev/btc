import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiError, dialog, fakeAdminApi, ok, openTab, renderAdmin } from '@/test/admin'
import * as fx from '@/test/fixtures'

afterEach(() => {
  toast.dismiss()
  vi.restoreAllMocks()
})

const openPrizes = async () => {
  const view = renderAdmin()
  await openTab(view.user, /^premios$/i)
  return view
}

const csv = () => new File(['rank,hotel\n1,Albor'], 'premios.csv', { type: 'text/csv' })

const chooseFile = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: 'Importar CSV/XLSX' }))
  await user.upload(dialog(/importar premios/i).getByLabelText('Archivo CSV o XLSX'), csv())
}

describe('prizes table', () => {
  it('lists the prizes and flags the expired dates', async () => {
    fakeAdminApi()
    await openPrizes()

    expect(await screen.findByRole('cell', { name: 'Albor San Miguel' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: /2020-01-01.*vencida/i })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Enero a Diciembre 2099' })).toBeInTheDocument()
    expect(screen.getByText(/1 de 1 · 2 premios/i)).toBeInTheDocument()
  })

  it('says when there are no prizes', async () => {
    fakeAdminApi({
      'get /admin/prizes': () => ok({ items: [], page: 1, pageSize: 25, total: 0 }),
    })
    await openPrizes()

    expect(await screen.findByText('Todavía no hay premios.')).toBeInTheDocument()
  })

  it('removes a prize after confirming', async () => {
    const api = fakeAdminApi({ 'delete /admin/prizes/1': () => ok('', 204) })
    const { user } = await openPrizes()

    await user.click(await screen.findByRole('button', { name: 'Quitar premio 1' }))
    await user.click(dialog(/quitar premio/i).getByRole('button', { name: 'Quitar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.calls('delete /admin/prizes/1')).toHaveLength(1)
  })

  it('keeps the dialog open and explains a failed removal', async () => {
    fakeAdminApi({ 'delete /admin/prizes/1': () => apiError(404, 'PRIZE_NOT_FOUND') })
    const { user } = await openPrizes()

    await user.click(await screen.findByRole('button', { name: 'Quitar premio 1' }))
    await user.click(dialog(/quitar premio/i).getByRole('button', { name: 'Quitar' }))

    expect(await screen.findByText('Ese premio ya no está en la lista.')).toBeInTheDocument()
  })

  it('downloads the current prizes', async () => {
    const api = fakeAdminApi({
      'get /admin/prizes/export.xlsx': () => ok(new Blob(['x'])),
    })
    URL.createObjectURL = vi.fn(() => 'blob:premios')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const { user } = await openPrizes()

    await user.click(await screen.findByRole('button', { name: 'Descargar premios (XLSX)' }))

    await waitFor(() => expect(api.calls('get /admin/prizes/export.xlsx')).toHaveLength(1))
  })
})

describe('prizes import', () => {
  const route = 'post /admin/prizes/import'

  it('previews and then imports the same file', async () => {
    const api = fakeAdminApi({
      [route]: (config) =>
        ok({
          ...fx.prizeImportReport,
          dryRun: (config.params as { dryRun: boolean }).dryRun,
        }),
    })
    const { user } = await openPrizes()

    await chooseFile(user)
    const modal = dialog(/importar premios/i)
    expect(await modal.findByText('2 premios nuevos')).toBeInTheDocument()
    expect(modal.getByText('1 se actualiza')).toBeInTheDocument()
    expect(modal.getByText('Fila 4: «x» — número de premio inválido')).toBeInTheDocument()
    expect(modal.getByText('Fila 5: premio 1 (igual que la fila 2)')).toBeInTheDocument()
    await user.click(modal.getByRole('button', { name: 'Importar 3 premios' }))

    expect(
      await screen.findByRole('dialog', { name: 'Importación completada' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 premios añadidos')).toBeInTheDocument()
    expect(api.calls(route).map((c) => c.params)).toEqual([
      { mode: 'merge', dryRun: true },
      { mode: 'merge', dryRun: false },
    ])
  })

  it('warns how many prizes a replace removes', async () => {
    fakeAdminApi({
      [route]: (config) => {
        const { mode } = config.params as { mode: string }
        return ok({ ...fx.prizeImportReport, mode, removed: mode === 'replace' ? 30 : 0 })
      },
    })
    const { user } = await openPrizes()

    await chooseFile(user)
    await user.click(dialog(/importar premios/i).getByLabelText(/reemplazar la lista/i))

    expect(await screen.findByText('Se eliminarán 30 premios')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reemplazar los premios' })).toBeInTheDocument()
  })

  it('does not let a file with rejected rows replace the list', async () => {
    fakeAdminApi({
      [route]: (config) => ok({ ...fx.prizeImportReport, ...(config.params as object) }),
    })
    const { user } = await openPrizes()
    await chooseFile(user)
    const modal = dialog(/importar premios/i)
    expect(await modal.findByRole('button', { name: 'Importar 3 premios' })).toBeEnabled()

    await user.click(modal.getByLabelText(/reemplazar la lista/i))

    expect(await modal.findByText(/para reemplazar, corrige primero/i)).toBeInTheDocument()
    expect(modal.getByRole('button', { name: 'Reemplazar los premios' })).toBeDisabled()
  })

  it.each([
    ['RANK_REQUIRED', /sin columna «rank»/i],
    ['INVALID_IMPORT_FILE', /columna «hotel» o «descripcion»/i],
    ['REPLACE_WITH_ERRORS', /corrige las filas con errores/i],
    ['EMPTY_IMPORT', /no tiene premios válidos/i],
  ])('explains %s', async (code, copy) => {
    fakeAdminApi({ [route]: () => apiError(422, code) })
    const { user } = await openPrizes()

    await chooseFile(user)

    expect(await screen.findByText(copy)).toBeInTheDocument()
  })
})
