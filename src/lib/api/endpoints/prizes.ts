import { z } from 'zod'
import { request } from '../client'
import { fetchDownload, type DownloadedFile } from '../download'
import { adminHttp } from '../http'
import type { ImportInput, PageParams } from '../schemas/admin'
import {
  prizeImportReportSchema,
  prizesPageSchema,
  type PrizeImportReport,
  type PrizesPage,
} from '../schemas/prizes'

export const listPrizes = (params: PageParams, signal?: AbortSignal): Promise<PrizesPage> =>
  request(adminHttp, prizesPageSchema, { method: 'get', url: '/admin/prizes', params, signal })

export const removePrize = async (rank: number): Promise<void> => {
  await request(adminHttp, z.unknown(), { method: 'delete', url: `/admin/prizes/${rank}` })
}

export const importPrizes = ({ file, mode, dryRun }: ImportInput): Promise<PrizeImportReport> => {
  const form = new FormData()
  form.append('file', file)
  return request(adminHttp, prizeImportReportSchema, {
    method: 'post',
    url: '/admin/prizes/import',
    params: { mode, dryRun },
    data: form,
  })
}

/** Los premios actuales en el formato del import (vacío = plantilla). */
export const exportPrizes = (): Promise<DownloadedFile> =>
  fetchDownload(adminHttp, '/admin/prizes/export.xlsx', 'premios.xlsx')
