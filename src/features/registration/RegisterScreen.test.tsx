import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { attemptStore } from '@/features/game/attemptStore'
import { publicHttp } from '@/lib/api/http'
import { createQueryClient } from '@/lib/api/queryClient'
import { startResponse } from '@/test/fixtures'
import { mockAdapter, type MockReply } from '@/test/mockAdapter'
import { renderRoute } from '@/test/renderRoute'
import { RegisterScreen } from './RegisterScreen'

let respond: () => MockReply | Promise<MockReply>
const mock = mockAdapter(() => respond())
const original = publicHttp.defaults.adapter

const created: MockReply = { status: 201, data: startResponse }
const failure = (status: number, code: string, details?: unknown): MockReply => ({
  status,
  data: { error: { code, message: `mensaje ${code}`, details } },
})

beforeEach(() => {
  publicHttp.defaults.adapter = mock.adapter
  mock.requests.length = 0
  respond = () => created
})

afterEach(() => {
  publicHttp.defaults.adapter = original
})

const setup = (state?: unknown) => {
  const router = renderRoute('/', <RegisterScreen />, state)
  return { router, user: userEvent.setup() }
}

const field = (name: RegExp) => screen.getByRole('textbox', { name })
const submitButton = () => screen.getByRole('button', { name: /comenzar|reintentar|enviando/i })

const fillAndSubmit = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(field(/nombre/i), 'Ana')
  await user.type(field(/apellidos/i), 'Ruiz')
  await user.type(field(/correo/i), 'Ana@Example.com')
  await user.click(submitButton())
}

describe('RegisterScreen', () => {
  it('shows the registration without the prototype shortcuts', () => {
    setup()

    expect(screen.getByRole('heading', { level: 1, name: 'Bienvenido' })).toBeInTheDocument()
    expect(screen.queryByText(/datos de ejemplo/i)).not.toBeInTheDocument()
  })

  it('asks for the three fields without calling the API', async () => {
    const { user } = setup()

    await user.click(submitButton())

    expect(screen.getByRole('alert')).toHaveTextContent('Completa los tres campos para continuar.')
    expect(field(/nombre/i)).toHaveAttribute('aria-invalid', 'true')
    expect(field(/nombre/i)).toHaveAccessibleDescription(/completa los tres campos/i)
    expect(mock.requests).toHaveLength(0)
  })

  it('explains an invalid email next to the field', async () => {
    const { user } = setup()
    await user.type(field(/nombre/i), 'Ana')
    await user.type(field(/apellidos/i), 'Ruiz')
    await user.type(field(/correo/i), 'ana@mal')

    await user.click(submitButton())

    expect(field(/correo/i)).toHaveAccessibleDescription(/correo válido/i)
    expect(mock.requests).toHaveLength(0)
  })

  it('starts the attempt, keeps the token and goes to play', async () => {
    const { router, user } = setup()

    await fillAndSubmit(user)

    expect(await screen.findByText('ruta /play')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/play')
    expect(JSON.parse(String(mock.requests[0]?.data))).toEqual({
      name: 'Ana',
      lastname: 'Ruiz',
      email: 'ana@example.com',
    })
    expect(attemptStore.loadAttempt()).toEqual({
      attemptToken: startResponse.attemptToken,
      rules: startResponse.rules,
      score: null,
      startedAt: expect.any(Number),
    })
    expect(attemptStore.loadRegistrant()?.email).toBe('ana@example.com')
  })

  it('disables the button while sending, so it is sent once', async () => {
    let resolve: (reply: MockReply) => void = () => undefined
    respond = () => new Promise<MockReply>((done) => (resolve = done))
    const { user } = setup()

    await fillAndSubmit(user)
    await user.type(field(/correo/i), '{Enter}')

    expect(submitButton()).toBeDisabled()
    expect(submitButton()).toHaveTextContent('Enviando…')
    expect(mock.requests).toHaveLength(1)
    resolve(created)
    expect(await screen.findByText('ruta /play')).toBeInTheDocument()
  })

  it('does not send a second start while the game screen is loading', async () => {
    const router = createMemoryRouter([
      { path: '/', element: <RegisterScreen /> },
      { path: '/play', loader: () => new Promise(() => undefined), element: <p>juego</p> },
    ])
    render(
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    const user = userEvent.setup()

    await fillAndSubmit(user)
    await waitFor(() => expect(router.state.navigation.state).toBe('loading'))
    await user.type(field(/correo/i), '{Enter}')

    expect(submitButton()).toBeDisabled()
    expect(mock.requests).toHaveLength(1)
  })

  it('tells a returning player they already played', async () => {
    respond = () => failure(409, 'ALREADY_PLAYED')
    const { router, user } = setup()

    await fillAndSubmit(user)

    expect(await screen.findByText('ruta /done')).toBeInTheDocument()
    expect(router.state.location.state).toEqual({ alreadyPlayed: true })
    expect(attemptStore.loadAttempt()).toBeNull()
  })

  it('shows the server validation next to each field', async () => {
    respond = () =>
      failure(400, 'VALIDATION_ERROR', [{ field: 'body.name', message: 'Nombre no válido' }])
    const { user } = setup()

    await fillAndSubmit(user)

    expect(await screen.findByText('Nombre no válido')).toBeInTheDocument()
    expect(field(/nombre/i)).toHaveAccessibleDescription('Nombre no válido')
  })

  it('offers to retry without losing the data when offline', async () => {
    respond = () => {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK)
    }
    const { user } = setup()
    await fillAndSubmit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(/sin conexión/i)
    expect(field(/apellidos/i)).toHaveValue('Ruiz')

    respond = () => created
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('ruta /play')).toBeInTheDocument()
  })

  it('prefills the data and explains an expired attempt', () => {
    attemptStore.saveRegistrant({ name: 'Ana', lastname: 'Ruiz', email: 'ana@example.com' })

    setup({ notice: 'expired' })

    expect(field(/correo/i)).toHaveValue('ana@example.com')
    expect(screen.getByRole('status')).toHaveTextContent(/caducó/i)
  })

  it('resumes an attempt in progress', () => {
    attemptStore.saveAttempt({
      attemptToken: startResponse.attemptToken,
      rules: startResponse.rules,
      score: null,
      startedAt: Date.now(),
    })

    setup()

    expect(screen.getByText('ruta /play')).toBeInTheDocument()
  })
})
