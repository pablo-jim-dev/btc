import type { AxiosInstance } from 'axios'
import { clientError } from './errors'

export interface DownloadedFile {
  blob: Blob
  filename: string
}

const ENCODED_NAME = /filename\*\s*=\s*UTF-8''([^;]+)/i
const PLAIN_NAME = /filename\s*=\s*(?:"([^"]*)"|([^;]+))/i

const decode = (value: string): string | undefined => {
  try {
    return decodeURIComponent(value.trim())
  } catch {
    return undefined // percent-encoding roto: se usa el `filename` simple
  }
}

/** Solo el nombre final: nunca rutas ni nombres hechos de puntos. */
const toSafeName = (name: string | undefined): string | undefined => {
  const base = name?.split(/[/\\]/).pop()?.trim()
  return base && !/^\.+$/.test(base) ? base : undefined
}

export const filenameFromDisposition = (header: string | undefined, fallback: string): string => {
  const encoded = header?.match(ENCODED_NAME)?.[1]
  const plain = header?.match(PLAIN_NAME)
  return (
    toSafeName(encoded ? decode(encoded) : undefined) ??
    toSafeName(plain?.[1] ?? plain?.[2]) ??
    fallback
  )
}

export const fetchDownload = async (
  client: AxiosInstance,
  url: string,
  fallbackName: string,
): Promise<DownloadedFile> => {
  const response = await client.get<unknown>(url, { responseType: 'blob' })
  if (!(response.data instanceof Blob)) {
    throw clientError('INVALID_RESPONSE', { status: response.status })
  }
  const header: unknown = response.headers['content-disposition']
  return {
    blob: response.data,
    filename: filenameFromDisposition(
      typeof header === 'string' ? header : undefined,
      fallbackName,
    ),
  }
}

/** Dispara la descarga en el navegador. */
export const saveFile = ({ blob, filename }: DownloadedFile): void => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // Diferido: algunos navegadores empiezan la descarga después del click.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
