import { env } from '@/config/env'
import { adminSession } from './adminSession'
import { createHttpClient } from './client'

export const publicHttp = createHttpClient({ baseURL: env.apiUrl })

export const adminHttp = createHttpClient({
  baseURL: env.apiUrl,
  getToken: adminSession.getToken,
  onUnauthorized: adminSession.clearIfCurrent,
})
