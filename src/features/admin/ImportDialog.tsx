import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { Modal } from '@/ui/Modal'
import type { ImportMode, ImportReport } from '@/lib/api/schemas/admin'
import { adminErrorCopy } from './adminErrors'
import { plural } from './format'
import { IMPORT_ACCEPT } from './importFile'
import { ImportReportView } from './ImportReportView'
import { useImportFlow } from './useImportFlow'

const MODES: ReadonlyArray<{ value: ImportMode; label: string }> = [
  { value: 'merge', label: 'Añadir a la lista (merge)' },
  { value: 'replace', label: 'Reemplazar la lista (replace)' },
]

type Flow = ReturnType<typeof useImportFlow>

const ImportForm = ({ flow }: { flow: Flow }) => (
  <>
    <label className='flex flex-col gap-1 text-label'>
      Archivo CSV o XLSX
      <input
        type='file'
        accept={IMPORT_ACCEPT}
        disabled={flow.apply.isPending}
        // Permite volver a elegir el mismo archivo tras corregirlo.
        onClick={(event) => (event.currentTarget.value = '')}
        onChange={(event) => flow.chooseFile(event.target.files?.[0] ?? null)}
        className='text-input file:mr-3 file:cursor-pointer file:rounded-field file:border file:border-line file:bg-rust file:px-3 file:py-2 file:text-pale'
      />
    </label>
    {/* El selector se vacía al reabrirlo: esto dice qué archivo se va a importar. */}
    {flow.fileName && (
      <p className='text-label text-muted wrap-anywhere'>Archivo elegido: {flow.fileName}</p>
    )}
    <fieldset disabled={flow.apply.isPending} className='flex flex-col'>
      <legend className='text-label'>Modo</legend>
      {MODES.map(({ value, label }) => (
        <label key={value} className='flex min-h-11 items-center gap-2 text-input'>
          <input
            type='radio'
            name='import-mode'
            checked={flow.mode === value}
            onChange={() => flow.chooseMode(value)}
            className='accent-gold'
          />
          {label}
        </label>
      ))}
    </fieldset>
  </>
)

const confirmLabel = (mode: ImportMode, report: ImportReport | undefined): string => {
  if (mode === 'replace') return 'Reemplazar la lista'
  return report ? `Importar ${plural(report.validCount, 'correo', 'correos')}` : 'Importar'
}

const Preview = ({ flow }: { flow: Flow }) => {
  const { preview, apply, fileError } = flow
  const error = apply.error ?? preview.error

  return (
    <>
      {fileError && <ErrorText>{fileError}</ErrorText>}
      {error && <ErrorText>{adminErrorCopy(error)}</ErrorText>}
      {preview.isPending && (
        <p role='status' className='text-input text-muted'>
          Revisando el archivo…
        </p>
      )}
      {preview.data && <ImportReportView report={preview.data} />}
    </>
  )
}

export const ImportDialog = ({ onClose }: { onClose: () => void }) => {
  const flow = useImportFlow()
  const { mode, preview, apply } = flow
  if (apply.data) {
    return (
      <Modal key='done' title='Importación completada' onClose={onClose}>
        <div className='mt-3 flex flex-col gap-4'>
          <ImportReportView report={apply.data} />
          <Button onClick={onClose}>Cerrar</Button>
        </div>
      </Modal>
    )
  }

  const isReady = (preview.data?.validCount ?? 0) > 0

  return (
    <Modal key='form' title='Importar lista' onClose={onClose} isBusy={apply.isPending}>
      <div className='mt-3 flex flex-col gap-4'>
        <ImportForm flow={flow} />
        <Preview flow={flow} />
        <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
          <Button variant='secondary' isBlock={false} disabled={apply.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant={mode === 'replace' ? 'danger' : 'primary'}
            isBlock={false}
            disabled={!isReady || apply.isPending}
            onClick={flow.confirm}
          >
            {confirmLabel(mode, preview.data)}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
