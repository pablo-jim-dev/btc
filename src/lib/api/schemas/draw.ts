import { z } from 'zod'
import { countSchema, isoDateSchema } from './common'

export const prizeSchema = z.object({
  rank: z.int(),
  cadena: z.string().optional(),
  clasificacion: z.string().optional(),
  hotel: z.string().optional(),
  descripcion: z.string().optional(),
  noches: z.number().optional(),
  vigencia: z.string().optional(),
})

/** Vista pública: sin email ni id (zod descarta cualquier campo extra). */
export const publicWinnerSchema = z.object({
  /** 1 = mejor puntuación. */
  position: z.int().positive(),
  name: z.string(),
  lastname: z.string(),
  score: countSchema,
  prize: prizeSchema,
})

export const publicDrawSchema = z.object({
  id: z.string(),
  createdAt: isoDateSchema,
  /** Algún ganador es una jugada simulada del ensayo (un back antiguo no lo envía). */
  rehearsal: z.boolean().default(false),
  winners: z.array(publicWinnerSchema),
})

export const latestDrawResponseSchema = z.object({ draw: publicDrawSchema })

export const publicStatsSchema = z.object({
  eventSlug: z.string(),
  registered: countSchema,
  finished: countSchema,
  drawAvailable: z.boolean(),
})

export type Prize = z.infer<typeof prizeSchema>
export type PublicWinner = z.infer<typeof publicWinnerSchema>
export type PublicDraw = z.infer<typeof publicDrawSchema>
export type PublicStats = z.infer<typeof publicStatsSchema>
