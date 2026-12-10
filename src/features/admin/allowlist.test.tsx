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

const page = (total: number, current = 1) => ok({ ...fx.allowlistPage, page: current, total })

const csv = () => new File(['email\nana@example.com'], 'lista.csv', { type: 'text/csv' })

describe('allowlist table', () => {
  it('lists the allowed emails', async () => {
    fakeAdminApi()
    renderAdmin()

    expect(await screen.findByRole('cell', { name: 'ana@example.com' })).toBeInTheDocument()
  })

  it('pages through the list', async () => {
    const api = fakeAdminApi({
      'get /admin/allowlist': (config) => page(60, (config.params as { page: number }).page),
    })
    const { user } = renderAdmin()
    expect(await screen.findByText(/página 1 de 3/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText(/página 2 de 3/i)).toBeInTheDocument()
    expect(api.calls('get /admin/allowlist').at(-1)?.params).toMatchObject({ page: 2 })
  })

  it('searches from the first page once the typing stops', async () => {
    const api = fakeAdminApi({
      'get /admin/allowlist': (config) => page(60, (config.params as { page: number }).page),
    })
    const { user } = renderAdmin()
    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))

    await user.type(screen.getByRole('searchbox'), 'ana')

    await waitFor(() =>
      expect(api.calls('get /admin/allowlist').at(-1)?.params).toMatchObject({
        q: 'ana',
        page: 1,
      }),
    )
    const queries = api.calls('get /admin/allowlist').map((c) => (c.params as { q?: string }).q)
    expect(queries).not.toContain('a')
  })

  it('steps back when the current page no longer exists', async () => {
    let total = 26
    fakeAdminApi({
      'get /admin/allowlist': (config) => {
        const { page: current } = config.params as { page: number }
        return ok({
          ...fx.allowlistPage,
          items: current * 25 - 24 > total ? [] : fx.allowlistPage.items,
          page: current,
          total,
        })
      },
      'delete /admin/allowlist/ana%40example.com': () => {
        total = 25
        return ok('', 204)
      },
    })
    const { user } = renderAdmin()
    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    await screen.findByText(/página 2 de 2/i)

    await user.click(await screen.findByRole('button', { name: 'Quitar ana@example.com' }))
    await user.click(dialog(/quitar de la lista/i).getByRole('button', { name: 'Quitar' }))

    expect(await screen.findByText(/página 1 de 1/i)).toBeInTheDocument()
  })

  it('can go back to a page that exists again', async () => {
    let total = 26
    fakeAdminApi({
      'get /admin/allowlist': (config) => {
        const { page: current } = config.params as { page: number }
        return page(total, current)
      },
      'delete /admin/allowlist/ana%40example.com': () => {
        total = 25
        return ok('', 204)
      },
      'post /admin/allowlist': () => {
        total = 26
        return ok(fx.allowedEmail, 201)
      },
    })
    const consoleError = vi.spyOn(console, 'error')
    const { user } = renderAdmin()
    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    await screen.findByText(/página 2 de 2/i)
    await user.click(await screen.findByRole('button', { name: 'Quitar ana@example.com' }))
    await user.click(dialog(/quitar de la lista/i).getByRole('button', { name: 'Quitar' }))
    await screen.findByText(/página 1 de 1/i)
    await user.type(screen.getByLabelText('Correo'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Añadir' }))
    await screen.findByText(/página 1 de 2/i)

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText(/página 2 de 2/i)).toBeInTheDocument()
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('limits the search to what the API accepts', async () => {
    fakeAdminApi()
    renderAdmin()

    expect(await screen.findByRole('searchbox')).toHaveAttribute('maxlength', '100')
  })

  it('reports a failed add even after leaving the tab', async () => {
    let fail: () => void = () => undefined
    fakeAdminApi({
      'post /admin/allowlist': () =>
        new Promise((resolve) => {
          fail = () => resolve(apiError(500, 'INTERNAL_ERROR'))
        }),
    })
    const { user } = renderAdmin()
    await user.type(await screen.findByLabelText('Correo'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Añadir' }))

    await openTab(user, /sorteo/i)
    fail()

    expect(await screen.findByText(/error en el servidor/i)).toBeInTheDocument()
  })

  it('says when nothing matches', async () => {
    fakeAdminApi({ 'get /admin/allowlist': () => ok({ ...fx.allowlistPage, items: [], total: 0 }) })
    renderAdmin()

    expect(await screen.findByText(/todavía no hay correos/i)).toBeInTheDocument()
  })

  it('removes an email only after confirming', async () => {
    const api = fakeAdminApi({
      'delete /admin/allowlist/ana%40example.com': () => ok('', 204),
    })
    const { user } = renderAdmin()

    await user.click(await screen.findByRole('button', { name: 'Quitar ana@example.com' }))
    await user.click(dialog(/quitar de la lista/i).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.calls('delete /admin/allowlist/ana%40example.com')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Quitar ana@example.com' }))
    await user.click(dialog(/quitar de la lista/i).getByRole('button', { name: 'Quitar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.calls('delete /admin/allowlist/ana%40example.com')).toHaveLength(1)
  })

  it('keeps the dialog open and explains a failed removal', async () => {
    fakeAdminApi({
      'delete /admin/allowlist/ana%40example.com': () => apiError(404, 'NOT_IN_ALLOWLIST'),
    })
    const { user } = renderAdmin()

    await user.click(await screen.findByRole('button', { name: 'Quitar ana@example.com' }))
    await user.click(dialog(/quitar de la lista/i).getByRole('button', { name: 'Quitar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/ya no está en la lista/i)
  })

  it('adds an email and clears the form', async () => {
    const api = fakeAdminApi({ 'post /admin/allowlist': () => ok(fx.allowedEmail, 201) })
    const { user } = renderAdmin()
    const email = await screen.findByLabelText('Correo')

    await user.type(email, ' ana@example.com ')
    await user.type(screen.getByLabelText('Nombre (opcional)'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Añadir' }))

    expect(await screen.findByText(/ana@example.com añadido/i)).toBeInTheDocument()
    expect(email).toHaveValue('')
    expect(JSON.parse(api.calls('post /admin/allowlist')[0]?.data as string)).toEqual({
      email: 'ana@example.com',
      name: 'Ana',
    })
  })

  it.each([
    [409, 'ALREADY_IN_ALLOWLIST', /ya está en la lista/i],
    [400, 'VALIDATION_ERROR', /correo no es válido/i],
  ])('explains a %i %s when adding', async (status, code, copy) => {
    fakeAdminApi({ 'post /admin/allowlist': () => apiError(status, code) })
    const { user } = renderAdmin()

    await user.type(await screen.findByLabelText('Correo'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Añadir' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(copy)
    expect(screen.getByLabelText('Correo')).toHaveValue('ana@example.com')
  })

  it('downloads the template', async () => {
    const api = fakeAdminApi({
      'get /admin/allowlist/template.xlsx': () => ok(new Blob(['x'])),
    })
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const { user } = renderAdmin()

    await user.click(await screen.findByRole('button', { name: 'Descargar plantilla XLSX' }))

    await waitFor(() => expect(click).toHaveBeenCalledOnce())
    expect(api.calls('get /admin/allowlist/template.xlsx')).toHaveLength(1)
  })

  it('explains a failed template download', async () => {
    fakeAdminApi({
      'get /admin/allowlist/template.xlsx': () => apiError(500, 'INTERNAL_ERROR'),
    })
    const { user } = renderAdmin()

    await user.click(await screen.findByRole('button', { name: 'Descargar plantilla XLSX' }))

    expect(await screen.findByText(/error en el servidor/i)).toBeInTheDocument()
  })
})

describe('import dialog', () => {
  const report = (config: { params?: unknown }) => {
    const { mode, dryRun } = config.params as { mode: string; dryRun: boolean }
    return ok({ ...fx.importReport, mode, dryRun, removed: mode === 'replace' ? 7 : 0 })
  }

  const openImport = async (routes = { 'post /admin/allowlist/import': report }) => {
    const api = fakeAdminApi(routes)
    const { user } = renderAdmin()
    await user.click(await screen.findByRole('button', { name: 'Importar CSV/XLSX' }))
    const modal = () => dialog(/importar lista/i)
    const params = () => api.calls('post /admin/allowlist/import').map((c) => c.params as unknown)
    return { api, user, modal, params }
  }

  it('previews with a dry run before importing', async () => {
    const { user, modal, params } = await openImport()

    await user.upload(modal().getByLabelText('Archivo CSV o XLSX'), csv())

    expect(await screen.findByText(/1 correo nuevo/i)).toBeInTheDocument()
    expect(screen.getByText('Archivo elegido: lista.csv')).toBeInTheDocument()
    expect(screen.getByText(/fila 4: «mal-correo»/i)).toBeInTheDocument()
    expect(screen.getByText(/fila 3: ana@example.com \(igual que la fila 2\)/i)).toBeInTheDocument()
    expect(params()).toEqual([{ mode: 'merge', dryRun: true }])

    await user.click(modal().getByRole('button', { name: 'Importar 2 correos' }))

    expect(await screen.findByText('Importación completada')).toBeInTheDocument()
    expect(params().at(-1)).toEqual({ mode: 'merge', dryRun: false })
  })

  it('previews again in replace mode and warns about removals', async () => {
    const { user, modal, params } = await openImport()
    await user.upload(modal().getByLabelText('Archivo CSV o XLSX'), csv())
    await screen.findByText(/1 correo nuevo/i)

    await user.click(modal().getByRole('radio', { name: /reemplazar/i }))

    expect(await screen.findByText(/se eliminarán 7/i)).toBeInTheDocument()
    await user.click(modal().getByRole('button', { name: 'Reemplazar la lista' }))
    await screen.findByText('Importación completada')
    expect(params().at(-1)).toEqual({ mode: 'replace', dryRun: false })
  })

  it('explains an unreadable file and does not allow importing it', async () => {
    const { user, modal } = await openImport({
      'post /admin/allowlist/import': () => apiError(422, 'INVALID_IMPORT_FILE'),
    })

    await user.upload(modal().getByLabelText('Archivo CSV o XLSX'), csv())

    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo leer el archivo/i)
    expect(modal().getByRole('button', { name: /^importar/i })).toBeDisabled()
  })

  it('rejects a file over 2 MB without uploading it', async () => {
    const { user, modal, params } = await openImport()
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.csv', { type: 'text/csv' })

    await user.upload(modal().getByLabelText('Archivo CSV o XLSX'), big)

    expect(screen.getByRole('alert')).toHaveTextContent(/2 MB/)
    expect(params()).toEqual([])
  })

  it('closes without importing', async () => {
    const { user, modal } = await openImport()

    await user.click(modal().getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('played but not in the list', () => {
  const key = 'get /admin/participants'

  it('lists them and adds one to the list', async () => {
    const api = fakeAdminApi({ 'post /admin/allowlist': () => ok(fx.allowedEmail, 201) })
    const user = userEvent.setup()
    renderAdmin()
    await openTab(user, /no están en la lista/i)

    await user.click(await screen.findByRole('button', { name: 'Añadir ana@example.com' }))

    expect(await screen.findByText(/ana@example.com añadido/i)).toBeInTheDocument()
    expect(api.calls(key)[0]?.params).toMatchObject({ inAllowlist: false })
    expect(JSON.parse(api.calls('post /admin/allowlist')[0]?.data as string)).toEqual({
      email: 'ana@example.com',
      name: 'Ana Ruiz',
    })
  })

  it('reports a failed add even after leaving the tab', async () => {
    let fail: () => void = () => undefined
    fakeAdminApi({
      'post /admin/allowlist': () =>
        new Promise((resolve) => {
          fail = () => resolve(apiError(500, 'INTERNAL_ERROR'))
        }),
    })
    const user = userEvent.setup()
    renderAdmin()
    await openTab(user, /no están en la lista/i)
    await user.click(await screen.findByRole('button', { name: 'Añadir ana@example.com' }))

    await openTab(user, /sorteo/i)
    fail()

    expect(await screen.findByText(/error en el servidor/i)).toBeInTheDocument()
  })

  it('explains a failed add', async () => {
    fakeAdminApi({ 'post /admin/allowlist': () => apiError(500, 'INTERNAL_ERROR') })
    const user = userEvent.setup()
    renderAdmin()
    await openTab(user, /no están en la lista/i)

    await user.click(await screen.findByRole('button', { name: 'Añadir ana@example.com' }))

    expect(await screen.findByText(/error en el servidor/i)).toBeInTheDocument()
  })

  it('says when everybody who played is in the list', async () => {
    fakeAdminApi({ [key]: () => ok({ ...fx.participantsPage, items: [], total: 0 }) })
    const user = userEvent.setup()
    renderAdmin()
    await openTab(user, /no están en la lista/i)

    expect(await screen.findByText(/todos los que jugaron están en la lista/i)).toBeInTheDocument()
  })
})
