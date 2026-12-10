import { z } from 'zod'

export const isoDateSchema = z.iso.datetime()
export const countSchema = z.int().nonnegative()

export const pageOf = <S extends z.ZodType>(item: S) =>
  z.object({
    items: z.array(item),
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: countSchema,
  })

/** Formato de error de toda la API. */
export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})

export const validationDetailsSchema = z.array(z.object({ field: z.string(), message: z.string() }))
