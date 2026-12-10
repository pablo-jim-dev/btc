import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'

export interface MockReply {
  status: number
  data?: unknown
  headers?: Record<string, string>
}

export type MockHandler = (config: InternalAxiosRequestConfig) => MockReply | Promise<MockReply>

/** Adaptador de axios en memoria: registra las peticiones y responde lo que diga `handler`. */
export const mockAdapter = (handler: MockHandler) => {
  const requests: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config)
    const { status, data, headers = {} } = await handler(config)
    const response = {
      status,
      data,
      headers: new AxiosHeaders(headers),
      statusText: String(status),
      config,
    }
    if (config.validateStatus?.(status) ?? true) return response
    throw new AxiosError('Request failed', AxiosError.ERR_BAD_REQUEST, config, null, response)
  }
  return { adapter, requests }
}
