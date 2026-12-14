import type { UseMutationResult } from '@tanstack/react-query'
import { useState } from 'react'
import type { ImportInput, ImportMode } from '@/lib/api/schemas/admin'
import { importFileError } from './importFile'

export type ImportMutation<TReport> = UseMutationResult<TReport, Error, ImportInput>

/** Elegir archivo/modo → preview (dryRun) → importar lo mismo que se previsualizó. */
export const useImportFlow = <TReport>(useImport: () => ImportMutation<TReport>) => {
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<ImportMode>('merge')
  const preview = useImport()
  const apply = useImport()
  const fileError = file ? importFileError(file) : null

  const refreshPreview = (nextFile: File | null, nextMode: ImportMode) => {
    apply.reset()
    if (!nextFile || importFileError(nextFile)) preview.reset()
    else preview.mutate({ file: nextFile, mode: nextMode, dryRun: true })
  }

  return {
    mode,
    fileName: file?.name,
    fileError,
    preview,
    apply,
    chooseFile: (next: File | null) => {
      setFile(next)
      refreshPreview(next, mode)
    },
    chooseMode: (next: ImportMode) => {
      setMode(next)
      refreshPreview(file, next)
    },
    confirm: () => {
      if (file) apply.mutate({ file, mode, dryRun: false })
    },
  }
}
