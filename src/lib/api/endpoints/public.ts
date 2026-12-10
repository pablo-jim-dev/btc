import { request } from '../client'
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
