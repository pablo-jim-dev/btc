import { z } from 'zod'
import { countSchema, isoDateSchema, pageOf } from './common'
import { prizeSchema } from './draw'

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  expiresIn: z.int().positive(),
})

export const adminStatsSchema = z.object({
  eventSlug: z.string(),
  registered: countSchema,
  started: countSchema,
  finished: countSchema,
  allowlisted: countSchema,
  eligible: countSchema,
  prizesActive: countSchema,
  /** Jugadas simuladas por el ensayo que hay ahora (un back antiguo no lo envía). */
  rehearsal: countSchema.default(0),
  latestDraw: z
    .object({ id: z.string(), createdAt: isoDateSchema, winnersCount: countSchema })
    .nullable(),
})

export const allowedEmailSchema = z.object({
  email: z.string(),
  name: z.string().nullable(),
  createdAt: isoDateSchema,
})

export const allowlistPageSchema = pageOf(allowedEmailSchema)

export const importModeSchema = z.enum(['merge', 'replace'])

export const importReportSchema = z.object({
  mode: importModeSchema,
  dryRun: z.boolean(),
  totalRows: countSchema,
  validCount: countSchema,
  inserted: countSchema,
  alreadyPresent: countSchema,
  removed: countSchema,
  invalid: z.array(z.object({ row: z.int(), value: z.string(), reason: z.string() })),
  duplicates: z.array(z.object({ row: z.int(), email: z.string(), firstRow: z.int() })),
})

export const participantStatusSchema = z.enum(['started', 'finished'])

export const adminParticipantSchema = z.object({
  id: z.string(),
  name: z.string(),
  lastname: z.string(),
  email: z.string(),
  status: participantStatusSchema,
  score: countSchema.nullable(),
  startedAt: isoDateSchema,
  finishedAt: isoDateSchema.nullable(),
  inAllowlist: z.boolean(),
})

export const participantsPageSchema = pageOf(adminParticipantSchema)

export const adminWinnerSchema = z.object({
  position: z.int().positive(),
  participantId: z.string(),
  name: z.string(),
  lastname: z.string(),
  email: z.string(),
  score: countSchema,
  prize: prizeSchema,
})

export const adminDrawSchema = z.object({
  id: z.string(),
  createdAt: isoDateSchema,
  eligibleCount: countSchema,
  prizesCount: countSchema,
  /** Algún ganador es una jugada simulada del ensayo (un back antiguo no lo envía). */
  rehearsal: z.boolean().default(false),
  winners: z.array(adminWinnerSchema),
})

export const adminDrawResponseSchema = z.object({ draw: adminDrawSchema })

export const runStatusSchema = z.enum(['executed', 'archived'])

/** Lo jugado entre dos reinicios del evento. Los contadores son una foto del momento de cerrarla. */
export const runSchema = z.object({
  id: z.string(),
  number: z.int().positive(),
  status: runStatusSchema,
  closedAt: isoDateSchema,
  archivedAt: isoDateSchema.nullable(),
  registered: countSchema,
  finished: countSchema,
  allowlisted: countSchema,
  eligible: countSchema,
  winnersCount: countSchema,
  drawAt: isoDateSchema.nullable(),
  /** Lo que hay que escribir para eliminarla: lo decide el servidor. */
  deletePhrase: z.string().min(1),
})

export const runResponseSchema = z.object({ run: runSchema })
export const restartResponseSchema = runResponseSchema
export const runsPageSchema = pageOf(runSchema)

export const deletedRunSchema = z.object({
  number: z.int().positive(),
  deletedParticipants: countSchema,
  deletedDraws: countSchema,
  deletedAllowlist: countSchema,
})

export type LoginResponse = z.infer<typeof loginResponseSchema>
export type AdminStats = z.infer<typeof adminStatsSchema>
export type AllowedEmail = z.infer<typeof allowedEmailSchema>
export type AllowlistPage = z.infer<typeof allowlistPageSchema>
export type ImportMode = z.infer<typeof importModeSchema>
export type ImportReport = z.infer<typeof importReportSchema>
export type ParticipantStatus = z.infer<typeof participantStatusSchema>
export type AdminParticipant = z.infer<typeof adminParticipantSchema>
export type ParticipantsPage = z.infer<typeof participantsPageSchema>
export type AdminDraw = z.infer<typeof adminDrawSchema>
export type Run = z.infer<typeof runSchema>
export type RunStatus = z.infer<typeof runStatusSchema>
export type RunsPage = z.infer<typeof runsPageSchema>
export type DeletedRun = z.infer<typeof deletedRunSchema>

export interface PageParams {
  page?: number
  pageSize?: number
  q?: string
}

export interface RunsParams {
  status?: RunStatus
  page?: number
  pageSize?: number
}

export interface ParticipantsParams extends PageParams {
  inAllowlist?: boolean
  status?: ParticipantStatus
}

export interface ImportInput {
  file: File
  mode: ImportMode
  dryRun: boolean
}
