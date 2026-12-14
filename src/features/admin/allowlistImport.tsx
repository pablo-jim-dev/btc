import { useImportAllowlist } from '@/lib/api/hooks/admin'
import type { ImportReport } from '@/lib/api/schemas/admin'
import type { ImportKind } from './ImportDialog'
import { ImportReportView } from './ImportReportView'

export const ALLOWLIST_IMPORT: ImportKind<ImportReport> = {
  title: 'Importar lista',
  modeLabels: {
    merge: 'Añadir a la lista (merge)',
    replace: 'Reemplazar la lista (replace)',
  },
  noun: { one: 'correo', many: 'correos' },
  replaceAction: 'Reemplazar la lista',
  useImport: useImportAllowlist,
  renderReport: (report) => <ImportReportView report={report} />,
}
