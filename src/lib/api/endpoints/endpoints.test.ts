import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as fx from '@/test/fixtures'
import { mockAdapter, type MockReply } from '@/test/mockAdapter'
import { adminSession } from '../adminSession'
import { adminHttp, publicHttp } from '../http'
import * as admin from './admin'
import * as pub from './public'

let reply: MockReply
const mock = mockAdapter(() => reply)
const originals = [publicHttp.defaults.adapter, adminHttp.defaults.adapter]

beforeEach(() => {
  publicHttp.defaults.adapter = mock.adapter
  adminHttp.defaults.adapter = mock.adapter
  mock.requests.length = 0
  adminSession.setToken('jwt')
})

afterEach(() => {
  ;[publicHttp.defaults.adapter, adminHttp.defaults.adapter] = originals
})

const last = () => {
  const config = mock.requests.at(-1)
  if (!config) throw new Error('no request')
  return config
}

const body = () => JSON.parse(String(last().data)) as unknown

describe('public endpoints', () => {
  it('starts an attempt without sending any admin token', async () => {
    reply = { status: 201, data: fx.startResponse }
    const input = { name: 'Ana', lastname: 'Ruiz', email: 'ana@example.com' }

    await expect(pub.startAttempt(input)).resolves.toEqual(fx.startResponse)

    expect(last()).toMatchObject({ method: 'post', url: '/participants/start' })
    expect(last().baseURL).toBe('http://api.test/api/v1')
    expect(last().headers.Authorization).toBeUndefined()
    expect(body()).toEqual(input)
  })

  it('finishes an attempt', async () => {
    reply = { status: 200, data: fx.finishResponse }

    await pub.finishAttempt({ attemptToken: 't', score: 87 })

    expect(last()).toMatchObject({ method: 'post', url: '/participants/finish' })
    expect(body()).toEqual({ attemptToken: 't', score: 87 })
  })

  it('unwraps the latest draw', async () => {
    reply = { status: 200, data: fx.latestDraw }

    await expect(pub.getLatestDraw()).resolves.toEqual(fx.latestDraw.draw)
    expect(last()).toMatchObject({ method: 'get', url: '/draw/latest' })
  })

  it('gets or runs the draw with a POST, without any admin token', async () => {
    reply = { status: 201, data: fx.latestDraw }

    await expect(pub.getOrRunDraw()).resolves.toEqual(fx.latestDraw.draw)

    expect(mock.requests).toHaveLength(1)
    expect(last()).toMatchObject({ method: 'post', url: '/draw/run' })
    expect(last().headers.Authorization).toBeUndefined()
  })

  it('reads the latest draw when the server switched the public draw off', async () => {
    const replies = [
      { status: 403, data: { error: { code: 'PUBLIC_DRAW_DISABLED', message: 'servidor' } } },
      { status: 200, data: fx.latestDraw },
    ]
    const sequence = mockAdapter(() => replies.shift() ?? { status: 500 })
    publicHttp.defaults.adapter = sequence.adapter

    await expect(pub.getOrRunDraw()).resolves.toEqual(fx.latestDraw.draw)

    expect(sequence.requests.map((config) => `${config.method} ${config.url}`)).toEqual([
      'post /draw/run',
      'get /draw/latest',
    ])
  })

  it('does not hide other failures behind the fallback', async () => {
    reply = { status: 422, data: { error: { code: 'NO_ELIGIBLE', message: 'servidor' } } }

    await expect(pub.getOrRunDraw()).rejects.toMatchObject({ code: 'NO_ELIGIBLE' })
    expect(mock.requests).toHaveLength(1)
  })

  it('reads the public stats', async () => {
    reply = { status: 200, data: fx.publicStats }

    await expect(pub.getPublicStats()).resolves.toEqual(fx.publicStats)
    expect(last().url).toBe('/stats/public')
  })
})

describe('admin endpoints', () => {
  it('logs in without a Bearer header', async () => {
    reply = { status: 200, data: fx.loginResponse }

    await admin.login('s3cret-password')

    expect(last()).toMatchObject({ method: 'post', url: '/admin/login' })
    expect(last().headers.Authorization).toBeUndefined()
    expect(body()).toEqual({ password: 's3cret-password' })
  })

  it.each([
    ['stats', () => admin.getAdminStats(), '/admin/stats', fx.adminStats],
    ['allowlist', () => admin.listAllowlist({ page: 1 }), '/admin/allowlist', fx.allowlistPage],
    ['participants', () => admin.listParticipants({}), '/admin/participants', fx.participantsPage],
    ['draw', () => admin.getAdminDraw(), '/admin/draw', fx.adminDraw],
  ])('sends the Bearer token to read %s', async (_label, call, url, data) => {
    reply = { status: 200, data }

    await call()

    expect(last()).toMatchObject({ method: 'get', url })
    expect(last().headers.Authorization).toBe('Bearer jwt')
  })

  it('passes the participants filters as query params', async () => {
    reply = { status: 200, data: fx.participantsPage }

    await admin.listParticipants({ inAllowlist: false, status: 'finished', page: 2, q: 'ana' })

    expect(last().params).toEqual({ inAllowlist: false, status: 'finished', page: 2, q: 'ana' })
  })

  it('adds an email', async () => {
    reply = { status: 201, data: fx.allowedEmail }

    await admin.addAllowed({ email: 'ana@example.com' })

    expect(body()).toEqual({ email: 'ana@example.com' })
  })

  it('encodes the email to remove', async () => {
    reply = { status: 204, data: '' }

    await admin.removeAllowed('a+b/c@example.com')

    expect(last()).toMatchObject({
      method: 'delete',
      url: '/admin/allowlist/a%2Bb%2Fc%40example.com',
    })
  })

  it('uploads the import file as multipart with mode and dryRun', async () => {
    reply = { status: 200, data: fx.importReport }
    const file = new File(['email\na@b.co'], 'lista.csv', { type: 'text/csv' })

    await admin.importAllowlist({ file, mode: 'replace', dryRun: true })

    expect(last()).toMatchObject({ method: 'post', url: '/admin/allowlist/import' })
    expect(last().params).toEqual({ mode: 'replace', dryRun: true })
    expect(last().data).toBeInstanceOf(FormData)
    expect((last().data as FormData).get('file')).toBeInstanceOf(File)
    expect(String(last().headers['Content-Type'])).not.toContain('application/json')
  })

  it.each([
    ['template', admin.downloadTemplate, '/admin/allowlist/template.xlsx'],
    ['winners', admin.exportDraw, '/admin/draw/export.xlsx'],
    ['participants backup', admin.exportParticipants, '/admin/participants/export.xlsx'],
  ])('downloads the %s as a blob named by Content-Disposition', async (_label, call, url) => {
    const blob = new Blob(['xlsx'])
    reply = {
      status: 200,
      data: blob,
      headers: { 'content-disposition': 'attachment; filename="server-name.xlsx"' },
    }

    await expect(call()).resolves.toEqual({ blob, filename: 'server-name.xlsx' })

    expect(last()).toMatchObject({ url, responseType: 'blob' })
    expect(last().headers.Authorization).toBe('Bearer jwt')
  })

  it('rejects a download that is not a file', async () => {
    reply = { status: 200, data: '<html></html>' }

    await expect(admin.downloadTemplate()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
  })

  it('runs a draw and confirms a re-draw', async () => {
    reply = { status: 201, data: fx.adminDraw }

    await expect(admin.runDraw({ confirm: true })).resolves.toEqual(fx.adminDraw.draw)

    expect(last()).toMatchObject({ method: 'post', url: '/admin/draw' })
    expect(body()).toEqual({ confirm: true })
  })

  it('restarts the event with the confirmation phrase and unwraps the archived run', async () => {
    reply = { status: 201, data: fx.restartResponse }

    await expect(admin.restartEvent('REINICIAR btc-2026')).resolves.toEqual(fx.run)

    expect(last()).toMatchObject({ method: 'post', url: '/admin/event/restart' })
    expect(body()).toEqual({ confirm: 'REINICIAR btc-2026' })
  })

  it('lists the runs of one status', async () => {
    reply = { status: 200, data: fx.runsPage }

    await expect(admin.listRuns({ status: 'archived', pageSize: 100 })).resolves.toEqual(
      fx.runsPage,
    )

    expect(last()).toMatchObject({ method: 'get', url: '/admin/event/runs' })
    expect(last().params).toEqual({ status: 'archived', pageSize: 100 })
  })

  it('archives and restores a run', async () => {
    reply = { status: 200, data: fx.runResponse }

    await expect(admin.setRunStatus({ id: 'run-1', status: 'archived' })).resolves.toEqual(fx.run)

    expect(last()).toMatchObject({ method: 'patch', url: '/admin/event/runs/run-1' })
    expect(body()).toEqual({ status: 'archived' })
  })

  it('deletes a run with its phrase', async () => {
    reply = { status: 200, data: fx.deletedRun }

    await expect(admin.deleteRun({ id: 'run-1', confirm: 'ELIMINAR 1' })).resolves.toEqual(
      fx.deletedRun,
    )

    expect(last()).toMatchObject({ method: 'delete', url: '/admin/event/runs/run-1' })
    expect(body()).toEqual({ confirm: 'ELIMINAR 1' })
  })

  it.each([
    ['participants', admin.exportRunParticipants, '/admin/event/runs/run-1/participants.xlsx'],
    ['winners', admin.exportRunWinners, '/admin/event/runs/run-1/winners.xlsx'],
  ])('downloads the %s of a run', async (_label, call, url) => {
    const blob = new Blob(['xlsx'])
    reply = {
      status: 200,
      data: blob,
      headers: { 'content-disposition': 'attachment; filename="run.xlsx"' },
    }

    await expect(call('run-1')).resolves.toEqual({ blob, filename: 'run.xlsx' })

    expect(last()).toMatchObject({ url, responseType: 'blob' })
  })

  it('escapes the id of a run in the path', async () => {
    reply = { status: 200, data: fx.runResponse }

    await admin.setRunStatus({ id: 'a/b', status: 'archived' })

    expect(last().url).toBe('/admin/event/runs/a%2Fb')
  })

  it('drops the session when the server rejects the token', async () => {
    reply = { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Caducado' } } }

    await expect(admin.getAdminStats()).rejects.toMatchObject({ code: 'UNAUTHORIZED' })

    expect(adminSession.getToken()).toBeNull()
  })
})
