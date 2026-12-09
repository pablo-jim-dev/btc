import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from '../api/axios'
import Header from './Header'

vi.mock('../api/axios', () => ({
  default: { delete: vi.fn(), post: vi.fn(), get: vi.fn() },
}))

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() }),
}))

const renderHeader = () =>
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>,
  )

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the logo', () => {
    renderHeader()

    expect(screen.getByAltText('logo')).toBeInTheDocument()
  })

  it('does not start a reset flow or call the API when the logo is clicked', () => {
    // Arrange
    renderHeader()

    // Act
    fireEvent.click(screen.getByAltText('logo'))

    // Assert
    expect(toast).not.toHaveBeenCalled()
    expect(axios.delete).not.toHaveBeenCalled()
  })
})
