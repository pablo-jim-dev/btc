import { screen, waitFor, within } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSession } from '@/lib/api/adminSession'
import { apiError, fakeAdminApi, ok, renderAdmin } from '@/test/admin'
import * as fx from '@/test/fixtures'

afterEach(() => {
  toast.dismiss()
})

const stat = (label: string) => {
  const region = within(screen.getByRole('region', { name: 'Resumen' }))
  return region.getByText(label).nextElementSibling
}

describe('login', () => {
  it('exchanges the password for a session and shows the panel', async () => {
    const api = fakeAdminApi({ 'post /admin/login': () => ok(fx.loginResponse) })
    const { user } = renderAdmin({ isSignedIn: false })

    await user.type(screen.getByLabelText('Contraseña'), 'secreta-123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('region', { name: 'Resumen' })).toBeInTheDocument()
    expect(adminSession.getToken()).toBe(fx.loginResponse.token)
    expect(JSON.parse(api.calls('post /admin/login')[0]?.data as string)).toEqual({
      password: 'secreta-123',
    })
  })

  it.each([
    ['INVALID_CREDENTIALS', 401, /contraseña incorrecta/i],
    ['RATE_LIMITED', 429, /demasiados intentos/i],
  ])('explains %s by its code', async (code, status, copy) => {
    fakeAdminApi({ 'post /admin/login': () => apiError(status, code) })
    const { user } = renderAdmin({ isSignedIn: false })

    await user.type(screen.getByLabelText('Contraseña'), 'mala-123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(copy)
  })

  it('does not send an empty password', async () => {
    fakeAdminApi()
    renderAdmin({ isSignedIn: false })

    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled()
  })

  it('goes back to the login with a notice when the server answers 401', async () => {
    fakeAdminApi({ 'get /admin/stats': () => apiError(401, 'UNAUTHORIZED') })
    renderAdmin()

    expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument()
    expect(screen.getByText(/tu sesión expiró/i)).toBeInTheDocument()
    expect(adminSession.getToken()).toBeNull()
  })

  it('logs out without the expired notice', async () => {
    fakeAdminApi()
    const { user, client } = renderAdmin()
    await screen.findByRole('region', { name: 'Resumen' })

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument()
    expect(screen.queryByText(/tu sesión expiró/i)).not.toBeInTheDocument()
    expect(client.getQueryCache().findAll({ queryKey: ['admin'] })).toEqual([])
  })
})

describe('dashboard', () => {
  it('shows the figures of the event', async () => {
    fakeAdminApi()
    renderAdmin()

    await waitFor(() => expect(stat('Registrados')).toHaveTextContent('41'))
    expect(stat('Terminaron')).toHaveTextContent('40')
    expect(stat('En la lista')).toHaveTextContent('22')
    expect(stat('Elegibles')).toHaveTextContent('20')
    expect(stat('Premios')).toHaveTextContent('33')
    expect(stat('Último sorteo')).toHaveTextContent('20 ganadores')
  })

  it('says when there is no draw yet', async () => {
    fakeAdminApi({ 'get /admin/stats': () => ok({ ...fx.adminStats, latestDraw: null }) })
    renderAdmin()

    await waitFor(() => expect(stat('Último sorteo')).toHaveTextContent('Sin sorteo'))
  })

  it('offers to retry when the stats cannot be loaded', async () => {
    let isDown = true
    fakeAdminApi({
      'get /admin/stats': () => (isDown ? apiError(500, 'INTERNAL_ERROR') : ok(fx.adminStats)),
    })
    const { user } = renderAdmin()
    const retry = await screen.findByRole('button', { name: 'Reintentar' })

    isDown = false
    await user.click(retry)

    await waitFor(() => expect(stat('Registrados')).toHaveTextContent('41'))
  })

  it('moves between tabs with the keyboard', async () => {
    fakeAdminApi()
    const { user } = renderAdmin()
    const first = await screen.findByRole('tab', { name: 'Lista permitida' })

    await user.click(first)
    await user.keyboard('{ArrowRight}')

    const second = screen.getByRole('tab', { name: /no están en la lista/i })
    expect(second).toHaveFocus()
    expect(second).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowLeft}{ArrowLeft}')

    expect(screen.getByRole('tab', { name: 'Evento' })).toHaveAttribute('aria-selected', 'true')
  })
})
