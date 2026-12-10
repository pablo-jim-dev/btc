import { describe, expect, it } from 'vitest'
import { ApiError, clientError } from '@/lib/api/errors'
import { adminErrorCopy } from './adminErrors'
import { drawSize, formatDateTime, pageCount, plural } from './format'
import { importFileError, MAX_IMPORT_BYTES } from './importFile'

const file = (name: string, size = 10) => new File([new Uint8Array(size)], name)

describe('adminErrorCopy', () => {
  it('decides the copy by code, never by the server message', () => {
    const copy = adminErrorCopy(new ApiError('DRAW_CONFLICT', 'texto del servidor'))

    expect(copy).toMatch(/otro sorteo/i)
    expect(copy).not.toContain('texto del servidor')
  })

  it('keeps the client messages for network failures', () => {
    expect(adminErrorCopy(clientError('NETWORK_ERROR'))).toMatch(/sin conexión/i)
  })

  it.each([new ApiError('SOMETHING_NEW', 'interno'), new Error('boom'), undefined])(
    'falls back to a generic message for %s',
    (error) => {
      expect(adminErrorCopy(error)).toBe('Algo salió mal. Inténtalo de nuevo.')
    },
  )
})

describe('importFileError', () => {
  it.each(['lista.csv', 'LISTA.XLSX'])('accepts %s', (name) => {
    expect(importFileError(file(name))).toBeNull()
  })

  it.each(['lista.xls', 'lista', 'lista.csv.pdf'])('rejects %s', (name) => {
    expect(importFileError(file(name))).toMatch(/\.csv o \.xlsx/)
  })

  it('rejects a file over the limit of the API', () => {
    expect(importFileError(file('a.csv', MAX_IMPORT_BYTES))).toBeNull()
    expect(importFileError(file('a.csv', MAX_IMPORT_BYTES + 1))).toMatch(/2 MB/)
  })
})

describe('format', () => {
  it.each([
    [0, 1],
    [25, 1],
    [26, 2],
  ])('counts the pages of %i items', (total, pages) => {
    expect(pageCount(total, 25)).toBe(pages)
  })

  it('draws as many winners as prizes or eligible players, whichever is lower', () => {
    expect(drawSize({ eligible: 20, prizesActive: 33 })).toBe(20)
    expect(drawSize({ eligible: 40, prizesActive: 33 })).toBe(33)
  })

  it('writes singular and plural', () => {
    expect(plural(1, 'sorteo', 'sorteos')).toBe('1 sorteo')
    expect(plural(0, 'sorteo', 'sorteos')).toBe('0 sorteos')
  })

  it('writes a date with day, month and time', () => {
    expect(formatDateTime('2026-12-14T20:00:00.000Z')).toMatch(/14.*dic.*\d:\d\d/)
  })
})
