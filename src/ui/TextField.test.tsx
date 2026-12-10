import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TextField } from './TextField'

describe('TextField', () => {
  it('associates the label with the input and accepts typing', async () => {
    render(<TextField label='Nombre(s)' name='name' placeholder='Escribe tu nombre' />)

    const input = screen.getByLabelText('Nombre(s)')
    await userEvent.type(input, 'Ana')

    expect(input).toHaveValue('Ana')
    expect(input).toHaveAttribute('name', 'name')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('announces the error and links it to the input', () => {
    render(<TextField label='Correo' error='Correo no válido' />)

    const input = screen.getByLabelText('Correo')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Correo no válido')
    expect(screen.getByRole('alert')).toHaveTextContent('Correo no válido')
  })

  it('keeps the error linked when the caller adds its own description', () => {
    render(
      <>
        <p id='hint'>Usa tu correo del trabajo.</p>
        <TextField label='Correo' error='Correo no válido' aria-describedby='hint' />
      </>,
    )

    expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription(
      'Usa tu correo del trabajo. Correo no válido',
    )
  })

  it('keeps a provided id', () => {
    render(<TextField label='Correo' id='email' />)

    expect(screen.getByLabelText('Correo')).toHaveAttribute('id', 'email')
  })
})
