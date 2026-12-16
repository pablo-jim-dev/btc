import { onlineManager, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PUBLIC_STATS_POLL_MS } from '@/lib/api/hooks/public'
import { publicHttp } from '@/lib/api/http'
import { createQueryClient } from '@/lib/api/queryClient'
import * as fx from '@/test/fixtures'
import { mockAdapter, type MockReply } from '@/test/mockAdapter'
import { DisplayScreen } from './DisplayScreen'
import { REVEAL_STEP_MS } from './useReveal'

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
}))
vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => <svg data-testid='qr' data-value={value} />,
}))

let respond: (url: string) => MockReply
const mock = mockAdapter((config) => respond(config.url ?? ''))
const originalAdapter = publicHttp.defaults.adapter

const winners = Array.from({ length: 33 }, (_, i) => ({
  position: i + 1,
  name: `Persona${i + 1}`,
  lastname: 'Ruiz',
  score: 250 - i,
  prize: fx.prize,
}))
const draw = { draw: { ...fx.latestDraw.draw, winners } }
const noDraw: MockReply = {
  status: 404,
  data: { error: { code: 'NO_DRAW', message: 'El sorteo aún no se realiza' } },
}

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))

const click = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await wait(10)
}

const renderDisplay = () =>
  render(
    <QueryClientProvider client={createQueryClient({ retryDelay: 0 })}>
      <DisplayScreen />
    </QueryClientProvider>,
  )

const goToFinished = async () => {
  renderDisplay()
  await click('Comenzar')
  await click('Comenzar ronda')
  await click('Terminar ronda')
}

// jsdom no aplica el CSS: en el navegador `invisible` las oculta también a los lectores.
const visibleRows = () =>
  screen.queryAllByRole('listitem').filter((row) => !row.classList.contains('invisible'))

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  publicHttp.defaults.adapter = mock.adapter
  mock.requests.length = 0
  respond = () => ({ status: 200, data: fx.publicStats })
})

afterEach(() => {
  publicHttp.defaults.adapter = originalAdapter
  onlineManager.setOnline(true)
})

describe('welcome and QR', () => {
  it('opens on the welcome screen with the idle piñata', () => {
    renderDisplay()

    expect(screen.getByRole('heading', { name: /piñata\s*digital/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Piñata' })).toHaveAttribute('data-stage', 'intact')
  })

  it.each(['Comenzar', 'Registro por QR'])('goes to the QR with "%s"', async (name) => {
    renderDisplay()

    await click(name)

    expect(screen.getByTestId('qr')).toHaveAttribute('data-value', 'http://app.test')
  })

  it('explains that the prizes go to the best scores', async () => {
    renderDisplay()
    await click('Comenzar')

    const main = screen.getByRole('main')

    expect(main).toHaveTextContent(/mejores puntuaciones/i)
    expect(main).not.toHaveTextContent(/sorteo/i)
  })

  it('goes back to the welcome screen', async () => {
    renderDisplay()
    await click('Comenzar')

    await click('Volver')

    expect(screen.getByRole('button', { name: 'Comenzar' })).toBeInTheDocument()
  })
})

describe('live', () => {
  const goToLive = async () => {
    renderDisplay()
    await click('Comenzar')
    await click('Comenzar ronda')
  }

  it('polls the participant counter every 5 s', async () => {
    let registered = 41
    respond = () => ({ status: 200, data: { ...fx.publicStats, registered } })
    await goToLive()
    expect(screen.getByTestId('participants')).toHaveTextContent('41')

    registered = 57
    await wait(PUBLIC_STATS_POLL_MS)

    expect(screen.getByTestId('participants')).toHaveTextContent('57')
    expect(screen.getByRole('main')).toHaveTextContent('40 ya terminaron')
  })

  it('says so when the counter cannot be loaded', async () => {
    respond = () => ({ status: 500 })

    await goToLive()
    await wait(100)

    expect(screen.getByTestId('participants')).toHaveTextContent('—')
    expect(screen.getByRole('status')).toHaveTextContent('Reintentando')
  })

  it('warns instead of silently pausing when the projector goes offline', async () => {
    await goToLive()
    onlineManager.setOnline(false)
    respond = () => ({ status: 500 })

    await wait(PUBLIC_STATS_POLL_MS + 100)

    expect(screen.getByRole('status')).toHaveTextContent('Reintentando')
    expect(screen.getByTestId('participants')).toHaveTextContent('41')
  })

  it('uses the singular for a single participant', async () => {
    respond = () => ({ status: 200, data: { ...fx.publicStats, registered: 1, finished: 1 } })

    await goToLive()

    expect(screen.getByRole('main')).toHaveTextContent(/1participante(?!s)/)
    expect(screen.getByRole('main')).toHaveTextContent('1 ya terminó')
  })

  it('can return to the QR for latecomers', async () => {
    await goToLive()

    await click('Volver al QR')

    expect(screen.getByTestId('qr')).toBeInTheDocument()
  })
})

describe('finished', () => {
  const runCalls = () => mock.requests.filter((config) => config.url === '/draw/run')
  const noPublicDraw: MockReply = {
    status: 403,
    data: { error: { code: 'PUBLIC_DRAW_DISABLED', message: 'servidor' } },
  }

  it('draws from "Conocer resultados" when there is no draw yet, without asking for anything', async () => {
    await goToFinished()
    respond = (url) => (url === '/draw/run' ? { status: 201, data: draw } : noDraw)

    await click('Conocer resultados')

    expect(screen.getByRole('heading', { name: 'Resultados' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/contraseña/i)).not.toBeInTheDocument()
    expect(runCalls().map((config) => config.method)).toEqual(['post'])
    expect(mock.requests.some((config) => config.url?.startsWith('/admin'))).toBe(false)
  })

  it('shows the existing draw when it was already made', async () => {
    await goToFinished()
    respond = (url) => (url === '/draw/run' ? { status: 200, data: draw } : noDraw)

    await click('Conocer resultados')

    expect(screen.getByRole('heading', { name: 'Resultados' })).toBeInTheDocument()
  })

  it('falls back to reading the latest draw when the server switched the public draw off', async () => {
    await goToFinished()
    respond = (url) => (url === '/draw/run' ? noPublicDraw : { status: 200, data: draw })

    await click('Conocer resultados')

    expect(screen.getByRole('heading', { name: 'Resultados' })).toBeInTheDocument()
  })

  it('toasts and stays when the draw is switched off and nobody has drawn yet', async () => {
    await goToFinished()
    respond = (url) => (url === '/draw/run' ? noPublicDraw : noDraw)

    await click('Conocer resultados')

    expect(toast).toHaveBeenCalledWith('El sorteo aún no se realiza', expect.anything())
    expect(screen.getByRole('heading', { name: 'Terminó la ronda' })).toBeInTheDocument()
  })

  it.each([
    ['NO_ELIGIBLE', /nadie elegible/i],
    ['NO_PRIZES', /no hay premios activos/i],
  ])('explains %s and stays on the screen', async (code, copy) => {
    await goToFinished()
    respond = () => ({ status: 422, data: { error: { code, message: 'servidor' } } })

    await click('Conocer resultados')

    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(copy), expect.anything())
    expect(screen.getByRole('button', { name: 'Conocer resultados' })).toBeEnabled()
  })

  it('removes the "no draw" toast once the results show up', async () => {
    await goToFinished()
    respond = () => ({ status: 200, data: draw })

    await click('Conocer resultados')

    expect(toast.dismiss).toHaveBeenCalledWith('display-draw')
  })

  it('shows other failures as errors', async () => {
    await goToFinished()
    respond = () => ({ status: 500 })

    await click('Conocer resultados')
    await wait(100)

    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/servidor/i), expect.anything())
    expect(screen.getByRole('button', { name: 'Conocer resultados' })).toBeEnabled()
  })

  it('goes back to the live screen', async () => {
    await goToFinished()

    await click('Volver')

    expect(screen.getByTestId('participants')).toBeInTheDocument()
  })
})

describe('results', () => {
  const goToResults = async () => {
    await goToFinished()
    respond = () => ({ status: 200, data: draw })
    await click('Conocer resultados')
  }

  it('reveals 12 winners one by one, starting by the lowest score', async () => {
    await goToResults()
    expect(visibleRows().length).toBeLessThan(2)

    await wait(REVEAL_STEP_MS * 2)
    expect(visibleRows().length).toBeLessThan(4)

    for (let i = 0; i < 12; i += 1) await wait(REVEAL_STEP_MS)
    expect(visibleRows()).toHaveLength(12)
    const first = visibleRows()[0] as HTMLElement
    expect(within(first).getByText('33')).toBeInTheDocument()
    expect(within(first).getByText('Persona33 Ruiz')).toBeInTheDocument()
    expect(within(first).getByText('218')).toBeInTheDocument()
    expect(within(first).getByText(fx.prize.hotel)).toBeInTheDocument()
  })

  it('labels the four columns in order', async () => {
    await goToResults()

    expect(screen.getByRole('main')).toHaveTextContent('PosiciónNombrePuntuaciónPremio')
    expect(screen.getByText(/de menor a mayor puntuación/i)).toBeInTheDocument()
  })

  it('walks through the 3 pages up to the first place', async () => {
    await goToResults()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()

    for (let i = 0; i < 5; i += 1) await click('Siguiente')

    expect(screen.getByText(/página 3 de 3/i)).toBeInTheDocument()
    expect(visibleRows()).toHaveLength(9)
    const last = visibleRows().at(-1) as HTMLElement
    expect(within(last).getByText('Persona1 Ruiz')).toBeInTheDocument()
    expect(within(last).getByText('250')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
  })

  it('follows the arrow and presenter keys', async () => {
    await goToResults()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'PageDown' })
    expect(screen.getByText(/página 2 de 3/i)).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByText(/página 1 de 3/i)).toBeInTheDocument()
  })

  it('marks the screen as a rehearsal when the draw is simulated', async () => {
    await goToFinished()
    respond = () => ({ status: 200, data: { draw: { ...draw.draw, rehearsal: true } } })
    await click('Conocer resultados')

    expect(screen.getByText(/ensayo · no es el sorteo real/i)).toBeInTheDocument()
  })

  it('shows no rehearsal mark on the real draw', async () => {
    await goToResults()

    expect(screen.queryByText(/ensayo/i)).not.toBeInTheDocument()
  })

  it('returns to the welcome screen', async () => {
    await goToResults()

    await click('Volver al inicio')

    expect(screen.getByRole('button', { name: 'Comenzar' })).toBeInTheDocument()
  })
})
