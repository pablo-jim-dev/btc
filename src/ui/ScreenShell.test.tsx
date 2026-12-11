import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ScreenShell } from './ScreenShell'

describe('ScreenShell', () => {
  it('shows logo, eyebrow, content and footer on mobile', () => {
    render(
      <ScreenShell eyebrow='Registro'>
        <p>Contenido</p>
      </ScreenShell>,
    )

    expect(screen.getByRole('img', { name: /boots & country/i })).toBeInTheDocument()
    expect(screen.getByText('Registro')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Contenido')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('BTC / Boots & Country')
  })

  it.each(['mobile', 'desktop'] as const)(
    'clips horizontal overflow so a rotating piñata cannot widen the page (%s)',
    (layout) => {
      const { container } = render(
        <ScreenShell layout={layout} eyebrow='Juego'>
          <p>Contenido</p>
        </ScreenShell>,
      )

      expect(container.firstElementChild).toHaveClass('overflow-x-clip')
    },
  )

  it('shows the section in the header and footer on desktop', () => {
    render(
      <ScreenShell layout='desktop' eyebrow='Ganadores' footerNote='Tabla de ganadores'>
        <p>Lista</p>
      </ScreenShell>,
    )

    expect(screen.getByRole('banner')).toHaveTextContent('BTC / Fiesta de fin de año')
    expect(screen.getByRole('banner')).toHaveTextContent('Ganadores')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Tabla de ganadores')
  })

  it('does not turn the logo into a hidden action (no reset on click)', async () => {
    // Regresión de 1.0: el logo borraba los datos del evento con la contraseña del bundle.
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const send = vi.spyOn(XMLHttpRequest.prototype, 'send')
    render(<ScreenShell>x</ScreenShell>)
    const logo = screen.getByRole('img', { name: /boots & country/i })

    await userEvent.click(logo)

    expect(logo.closest('a, button')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })
})
