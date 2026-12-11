import { describe, expect, it } from 'vitest'
import * as fx from '@/test/fixtures'
import {
  adminDrawResponseSchema,
  adminStatsSchema,
  allowedEmailSchema,
  allowlistPageSchema,
  importReportSchema,
  loginResponseSchema,
  participantsPageSchema,
  deletedRunSchema,
  restartResponseSchema,
  runResponseSchema,
  runsPageSchema,
} from './admin'
import { latestDrawResponseSchema, publicStatsSchema } from './draw'
import { finishResponseSchema, startResponseSchema } from './participants'

describe('response schemas accept the documented payloads', () => {
  it.each([
    ['start', startResponseSchema, fx.startResponse],
    ['finish', finishResponseSchema, fx.finishResponse],
    ['latest draw', latestDrawResponseSchema, fx.latestDraw],
    ['public stats', publicStatsSchema, fx.publicStats],
    ['login', loginResponseSchema, fx.loginResponse],
    ['admin stats', adminStatsSchema, fx.adminStats],
    ['allowed email', allowedEmailSchema, fx.allowedEmail],
    ['allowlist page', allowlistPageSchema, fx.allowlistPage],
    ['import report', importReportSchema, fx.importReport],
    ['participants page', participantsPageSchema, fx.participantsPage],
    ['admin draw', adminDrawResponseSchema, fx.adminDraw],
    ['restart', restartResponseSchema, fx.restartResponse],
    ['run update', runResponseSchema, fx.runResponse],
    ['runs page', runsPageSchema, fx.runsPage],
    ['deleted run', deletedRunSchema, fx.deletedRun],
  ])('%s', (_label, schema, payload) => {
    expect(schema.parse(payload)).toEqual(payload)
  })
})

describe('run schemas', () => {
  it('accept an archived run', () => {
    expect(
      runsPageSchema.parse({ ...fx.runsPage, items: [fx.archivedRun] }).items[0],
    ).toMatchObject({
      status: 'archived',
      archivedAt: expect.any(String),
    })
  })

  it('accept a run without a draw', () => {
    const run = { ...fx.run, winnersCount: 0, drawAt: null }

    expect(runResponseSchema.parse({ run }).run.drawAt).toBeNull()
  })

  it('reject a run that is still archiving or has an unknown status', () => {
    expect(() => runResponseSchema.parse({ run: { ...fx.run, status: 'archiving' } })).toThrow()
    expect(() => runResponseSchema.parse({ run: { ...fx.run, status: 'borrada' } })).toThrow()
  })
})

describe('response schemas', () => {
  it('accept admin stats without a draw', () => {
    expect(adminStatsSchema.parse({ ...fx.adminStats, latestDraw: null }).latestDraw).toBeNull()
  })

  it('accept prizes that only carry the rank', () => {
    const [winner] = fx.latestDraw.draw.winners
    const payload = {
      draw: { ...fx.latestDraw.draw, winners: [{ ...winner, prize: { rank: 3 } }] },
    }

    expect(latestDrawResponseSchema.parse(payload).draw.winners[0]?.prize).toEqual({ rank: 3 })
  })

  it('strip private fields that should never reach the public screen', () => {
    const [winner] = fx.latestDraw.draw.winners
    const payload = { draw: { ...fx.latestDraw.draw, winners: [{ ...winner, email: 'a@b.co' }] } }

    expect(latestDrawResponseSchema.parse(payload).draw.winners[0]).not.toHaveProperty('email')
  })

  it.each([
    ['a missing token', startResponseSchema, { ...fx.startResponse, attemptToken: undefined }],
    ['a score as text', finishResponseSchema, { ...fx.finishResponse, score: '87' }],
    [
      'an unknown status',
      participantsPageSchema,
      {
        ...fx.participantsPage,
        items: [{ ...fx.participant, status: 'void' }],
      },
    ],
    ['a negative count', publicStatsSchema, { ...fx.publicStats, registered: -1 }],
  ])('reject %s', (_label, schema, payload) => {
    expect(schema.safeParse(payload).success).toBe(false)
  })
})
