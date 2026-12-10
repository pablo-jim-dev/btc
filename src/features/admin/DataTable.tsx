import type { ReactNode } from 'react'
import { cn } from '@/ui/cn'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  /** La columna de botones no necesita cabecera visible ni etiqueta en móvil. */
  isAction?: boolean
}

interface DataTableProps<T> {
  label: string
  columns: ReadonlyArray<Column<T>>
  rows: readonly T[]
  rowKey: (row: T) => string
}

/** Tabla en pantallas anchas; en móvil cada fila es una tarjeta con etiquetas. */
export const DataTable = <T,>({ label, columns, rows, rowKey }: DataTableProps<T>) => (
  // Un correo muy largo desplaza la tabla en vez de partirse a media palabra.
  <div className='overflow-x-auto'>
    <table aria-label={label} className='w-full border-collapse text-left text-input max-md:block'>
      <thead className='max-md:sr-only'>
        <tr>
          {columns.map((column) => (
            <th
              key={column.header}
              className='border-b border-line px-3 py-2 font-condensed text-eyebrow text-gold uppercase'
            >
              <span className={cn(column.isAction && 'sr-only')}>{column.header}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody className='max-md:flex max-md:flex-col max-md:gap-2'>
        {rows.map((row) => (
          <tr
            key={rowKey(row)}
            className='border-b border-line max-md:block max-md:rounded-row max-md:border max-md:bg-rust max-md:p-3'
          >
            {columns.map((column) => (
              <td
                key={column.header}
                data-label={column.header}
                className={cn(
                  'px-3 py-2 max-md:wrap-anywhere max-md:flex max-md:justify-between max-md:gap-3 max-md:px-0 max-md:py-1',
                  column.isAction
                    ? 'text-right max-md:justify-end'
                    : 'max-md:before:shrink-0 max-md:before:text-muted max-md:before:content-[attr(data-label)]',
                )}
              >
                {column.cell(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)
