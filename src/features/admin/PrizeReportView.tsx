import type { PrizeImportReport } from '@/lib/api/schemas/prizes'
import { plural } from './format'
import { ReportRows } from './ImportReportView'

const REASONS: Readonly<Record<string, string>> = {
  INVALID_RANK: 'número de premio inválido',
  INVALID_NIGHTS: 'noches inválidas',
  EMPTY_PRIZE: 'sin hotel ni descripción',
}

const summary = ({ dryRun, mode, inserted, updated, removed }: PrizeImportReport): string[] => [
  dryRun
    ? plural(inserted, 'premio nuevo', 'premios nuevos')
    : plural(inserted, 'premio añadido', 'premios añadidos'),
  dryRun
    ? plural(updated, 'se actualiza', 'se actualizan')
    : plural(updated, 'actualizado', 'actualizados'),
  ...(mode === 'replace'
    ? [`${dryRun ? 'Se eliminarán' : 'Se eliminaron'} ${plural(removed, 'premio', 'premios')}`]
    : []),
]

export const PrizeReportView = ({ report }: { report: PrizeImportReport }) => (
  <div role='status' className='flex flex-col gap-3'>
    <div>
      <p className='text-label text-gold'>
        Filas válidas: {report.validCount} de {report.totalRows}
      </p>
      <ul className='text-input'>
        {summary(report).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
    <ReportRows
      title='Filas con errores (no se importan)'
      rows={report.invalid.map(
        ({ row, value, reason }) => `Fila ${row}: «${value}» — ${REASONS[reason] ?? reason}`,
      )}
    />
    <ReportRows
      title='Números repetidos en el archivo (cuenta el primero)'
      rows={report.duplicates.map(
        ({ row, rank, firstRow }) => `Fila ${row}: premio ${rank} (igual que la fila ${firstRow})`,
      )}
    />
  </div>
)
