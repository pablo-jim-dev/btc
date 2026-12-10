import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('is a non-submitting primary button by default', () => {
    render(<Button>Comenzar</Button>)

    const button = screen.getByRole('button', { name: 'Comenzar' })

    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveAttribute('data-variant', 'primary')
    expect(button).toHaveClass('bg-gold', 'text-ink', 'w-full')
  })

  it.each([
    ['secondary', 'bg-rust'],
    ['text', 'text-gold'],
  ] as const)('applies the %s style', (variant, className) => {
    render(<Button variant={variant}>Volver</Button>)

    expect(screen.getByRole('button')).toHaveClass(className)
  })

  it('ignores clicks and takes the disabled style', async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Enviando
      </Button>,
    )

    await userEvent.click(screen.getByRole('button'))

    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('button')).toHaveClass('disabled:bg-rust', 'disabled:text-muted')
  })

  it('forwards native props and lets callers size it', async () => {
    const onClick = vi.fn()
    render(
      <Button type='submit' isBlock={false} className='px-16' onClick={onClick}>
        Continuar
      </Button>,
    )

    await userEvent.click(screen.getByRole('button'))

    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit')
    expect(screen.getByRole('button')).toHaveClass('px-16')
    expect(screen.getByRole('button')).not.toHaveClass('w-full')
  })
})
