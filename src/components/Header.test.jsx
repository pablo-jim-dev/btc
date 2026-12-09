import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Header from './Header'

describe('Header', () => {
  it('renders the logo', () => {
    render(<Header />)

    expect(screen.getByAltText('logo')).toBeInTheDocument()
  })

  it('does not trigger any destructive action when the logo is clicked', () => {
    // Arrange
    render(<Header />)

    // Act
    fireEvent.click(screen.getByAltText('logo'))

    // Assert: no confirmation toast / delete flow is rendered
    expect(screen.queryByText(/reiniciar actividad/i)).not.toBeInTheDocument()
  })
})
