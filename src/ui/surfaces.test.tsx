import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Card } from './Card'
import { HeroImage } from './HeroImage'
import { RankRow } from './RankRow'

describe('Card', () => {
  it('renders its content on the rust surface', () => {
    render(<Card className='mt-4'>Agita tu celular</Card>)

    expect(screen.getByText('Agita tu celular')).toHaveClass('bg-rust', 'rounded-card', 'mt-4')
  })
})

describe('RankRow', () => {
  it('pads the position and shows name, score and detail', () => {
    render(
      <ol>
        <RankRow position={3} name='Ana Ruiz' score={187} detail='Hyatt Mérida' />
      </ol>,
    )

    expect(screen.getByRole('listitem')).toHaveTextContent('03Ana Ruiz187Hyatt Mérida')
  })

  it('works without detail', () => {
    render(
      <ol>
        <RankRow position={33} name='Luis Pérez' score={41} />
      </ol>,
    )

    expect(screen.getByRole('listitem')).toHaveTextContent('33Luis Pérez41')
  })
})

describe('HeroImage', () => {
  it('offers AVIF and WebP at several widths', () => {
    const { container } = render(<HeroImage alt='Boots and Country' />)

    const sources = [...container.querySelectorAll('source')]

    expect(sources.map((s) => s.type)).toEqual(['image/avif', 'image/webp'])
    for (const source of sources) {
      expect(source.getAttribute('srcset')).toMatch(/768w.*1280w.*1920w.*2720w/s)
      expect(source.getAttribute('sizes')).toBe('100vw')
    }
    expect(screen.getByRole('img', { name: 'Boots and Country' })).toHaveAttribute('width', '2720')
  })
})
