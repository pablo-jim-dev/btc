import { describe, expect, it } from 'vitest'
import type { PublicWinner } from '@/lib/api/schemas/draw'
import { paginate, toWinnerRow, toWinnerPages, WINNERS_PER_PAGE } from './winners'

const winner = (position: number, prize: Partial<PublicWinner['prize']> = {}): PublicWinner => ({
  position,
  name: 'Ana',
  lastnameInitial: 'R.',
  prize: { rank: position, hotel: 'Hyatt Mérida', ...prize },
})

describe('toWinnerRow', () => {
  it('shows name plus lastname initial and the prize hotel', () => {
    expect(toWinnerRow(winner(3))).toEqual({ position: 3, name: 'Ana R.', detail: 'Hyatt Mérida' })
  })

  it('cleans the line breaks and extra spaces of the prize list', () => {
    const row = toWinnerRow(winner(1, { hotel: ' GRAND FIESTA\nAMERICANA  CORAL BEACH ' }))

    expect(row.detail).toBe('GRAND FIESTA AMERICANA CORAL BEACH')
  })

  it.each([
    [{ hotel: undefined, cadena: 'HYATT', descripcion: '2 NOCHES' }, 'HYATT'],
    [{ hotel: '  ', cadena: undefined, descripcion: '2 NOCHES' }, '2 NOCHES'],
    [{ hotel: undefined }, undefined],
  ])('falls back when the prize has no hotel (%o)', (prize, detail) => {
    expect(toWinnerRow(winner(1, prize)).detail).toBe(detail)
  })
})

describe('paginate', () => {
  it('splits 33 winners into pages of 12, 12 and 9', () => {
    const items = Array.from({ length: 33 }, (_, i) => i)

    const pages = paginate(items, WINNERS_PER_PAGE)

    expect(pages.map((page) => page.length)).toEqual([12, 12, 9])
    expect(pages.flat()).toEqual(items)
  })

  it('returns no pages when there is nothing to show', () => {
    expect(paginate([], WINNERS_PER_PAGE)).toEqual([])
  })
})

describe('toWinnerPages', () => {
  it('orders by position without mutating the response', () => {
    const winners = [winner(2), winner(1)]

    const [page] = toWinnerPages(winners)

    expect(page?.map((row) => row.position)).toEqual([1, 2])
    expect(winners.map((w) => w.position)).toEqual([2, 1])
  })
})
