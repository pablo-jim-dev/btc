import { request } from '../client'
import { adminHttp } from '../http'
import {
  rehearsalClearSchema,
  rehearsalStartSchema,
  rehearsalStatusSchema,
  type RehearsalClear,
  type RehearsalStart,
  type RehearsalStatus,
} from '../schemas/rehearsal'

export const getRehearsal = (signal?: AbortSignal): Promise<RehearsalStatus> =>
  request(adminHttp, rehearsalStatusSchema, { method: 'get', url: '/admin/rehearsal', signal })

/** Sin `count` el servidor simula una jugada por premio activo. */
export const startRehearsal = (count?: number): Promise<RehearsalStart> =>
  request(adminHttp, rehearsalStartSchema, {
    method: 'post',
    url: '/admin/rehearsal',
    data: count === undefined ? {} : { count },
  })

export const clearRehearsal = (): Promise<RehearsalClear> =>
  request(adminHttp, rehearsalClearSchema, { method: 'delete', url: '/admin/rehearsal' })
