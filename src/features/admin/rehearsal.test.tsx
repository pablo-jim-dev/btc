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

const body = (config?: { data?: unknown }) => JSON.parse(config?.data as string) as unknown

const active = { ...fx.rehearsalStatus, participants: 55, draws: 1, available: 65 }

const openRehearsal = async (routes: Parameters<typeof fakeAdminApi>[0] = {}) => {
  const api = fakeAdminApi(routes)
  const view = renderAdmin()
  await openTab(view.user, /^ensayo$/i)
  return { api, ...view }
}

const askToRegister = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(await screen.findByRole('button', { name: 'Registrar jugadas de ensayo' }))

describe('rehearsal panel', () => {
  it('shows what a rehearsal would use and warns about the emails', async () => {
    await openRehearsal()

    expect(await screen.findByText('Correos disponibles')).toBeInTheDocument()
    expect(screen.getByText('120')).toBeInTheDocument()
    expect(screen.getByText(/ya jugó/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Terminar ensayo' })).toBeDisabled()
  })

  it('registers one play per prize by default after confirming', async () => {
    const { api, user } = await openRehearsal({
      'post /admin/rehearsal': () => ok({ ...active, created: 55 }, 201),
    })

    await askToRegister(user)
    expect(dialog(/registrar jugadas de ensayo/i).getByText(/55 jugadas/i)).toBeInTheDocument()
    expect(api.calls('post /admin/rehearsal')).toHaveLength(0)
    await user.click(dialog(/registrar jugadas/i).getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(body(api.calls('post /admin/rehearsal')[0])).toEqual({})
    expect(await screen.findByText(/se registraron 55 jugadas/i)).toBeInTheDocument()
  })

  it('sends the count typed by the operator', async () => {
    const { api, user } = await openRehearsal({
      'post /admin/rehearsal': () => ok({ ...active, created: 8 }, 201),
    })

    await user.type(await screen.findByLabelText(/jugadas a simular/i), '8')
    await askToRegister(user)
    expect(dialog(/registrar jugadas/i).getByText(/8 jugadas/i)).toBeInTheDocument()
    await user.click(dialog(/registrar jugadas/i).getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(api.calls('post /admin/rehearsal')).toHaveLength(1))
    expect(body(api.calls('post /admin/rehearsal')[0])).toEqual({ count: 8 })
  })

  it.each(['0', '1.5', '501', '-3'])(
    'rejects the invalid count %s without asking',
    async (value) => {
      const { api, user } = await openRehearsal()

      await user.type(await screen.findByLabelText(/jugadas a simular/i), value)

      expect(screen.getByRole('button', { name: 'Registrar jugadas de ensayo' })).toBeDisabled()
      expect(screen.getByText(/entero entre 1 y 500/i)).toBeInTheDocument()
      expect(api.calls('post /admin/rehearsal')).toHaveLength(0)
    },
  )

  it('explains when no email is left and keeps the dialog open', async () => {
    const { user } = await openRehearsal({
      'post /admin/rehearsal': () => apiError(422, 'NO_AVAILABLE_EMAILS'),
    })

    await askToRegister(user)
    await user.click(dialog(/registrar jugadas/i).getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText(/no quedan correos/i)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('ends the rehearsal after confirming and says how much was removed', async () => {
    const { api, user } = await openRehearsal({
      'get /admin/rehearsal': () => ok(active),
      'delete /admin/rehearsal': () => ok({ deletedParticipants: 55, deletedDraws: 1 }),
    })

    await user.click(await screen.findByRole('button', { name: 'Terminar ensayo' }))
    expect(dialog(/terminar el ensayo/i).getByText(/55 jugadas/i)).toBeInTheDocument()
    expect(api.calls('delete /admin/rehearsal')).toHaveLength(0)
    await user.click(
      dialog(/terminar el ensayo/i).getByRole('button', { name: 'Terminar y borrar' }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.calls('delete /admin/rehearsal')).toHaveLength(1)
    expect(
      await screen.findByText(/ensayo terminado: se borraron 55 jugadas y 1 sorteo/i),
    ).toBeInTheDocument()
  })

  it('points to the draw and the public screen once there are plays', async () => {
    await openRehearsal({ 'get /admin/rehearsal': () => ok(active) })

    expect(await screen.findByText(/55 jugadas simuladas/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /abrir la pantalla/i })).toHaveAttribute(
      'href',
      '/display',
    )
  })
})

describe('rehearsal banner', () => {
  it('stays hidden when there is no rehearsal', async () => {
    fakeAdminApi()
    renderAdmin()

    await screen.findByText('Registrados')

    expect(screen.queryByRole('status', { name: /ensayo/i })).not.toBeInTheDocument()
  })

  it('warns on every tab while simulated plays exist and jumps to the rehearsal tab', async () => {
    fakeAdminApi({ 'get /admin/stats': () => ok({ ...fx.adminStats, rehearsal: 12 }) })
    const { user } = renderAdmin()

    const banner = await screen.findByRole('status', { name: /ensayo activo/i })
    expect(banner).toHaveTextContent(/12 jugadas simuladas/i)
    await user.click(screen.getByRole('button', { name: 'Ir a Ensayo' }))

    expect(await screen.findByRole('button', { name: 'Terminar ensayo' })).toBeInTheDocument()
  })
})
