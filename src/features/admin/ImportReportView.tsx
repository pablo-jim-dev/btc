import type { ImportReport } from '@/lib/api/schemas/admin'
import { plural } from './format'

/** Con un archivo muy roto bastan las primeras filas para saber qué corregir. */
const MAX_LISTED = 50

const summary = ({ dryRun, mode, inserted, alreadyPresent, removed }: ImportReport) => [
  dryRun
    ? plural(inserted, 'correo nuevo', 'correos nuevos')
    : plural(inserted, 'correo añadido', 'correos añadidos'),
  plural(alreadyPresent, 'ya estaba en la lista', 'ya estaban en la lista'),
  ...(mode === 'replace'
    ? [`${dryRun ? 'Se eliminarán' : 'Se eliminaron'} ${removed} de la lista`]
    : []),
]

export const ReportRows = ({ title, rows }: { title: string; rows: string[] }) => {
  if (rows.length === 0) return null
  const hidden = rows.length - MAX_LISTED

  return (
    <div>
      <p className='text-label text-red'>
        {title} ({rows.length})
      </p>
      <ul className='max-h-32 overflow-y-auto text-input text-muted wrap-anywhere'>
        {rows.slice(0, MAX_LISTED).map((row) => (
          <li key={row}>{row}</li>
        ))}
        {hidden > 0 && <li>…y {hidden} más</li>}
      </ul>
    </div>
  )
}

export const ImportReportView = ({ report }: { report: ImportReport }) => (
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
      title='Correos inválidos (no se importan)'
      rows={report.invalid.map(({ row, value }) => `Fila ${row}: «${value}»`)}
    />
    <ReportRows
      title='Repetidos en el archivo (cuentan una vez)'
      rows={report.duplicates.map(
        ({ row, email, firstRow }) => `Fila ${row}: ${email} (igual que la fila ${firstRow})`,
      )}
    />
  </div>
)
