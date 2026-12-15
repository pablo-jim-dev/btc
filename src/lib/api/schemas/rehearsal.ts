import { z } from 'zod'
import { countSchema } from './common'

/** Mismo tope que el back (`MAX_REHEARSAL_PLAYS`): un valor mayor se rechaza antes de enviar. */
export const MAX_REHEARSAL_PLAYS = 500

export const rehearsalStatusSchema = z.object({
  participants: countSchema,
  draws: countSchema,
  available: countSchema,
  prizesActive: countSchema,
})

export const rehearsalStartSchema = rehearsalStatusSchema.extend({ created: countSchema })

export const rehearsalClearSchema = z.object({
  deletedParticipants: countSchema,
  deletedDraws: countSchema,
})

export type RehearsalStatus = z.infer<typeof rehearsalStatusSchema>
export type RehearsalStart = z.infer<typeof rehearsalStartSchema>
export type RehearsalClear = z.infer<typeof rehearsalClearSchema>
