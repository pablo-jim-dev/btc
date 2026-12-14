import { z } from 'zod'
import { importModeSchema } from './admin'
import { countSchema, pageOf } from './common'

/** Premio tal como lo administra el panel (docs/API.md del back). */
export const adminPrizeSchema = z.object({
  rank: z.int(),
  cadena: z.string().nullable(),
  clasificacion: z.string().nullable(),
  hotel: z.string().nullable(),
  estatus: z.string().nullable(),
  descripcion: z.string().nullable(),
  noches: z.number().nullable(),
  vigencia: z.string().nullable(),
})

export const prizesPageSchema = pageOf(adminPrizeSchema)

export const prizeImportReportSchema = z.object({
  mode: importModeSchema,
  dryRun: z.boolean(),
  totalRows: countSchema,
  validCount: countSchema,
  inserted: countSchema,
  updated: countSchema,
  removed: countSchema,
  invalid: z.array(z.object({ row: z.int(), value: z.string(), reason: z.string() })),
  duplicates: z.array(z.object({ row: z.int(), rank: z.int(), firstRow: z.int() })),
})

export type AdminPrize = z.infer<typeof adminPrizeSchema>
export type PrizesPage = z.infer<typeof prizesPageSchema>
export type PrizeImportReport = z.infer<typeof prizeImportReportSchema>
