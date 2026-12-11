import { act, fireEvent, screen } from '@testing-library/react'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { publicHttp } from '@/lib/api/http'
import { finishResponse, startResponse } from '@/test/fixtures'
import { mockAdapter, type MockReply } from '@/test/mockAdapter'
import { emitHit, emitMotion, stubMotionPermission } from '@/test/motion'
import { renderRoute } from '@/test/renderRoute'
import { attemptStore, type StoredAttempt } from './attemptStore'
import { SENSOR_PROBE_MS } from './motionPermission'
import { PlayScreen } from './PlayScreen'

const pinata3D = vi.hoisted(() => ({ preload: vi.fn() }))
vi.mock('@/features/pinata/loadPinata3D', () => ({
  preloadPinata3D: pinata3D.preload,
  loadPinata3D: () => new Promise(() => undefined),
}))

let respond: () => MockReply
const mock = mockAdapter(() => respond())
const original = publicHttp.defaults.adapter

const attempt: StoredAttempt = {
  attemptToken: startResponse.attemptToken,
  rules: startResponse.rules,
  score: null,
  startedAt: 0,
}

const offline = (): MockReply => {
  throw new AxiosError('Network Error', AxiosError.ERR_NETWORK)
}

beforeEach(() => {
  vi.useFakeTimers()
  publicHttp.defaults.adapter = mock.adapter
  mock.requests.length = 0
  respond = () => ({ status: 200, data: finishResponse })
})

afterEach(() => {
  publicHttp.defaults.adapter = original
})

const setup = (saved: Partial<StoredAttempt> = {}) => {
  attemptStore.saveAttempt({ ...attempt, startedAt: Date.now(), ...saved })
  attemptStore.saveRegistrant({ name: 'Ana', lastname: 'Ruiz', email: 'ana@example.com' })
  return renderRoute('/play', <PlayScreen />)
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const click = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await pass(0)
}
const heading = () => screen.getByRole('heading', { level: 1 })
const piñata = () => screen.getByRole('img', { name: /piñata/i })

const grantSensors = async () => {
  await click('Comenzar')
  act(() => emitMotion({ x: 0, y: 0, z: 0 }))
  await pass(0)
}

const countdown = async () => {
  for (let second = 0; second < 3; second += 1) await pass(1_000)
}

const playRound = async (hits: number) => {
  act(() => {
    for (let i = 0; i < hits; i += 1) emitHit()
  })
  await pass(40_000)
}

const playThrough = async (hits: number) => {
  await grantSensors()
  await countdown()
  await playRound(hits)
}

describe('PlayScreen', () => {
  it('downloads the 3D piñata while the instructions are read', () => {
    pinata3D.preload.mockClear()
    setup()

    expect(screen.getByRole('heading', { name: /instrucciones|cómo jugar/i })).toBeInTheDocument()
    expect(pinata3D.preload).toHaveBeenCalledTimes(1)
  })

  it('sends a visitor without an attempt to the registration', () => {
    renderRoute('/play', <PlayScreen />)

    expect(screen.getByText('ruta /')).toBeInTheDocument()
  })

  it('explains the game without promising a ranking', () => {
    setup()

    expect(heading()).toHaveTextContent('Instrucciones')
    expect(screen.getByText(/40 segundos/)).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/puntajes|prototipo|menos tiempo|toca la piñata/i)
  })

  it('tells the player to shake the phone to break the piñata, without talking about hit counts', () => {
    setup()

    expect(screen.getByText(/agita tu celular.*para romper la piñata/i)).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/cuenta como|cada movimiento/i)
  })

  it('goes back to edit the data', async () => {
    setup()

    await click('Volver')

    expect(screen.getByText('ruta /')).toBeInTheDocument()
    expect(attemptStore.loadAttempt()).toBeNull()
    expect(attemptStore.loadRegistrant()).not.toBeNull()
  })

  it('explains a denied permission and asks again on retry', async () => {
    const requestPermission = stubMotionPermission('denied')
    setup()

    await click('Comenzar')
    expect(screen.getByRole('alert')).toHaveTextContent(/permitir/i)
    await click('Reintentar')

    expect(requestPermission).toHaveBeenCalledTimes(2)
  })

  it('explains a device without sensor data', async () => {
    setup()

    await click('Comenzar')
    expect(screen.getByRole('button', { name: /activando/i })).toBeDisabled()
    await pass(SENSOR_PROBE_MS)

    expect(screen.getByRole('alert')).toHaveTextContent(/sensor de movimiento/i)
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled()
  })

  it('explains a browser without motion support', async () => {
    vi.stubGlobal('DeviceMotionEvent', undefined)
    setup()

    await click('Comenzar')

    expect(screen.getByRole('alert')).toHaveTextContent(/navegador/i)
  })

  it('counts down before the round', async () => {
    setup()
    await grantSensors()

    expect(screen.getByRole('timer')).toHaveTextContent('3')
    await pass(1_000)

    expect(screen.getByRole('timer')).toHaveTextContent('2')
  })

  it('tells the player to shake the phone before the first hit', async () => {
    setup()
    await grantSensors()
    await countdown()

    expect(heading()).toHaveTextContent('¡Agita tu celular para romper la piñata!')
  })

  it('shows the time left but never the number of hits while playing', async () => {
    setup()
    await grantSensors()
    await countdown()

    act(() => {
      for (let i = 0; i < 16; i += 1) emitHit()
    })
    await pass(800)

    expect(screen.getByTestId('seconds')).toHaveTextContent('36')
    expect(screen.queryByTestId('hits')).not.toBeInTheDocument()
    expect(screen.queryByText('16')).not.toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/golpe/i)
    expect(heading()).toHaveTextContent('¡Sigue agitando!')
    expect(piñata()).toHaveAttribute('data-stage', 'light')
  })

  it('keeps the same piñata mounted from the countdown to the break', async () => {
    setup()
    await grantSensors()
    const first = piñata()

    await countdown()
    await playRound(2)

    expect(piñata()).toBe(first)
    expect(first).toHaveAttribute('data-stage', 'broken')
  })

  it('sends the score and goes to wait for the draw', async () => {
    setup()
    await playThrough(5)
    expect(heading()).toHaveTextContent('¡Lo lograste!')
    expect(document.body).not.toHaveTextContent(/golpe|\b5\b/i)
    expect(attemptStore.loadAttempt()?.score).toBe(5)

    await click('Continuar')
    await pass(10)

    expect(screen.getByText('ruta /done')).toBeInTheDocument()
    expect(JSON.parse(String(mock.requests[0]?.data))).toEqual({
      attemptToken: attempt.attemptToken,
      score: 5,
    })
    expect(attemptStore.loadAttempt()).toBeNull()
    expect(attemptStore.loadRegistrant()).toBeNull()
  })

  it('offers to repeat a round without hits instead of sending it', async () => {
    setup()
    await playThrough(0)

    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument()
    expect(piñata()).toHaveAttribute('data-stage', 'intact')
    expect(screen.getByText(/agítalo con más fuerza para romper la piñata/i)).toBeInTheDocument()
    await click('Repetir')

    expect(screen.getByRole('timer')).toHaveTextContent('3')
    expect(mock.requests).toHaveLength(0)
  })

  it('keeps the score and retries when offline', async () => {
    respond = offline
    setup()
    await playThrough(4)
    await click('Continuar')
    await pass(100)
    expect(screen.getByRole('alert')).toHaveTextContent(/sin conexión/i)
    expect(attemptStore.loadAttempt()).toMatchObject({ score: 4 })

    respond = () => ({ status: 200, data: finishResponse })
    await click('Reintentar')
    await pass(10)

    expect(screen.getByText('ruta /done')).toBeInTheDocument()
  })

  it('resumes on the result after a reload', async () => {
    setup({ score: 12 })

    expect(heading()).toHaveTextContent('¡Lo lograste!')
    await click('Continuar')
    await pass(10)

    expect(JSON.parse(String(mock.requests[0]?.data))).toMatchObject({ score: 12 })
  })

  it.each([
    [410, 'ATTEMPT_EXPIRED'],
    [404, 'ATTEMPT_NOT_FOUND'],
  ])('starts over after %d %s', async (status, code) => {
    respond = () => ({ status, data: { error: { code, message: code } } })
    const router = setup({ score: 3 })

    await click('Continuar')
    await pass(10)

    expect(router.state.location.pathname).toBe('/')
    expect(router.state.location.state).toEqual({ notice: 'expired' })
    expect(attemptStore.loadAttempt()).toBeNull()
    expect(attemptStore.loadRegistrant()).not.toBeNull()
  })

  it('does not start a round that could no longer be sent', async () => {
    const requestPermission = stubMotionPermission('granted')
    const router = setup({ startedAt: Date.now() - 20 * 60_000 })

    await click('Comenzar')

    expect(router.state.location.state).toEqual({ notice: 'expired' })
    expect(attemptStore.loadAttempt()).toBeNull()
    expect(requestPermission).not.toHaveBeenCalled()
  })

  it('does not repeat a round once the attempt is about to expire', async () => {
    const router = setup()
    await playThrough(0)
    await pass(14 * 60_000)

    await click('Repetir')

    expect(router.state.location.state).toEqual({ notice: 'expired' })
  })

  it('stops listening and clears its timers when it unmounts mid round', async () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const router = setup()
    await grantSensors()
    await countdown()

    await act(() => router.navigate('/done'))
    await pass(10)

    expect(remove).toHaveBeenCalledWith('devicemotion', expect.any(Function))
    expect(vi.getTimerCount()).toBe(0)
    remove.mockRestore()
  })
})
