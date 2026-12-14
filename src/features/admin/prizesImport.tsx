import { useImportPrizes } from '@/lib/api/hooks/prizes'
import type { PrizeImportReport } from '@/lib/api/schemas/prizes'
import type { ImportKind } from './ImportDialog'
import { PrizeReportView } from './PrizeReportView'

export const PRIZES_IMPORT: ImportKind<PrizeImportReport> = {
  title: 'Importar premios',
  modeLabels: {
    merge: 'Añadir y actualizar por número (merge)',
    replace: 'Reemplazar la lista (replace)',
  },
  noun: { one: 'premio', many: 'premios' },
  replaceAction: 'Reemplazar los premios',
  useImport: useImportPrizes,
  renderReport: (report) => <PrizeReportView report={report} />,
  // Una fila rechazada borraría su premio (el servidor también lo impide).
  blockReason: (mode, { invalid, duplicates }) =>
    mode === 'replace' && invalid.length + duplicates.length > 0
      ? 'Para reemplazar, corrige primero las filas con errores o repetidas.'
      : undefined,
  errorCopy: {
    INVALID_IMPORT_FILE:
      'No se pudo leer el archivo. Revisa que tenga una columna «hotel» o «descripcion», que no esté vacío y no pase de 10 000 filas.',
    EMPTY_IMPORT: 'El archivo no tiene premios válidos: la lista no se reemplaza.',
  },
}
