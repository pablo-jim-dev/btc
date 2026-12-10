/** Mismos límites que la API (docs/API.md): así no se sube algo que va a rechazar. */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024
export const IMPORT_ACCEPT = '.csv,.xlsx'

const EXTENSION = /\.(csv|xlsx)$/i

export const importFileError = (file: File): string | null => {
  if (!EXTENSION.test(file.name)) return 'Solo se aceptan archivos .csv o .xlsx.'
  if (file.size > MAX_IMPORT_BYTES) return 'El archivo supera los 2 MB.'
  return null
}
