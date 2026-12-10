import { describe, expect, it, vi } from 'vitest'
import { filenameFromDisposition, saveFile } from './download'

describe('filenameFromDisposition', () => {
  it.each([
    ['attachment; filename="ganadores-btc-2026.xlsx"', 'ganadores-btc-2026.xlsx'],
    ['attachment; filename=plantilla.xlsx', 'plantilla.xlsx'],
    ["attachment; filename*=UTF-8''lista%20pi%C3%B1ata.xlsx", 'lista piñata.xlsx'],
    [`attachment; filename="a.xlsx"; filename*=UTF-8''b.xlsx`, 'b.xlsx'],
    ['attachment; filename="../../etc/passwd"', 'passwd'],
    ['attachment; filename="..\\\\evil.xlsx"', 'evil.xlsx'],
  ])('reads %j', (header, expected) => {
    expect(filenameFromDisposition(header, 'fallback.xlsx')).toBe(expected)
  })

  it.each([
    [undefined],
    [''],
    ['attachment'],
    ['attachment; filename=""'],
    ['attachment; filename=".."'],
  ])('falls back for %j', (header) => {
    expect(filenameFromDisposition(header, 'fallback.xlsx')).toBe('fallback.xlsx')
  })

  it('falls back to the plain filename when the encoded one is malformed', () => {
    const header = `attachment; filename="ok.xlsx"; filename*=UTF-8''%E0%A4%A`

    expect(filenameFromDisposition(header, 'fallback.xlsx')).toBe('ok.xlsx')
  })
})

describe('saveFile', () => {
  it('clicks a temporary link with the file name and releases the object URL', () => {
    vi.useFakeTimers()
    const create = vi.fn(() => 'blob:fake')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const clicked: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(`${this.download}|${this.href}`)
    })

    saveFile({ blob: new Blob(['x']), filename: 'lista.xlsx' })
    vi.runAllTimers()

    expect(clicked).toEqual(['lista.xlsx|blob:fake'])
    expect(revoke).toHaveBeenCalledWith('blob:fake')
    expect(document.querySelector('a')).toBeNull()
    click.mockRestore()
  })
})
