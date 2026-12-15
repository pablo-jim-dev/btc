import { request } from '../client'
import { isApiError } from '../errors'
import { publicHttp } from '../http'
import {
  latestDrawResponseSchema,
  publicStatsSchema,
  type PublicDraw,
  type PublicStats,
} from '../schemas/draw'
import {
  finishResponseSchema,
  startResponseSchema,
  type FinishInput,
  type FinishResponse,
  type StartInput,
  type StartResponse,
} from '../schemas/participants'

export const startAttempt = (input: StartInput): Promise<StartResponse> =>
  request(publicHttp, startResponseSchema, {
    method: 'post',
    url: '/participants/start',
    data: input,
  })

export const finishAttempt = (input: FinishInput): Promise<FinishResponse> =>
  request(publicHttp, finishResponseSchema, {
    method: 'post',
    url: '/participants/finish',
    data: input,
  })

export const getLatestDraw = async (signal?: AbortSignal): Promise<PublicDraw> => {
  const { draw } = await request(publicHttp, latestDrawResponseSchema, {
    url: '/draw/latest',
    method: 'get',
    signal,
  })
  return draw
}

export const getPublicStats = (signal?: AbortSignal): Promise<PublicStats> =>
  request(publicHttp, publicStatsSchema, { method: 'get', url: '/stats/public', signal })

/**
 * "Conocer resultados": el servidor devuelve el sorteo y, si aún no hay, lo hace (sin contraseña;
 * nunca anula uno existente). Si el servidor tiene desactivado el sorteo público (`PUBLIC_DRAW_DISABLED`)
 * se vuelve a leer el último, como antes.
 */
export const getOrRunDraw = async (): Promise<PublicDraw> => {
  try {
    const { draw } = await request(publicHttp, latestDrawResponseSchema, {
      method: 'post',
      url: '/draw/run',
    })
    return draw
  } catch (error: unknown) {
    if (!isApiError(error, 'PUBLIC_DRAW_DISABLED')) throw error
    return getLatestDraw()
  }
}
