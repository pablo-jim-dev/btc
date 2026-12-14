import type { ReactNode } from 'react'
import { Button } from '@/ui/Button'
import { ErrorText } from '@/ui/ErrorText'
import { Modal } from '@/ui/Modal'
import type { ImportMode } from '@/lib/api/schemas/admin'
import { adminErrorCopy } from './adminErrors'
import { plural } from './format'
import { IMPORT_ACCEPT } from './importFile'
import { useImportFlow, type ImportMutation } from './useImportFlow'

/** Lo que cambia entre importar correos y importar premios. */
export interface ImportKind<TReport> {
  title: string
  modeLabels: Readonly<Record<ImportMode, string>>
  noun: { one: string; many: string }
  replaceAction: string
  useImport: () => ImportMutation<TReport>
  renderReport: (report: TReport) => ReactNode
  errorCopy?: Readonly<Record<string, string>>
  /** Motivo para no dejar importar este preview en ese modo. */
  blockReason?: (mode: ImportMode, report: TReport) => string | undefined
}

const MODES: readonly ImportMode[] = ['merge', 'replace']

type Flow<TReport> = ReturnType<typeof useImportFlow<TReport>>

interface PartProps<TReport> {
  kind: ImportKind<TReport>
  flow: Flow<TReport>
}

const ImportForm = <TReport,>({ kind, flow }: PartProps<TReport>) => (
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
      {MODES.map((value) => (
        <label key={value} className='flex min-h-11 items-center gap-2 text-input'>
          <input
            type='radio'
            name='import-mode'
            checked={flow.mode === value}
            onChange={() => flow.chooseMode(value)}
            className='accent-gold'
          />
          {kind.modeLabels[value]}
        </label>
      ))}
    </fieldset>
  </>
)

const confirmLabel = <TReport extends { validCount: number }>(
  kind: ImportKind<TReport>,
  mode: ImportMode,
  report: TReport | undefined,
): string => {
  if (mode === 'replace') return kind.replaceAction
  return report
    ? `Importar ${plural(report.validCount, kind.noun.one, kind.noun.many)}`
    : 'Importar'
}

const Preview = <TReport,>({ kind, flow }: PartProps<TReport>) => {
  const { preview, apply, fileError } = flow
  const error = apply.error ?? preview.error

  return (
    <>
      {fileError && <ErrorText>{fileError}</ErrorText>}
      {error && <ErrorText>{adminErrorCopy(error, kind.errorCopy)}</ErrorText>}
      {preview.isPending && (
        <p role='status' className='text-input text-muted'>
          Revisando el archivo…
        </p>
      )}
      {preview.data && kind.renderReport(preview.data)}
    </>
  )
}

interface ImportDialogProps<TReport> {
  kind: ImportKind<TReport>
  onClose: () => void
}

export const ImportDialog = <TReport extends { validCount: number }>({
  kind,
  onClose,
}: ImportDialogProps<TReport>) => {
  const flow = useImportFlow(kind.useImport)
  const { mode, preview, apply } = flow
  if (apply.data) {
    return (
      <Modal key='done' title='Importación completada' onClose={onClose}>
        <div className='mt-3 flex flex-col gap-4'>
          {kind.renderReport(apply.data)}
          <Button onClick={onClose}>Cerrar</Button>
        </div>
      </Modal>
    )
  }

  const blocked = preview.data && kind.blockReason?.(mode, preview.data)
  const isReady = (preview.data?.validCount ?? 0) > 0 && !blocked

  return (
    <Modal key='form' title={kind.title} onClose={onClose} isBusy={apply.isPending}>
      <div className='mt-3 flex flex-col gap-4'>
        <ImportForm kind={kind} flow={flow} />
        <Preview kind={kind} flow={flow} />
        {blocked && <ErrorText>{blocked}</ErrorText>}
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
            {confirmLabel(kind, mode, preview.data)}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
