import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { mockAdapter, type MockHandler } from '@/test/mockAdapter'
import { createHttpClient, request } from './client'
import { ApiError } from './errors'

const schema = z.object({ ok: z.boolean() })

const setup = (handler: MockHandler, token: string | null = null) => {
  const mock = mockAdapter(handler)
  const onUnauthorized = vi.fn()
  const client = createHttpClient({
    baseURL: 'http://api.test/api/v1',
    getToken: () => token,
    onUnauthorized,
  })
  client.defaults.adapter = mock.adapter
  return { client, onUnauthorized, requests: mock.requests }
}

describe('createHttpClient', () => {
  it('waits long enough for a sleeping Render instance (about 50 s) to wake up', () => {
    const client = createHttpClient({ baseURL: 'http://api.test' })

    expect(client.defaults.timeout).toBeGreaterThanOrEqual(60_000)
  })

  it('sends the Bearer token when there is one', async () => {
    const { client, requests } = setup(() => ({ status: 200, data: { ok: true } }), 'jwt')

    await request(client, schema, { url: '/x' })

    expect(requests[0]?.headers.Authorization).toBe('Bearer jwt')
  })

  it('omits Authorization without token', async () => {
    const { client, requests } = setup(() => ({ status: 200, data: { ok: true } }))

    await request(client, schema, { url: '/x' })

    expect(requests[0]?.headers.Authorization).toBeUndefined()
  })

  it('rejects with ApiError and reports the token rejected by a 401', async () => {
    const body = { error: { code: 'UNAUTHORIZED', message: 'Token inválido' } }
    const { client, onUnauthorized } = setup(() => ({ status: 401, data: body }), 'old-jwt')

    await expect(request(client, schema, { url: '/x' })).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    })
    expect(onUnauthorized).toHaveBeenCalledWith('old-jwt')
  })

  it('does not report a 401 of a request sent without token', async () => {
    const { client, onUnauthorized } = setup(() => ({ status: 401, data: {} }))

    await expect(request(client, schema, { url: '/x' })).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('rejects a 2xx body that breaks the contract with INVALID_RESPONSE', async () => {
    const { client } = setup(() => ({ status: 200, data: '<html></html>' }))

    await expect(request(client, schema, { url: '/x' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      status: 200,
    })
  })
})
