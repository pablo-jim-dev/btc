import { z } from 'zod'
import { request } from '../client'
import { fetchDownload, type DownloadedFile } from '../download'
import { adminHttp, publicHttp } from '../http'
import {
  adminDrawResponseSchema,
  adminStatsSchema,
  allowedEmailSchema,
  allowlistPageSchema,
  importReportSchema,
  loginResponseSchema,
  participantsPageSchema,
  resetResponseSchema,
  type AdminDraw,
  type AdminStats,
  type AllowedEmail,
  type AllowlistPage,
  type ImportInput,
  type ImportReport,
  type LoginResponse,
  type PageParams,
  type ParticipantsPage,
  type ParticipantsParams,
  type ResetResponse,
} from '../schemas/admin'

/** Sin cliente admin: la contraseña viaja solo aquí y un 401 no afecta a ninguna sesión. */
export const login = (password: string): Promise<LoginResponse> =>
  request(publicHttp, loginResponseSchema, {
    method: 'post',
    url: '/admin/login',
    data: { password },
  })

export const getAdminStats = (signal?: AbortSignal): Promise<AdminStats> =>
  request(adminHttp, adminStatsSchema, { method: 'get', url: '/admin/stats', signal })

export const listAllowlist = (params: PageParams, signal?: AbortSignal): Promise<AllowlistPage> =>
  request(adminHttp, allowlistPageSchema, {
    method: 'get',
    url: '/admin/allowlist',
    params,
    signal,
  })

export const addAllowed = (input: { email: string; name?: string }): Promise<AllowedEmail> =>
  request(adminHttp, allowedEmailSchema, {
    method: 'post',
    url: '/admin/allowlist',
    data: input,
  })

export const removeAllowed = async (email: string): Promise<void> => {
  await request(adminHttp, z.unknown(), {
    method: 'delete',
    url: `/admin/allowlist/${encodeURIComponent(email)}`,
  })
}

export const importAllowlist = ({ file, mode, dryRun }: ImportInput): Promise<ImportReport> => {
  const form = new FormData()
  form.append('file', file)
  return request(adminHttp, importReportSchema, {
    method: 'post',
    url: '/admin/allowlist/import',
    params: { mode, dryRun },
    data: form,
  })
}

export const downloadTemplate = (): Promise<DownloadedFile> =>
  fetchDownload(adminHttp, '/admin/allowlist/template.xlsx', 'plantilla-lista-permitida.xlsx')

export const listParticipants = (
  params: ParticipantsParams,
  signal?: AbortSignal,
): Promise<ParticipantsPage> =>
  request(adminHttp, participantsPageSchema, {
    method: 'get',
    url: '/admin/participants',
    params,
    signal,
  })

export const getAdminDraw = async (signal?: AbortSignal): Promise<AdminDraw> => {
  const { draw } = await request(adminHttp, adminDrawResponseSchema, {
    method: 'get',
    url: '/admin/draw',
    signal,
  })
  return draw
}

export const runDraw = async (input: { confirm: boolean }): Promise<AdminDraw> => {
  const { draw } = await request(adminHttp, adminDrawResponseSchema, {
    method: 'post',
    url: '/admin/draw',
    data: input,
  })
  return draw
}

export const exportDraw = (): Promise<DownloadedFile> =>
  fetchDownload(adminHttp, '/admin/draw/export.xlsx', 'ganadores.xlsx')

/** Copia de seguridad: todos los participantes del evento + la lista permitida. */
export const exportParticipants = (): Promise<DownloadedFile> =>
  fetchDownload(adminHttp, '/admin/participants/export.xlsx', 'participantes.xlsx')

export const resetEvent = (confirm: string): Promise<ResetResponse> =>
  request(adminHttp, resetResponseSchema, {
    method: 'delete',
    url: '/admin/event/participants',
    data: { confirm },
  })
