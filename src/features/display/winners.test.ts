import { describe, expect, it } from 'vitest'
import type { PublicWinner } from '@/lib/api/schemas/draw'
import { paginate, toWinnerRow, toWinnerPages, WINNERS_PER_PAGE } from './winners'

const winner = (position: number, prize: Partial<PublicWinner['prize']> = {}): PublicWinner => ({
  position,
  name: 'Ana',
  lastname: 'Ruiz López',
  score: 200 - position,
  prize: { rank: position, hotel: 'Hyatt Mérida', ...prize },
})

describe('toWinnerRow', () => {
  it('shows the full name, the score and the prize hotel', () => {
    expect(toWinnerRow(winner(3))).toEqual({
      position: 3,
      name: 'Ana Ruiz López',
      score: 197,
      detail: 'Hyatt Mérida',
    })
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
  it('counts down from the last place to the first, without mutating the response', () => {
    const winners = [winner(2), winner(1), winner(3)]

    const [page] = toWinnerPages(winners)

    expect(page?.map((row) => row.position)).toEqual([3, 2, 1])
    expect(winners.map((w) => w.position)).toEqual([2, 1, 3])
  })

  it('keeps pages of 12 and leaves the top places on the last one', () => {
    const winners = Array.from({ length: 55 }, (_, i) => winner(i + 1))

    const pages = toWinnerPages(winners)

    expect(pages.map((page) => page.length)).toEqual([12, 12, 12, 12, 7])
    expect(pages[0]?.[0]?.position).toBe(55)
    expect(pages.at(-1)?.map((row) => row.position)).toEqual([7, 6, 5, 4, 3, 2, 1])
  })
})
