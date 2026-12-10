import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/renderRoute'
import { DoneScreen } from './DoneScreen'

const heading = () => screen.getByRole('heading', { level: 1 })

describe('DoneScreen', () => {
  it('asks to wait for the results', () => {
    renderRoute('/done', <DoneScreen />)

    expect(heading()).toHaveTextContent('Ahora toca esperar')
    expect(screen.getByText(/pantalla principal/i)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('tells a returning player they already played, with a way back', async () => {
    renderRoute('/done', <DoneScreen />, { alreadyPlayed: true })
    expect(heading()).toHaveTextContent('Ya participaste')

    await userEvent.click(screen.getByRole('button', { name: /volver al registro/i }))

    expect(screen.getByText('ruta /')).toBeInTheDocument()
  })
})
