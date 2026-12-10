import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pinata } from './Pinata'

const animate = vi.fn()

const stubAnimate = () => {
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate })
}

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'animate')
  animate.mockClear()
})

const stage = () => screen.getByRole('img').getAttribute('data-stage')

describe('Pinata', () => {
  it.each([
    [0, 'intact'],
    [0.2, 'light'],
    [0.5, 'medium'],
    [1, 'heavy'],
  ])('shows damage %d as %s', (damage, expected) => {
    render(<Pinata damage={damage} hitSignal={0} broken={false} />)

    expect(stage()).toBe(expected)
  })

  it('breaks only when told to, whatever the damage', () => {
    render(<Pinata damage={0} hitSignal={0} broken />)

    expect(stage()).toBe('broken')
    expect(screen.getByRole('img', { name: 'Piñata rota' })).toBeInTheDocument()
  })

  it('preloads every stage and shows one', () => {
    const { container } = render(<Pinata damage={0} hitSignal={0} broken={false} />)
    const images = [...container.querySelectorAll('img')]

    expect(images).toHaveLength(5)
    expect(images.filter((img) => !img.classList.contains('opacity-0'))).toHaveLength(1)
  })

  it('shakes on every new hit, not on the first render', () => {
    stubAnimate()
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)
    expect(animate).not.toHaveBeenCalled()

    rerender(<Pinata damage={0.1} hitSignal={1} broken={false} />)
    rerender(<Pinata damage={0.1} hitSignal={1} broken={false} />)
    rerender(<Pinata damage={0.1} hitSignal={2} broken={false} />)

    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('works in browsers without the Web Animations API', () => {
    const { rerender } = render(<Pinata damage={0} hitSignal={0} broken={false} />)

    expect(() => rerender(<Pinata damage={0} hitSignal={1} broken={false} />)).not.toThrow()
  })
})
