import { AxiosError, AxiosHeaders, CanceledError } from 'axios'
import { describe, expect, it } from 'vitest'
import { ApiError, fieldErrors, isApiError, isRetryableError, toApiError } from './errors'

const config = { headers: new AxiosHeaders() }

const httpError = (status: number, data: unknown) =>
  new AxiosError('failed', AxiosError.ERR_BAD_REQUEST, config, null, {
    status,
    data,
    statusText: '',
    headers: {},
    config,
  })

describe('toApiError', () => {
  it('maps the API error body to a typed ApiError', async () => {
    const error = await toApiError(
      httpError(409, {
        error: { code: 'DRAW_EXISTS', message: 'Ya existe un sorteo', details: { drawId: 'x' } },
      }),
    )

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      code: 'DRAW_EXISTS',
      status: 409,
      message: 'Ya existe un sorteo',
      details: { drawId: 'x' },
    })
  })

  it('reads the error body when it arrives as a Blob (failed downloads)', async () => {
    const blob = new Blob([JSON.stringify({ error: { code: 'NO_DRAW', message: 'Sin sorteo' } })], {
      type: 'application/json',
    })

    const error = await toApiError(httpError(404, blob))

    expect(error).toMatchObject({ code: 'NO_DRAW', status: 404 })
  })

  it.each([
    ['an HTML gateway page', '<html>502</html>'],
    ['a Blob that is not JSON', new Blob(['<html>'])],
    ['an unrelated JSON body', { message: 'nope' }],
    ['no body', undefined],
  ])('maps %s to HTTP_ERROR', async (_label, data) => {
    const error = await toApiError(httpError(502, data))

    expect(error).toMatchObject({ code: 'HTTP_ERROR', status: 502 })
  })

  it('maps a 429 without API body to RATE_LIMITED', async () => {
    const error = await toApiError(httpError(429, 'Too Many Requests'))

    expect(error.code).toBe('RATE_LIMITED')
  })

  it.each([AxiosError.ECONNABORTED, AxiosError.ETIMEDOUT])('maps %s to TIMEOUT', async (code) => {
    const error = await toApiError(new AxiosError('timeout', code, config))

    expect(error).toMatchObject({ code: 'TIMEOUT', status: undefined })
  })

  it('maps a request without response to NETWORK_ERROR', async () => {
    const error = await toApiError(new AxiosError('Network Error', AxiosError.ERR_NETWORK, config))

    expect(error.code).toBe('NETWORK_ERROR')
    expect(error.message).toMatch(/conexión/i)
  })

  it('maps unknown throwables without leaking their message', async () => {
    const error = await toApiError(new Error('internal detail'))

    expect(error.code).toBe('UNKNOWN_ERROR')
    expect(error.message).not.toContain('internal detail')
  })

  it('returns an ApiError untouched', async () => {
    const original = new ApiError('NO_DRAW', 'Sin sorteo', { status: 404 })

    await expect(toApiError(original)).resolves.toBe(original)
  })

  it('rethrows cancellations so callers can ignore them', async () => {
    const canceled = new CanceledError()

    await expect(toApiError(canceled)).rejects.toBe(canceled)
  })
})

describe('isApiError', () => {
  it('narrows by code', () => {
    const error = new ApiError('NO_DRAW', 'Sin sorteo')

    expect(isApiError(error)).toBe(true)
    expect(isApiError(error, 'NO_DRAW')).toBe(true)
    expect(isApiError(error, 'ALREADY_PLAYED')).toBe(false)
    expect(isApiError(new Error('x'))).toBe(false)
  })
})

describe('fieldErrors', () => {
  it('maps VALIDATION_ERROR details to a field → message record', () => {
    const error = new ApiError('VALIDATION_ERROR', 'Datos inválidos', {
      status: 400,
      details: [
        { field: 'body.email', message: 'Correo no válido' },
        { field: 'body.name', message: 'Requerido' },
        { field: 'body.email', message: 'Segundo mensaje' },
      ],
    })

    expect(fieldErrors(error)).toEqual({ email: 'Correo no válido', name: 'Requerido' })
  })

  it('returns an empty record when details have another shape', () => {
    expect(fieldErrors(new ApiError('DRAW_EXISTS', 'x', { details: { drawId: 'y' } }))).toEqual({})
  })
})

describe('isRetryableError', () => {
  it.each([
    [new ApiError('NETWORK_ERROR', 'x'), true],
    [new ApiError('TIMEOUT', 'x'), true],
    [new ApiError('HTTP_ERROR', 'x', { status: 502 }), true],
    [new ApiError('INTERNAL_ERROR', 'x', { status: 500 }), true],
    [new ApiError('NO_DRAW', 'x', { status: 404 }), false],
    [new ApiError('RATE_LIMITED', 'x', { status: 429 }), false],
    [new ApiError('INVALID_RESPONSE', 'x', { status: 200 }), false],
    [new Error('x'), false],
  ])('%o → %s', (error, expected) => {
    expect(isRetryableError(error)).toBe(expected)
  })
})
