import { useState } from 'react'
import { useImportAllowlist } from '@/lib/api/hooks/admin'
import type { ImportMode } from '@/lib/api/schemas/admin'
import { importFileError } from './importFile'

/** Elegir archivo/modo → preview (dryRun) → importar lo mismo que se previsualizó. */
export const useImportFlow = () => {
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<ImportMode>('merge')
  const preview = useImportAllowlist()
  const apply = useImportAllowlist()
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
