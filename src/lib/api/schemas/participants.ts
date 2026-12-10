import { z } from 'zod'
import { countSchema, isoDateSchema } from './common'

export const gameRulesSchema = z.object({
  durationSec: z.int().positive(),
  toleranceSec: countSchema,
  windowSec: z.int().positive(),
  scoreMax: z.int().positive(),
})

export const startResponseSchema = z.object({
  attemptToken: z.string().min(1),
  status: z.literal('started'),
  startedAt: isoDateSchema,
  rules: gameRulesSchema,
})

export const finishResponseSchema = z.object({
  status: z.literal('finished'),
  score: countSchema,
  finishedAt: isoDateSchema,
})

export type GameRules = z.infer<typeof gameRulesSchema>
export type StartResponse = z.infer<typeof startResponseSchema>
export type FinishResponse = z.infer<typeof finishResponseSchema>

export interface StartInput {
  name: string
  lastname: string
  email: string
}

export interface FinishInput {
  attemptToken: string
  score: number
}
