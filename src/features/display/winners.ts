import type { Prize, PublicWinner } from '@/lib/api/schemas/draw'

export const WINNERS_PER_PAGE = 12

export interface WinnerRow {
  position: number
  name: string
  score: number
  detail: string | undefined
}

/** La lista de premios trae saltos de línea y espacios de sobra. */
const clean = (value: string | undefined): string | undefined =>
  value?.replace(/\s+/g, ' ').trim() || undefined

const prizeLabel = ({ hotel, cadena, descripcion }: Prize): string | undefined =>
  clean(hotel) ?? clean(cadena) ?? clean(descripcion)

export const toWinnerRow = ({
  position,
  name,
  lastname,
  score,
  prize,
}: PublicWinner): WinnerRow => ({
  position,
  name: clean(`${name} ${lastname}`) ?? '',
  score,
  detail: prizeLabel(prize),
})

export const paginate = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, page) =>
    items.slice(page * size, (page + 1) * size),
  )

/** Cuenta regresiva: del último puesto al primero, así el premio mayor se revela al final. */
export const toWinnerPages = (winners: readonly PublicWinner[]): WinnerRow[][] =>
  paginate([...winners].sort((a, b) => b.position - a.position).map(toWinnerRow), WINNERS_PER_PAGE)
