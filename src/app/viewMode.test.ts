import { describe, expect, it, vi } from 'vitest'
import { detectViewMode, resolveViewMode } from './viewMode'

const desktop = { search: '', stored: null, hasCoarsePointer: false, isMobileAgent: false }

describe('resolveViewMode', () => {
  it.each([
    ['a mouse and a desktop browser', desktop, 'desktop'],
    ['a touch screen', { ...desktop, hasCoarsePointer: true }, 'mobile'],
    ['a mobile browser', { ...desktop, isMobileAgent: true }, 'mobile'],
    ['?view=mobile', { ...desktop, search: '?view=mobile' }, 'mobile'],
    [
      '?view=desktop on a phone',
      { ...desktop, search: '?view=desktop', hasCoarsePointer: true },
      'desktop',
    ],
    ['a remembered override', { ...desktop, stored: 'mobile' }, 'mobile'],
    ['an unknown ?view', { ...desktop, search: '?view=tv' }, 'desktop'],
  ])('uses %s', (_label, signals, expected) => {
    expect(resolveViewMode(signals)).toBe(expected)
  })
})

describe('detectViewMode', () => {
  it('remembers the override for the rest of the tab', () => {
    expect(detectViewMode('?view=mobile')).toBe('mobile')
    expect(detectViewMode('')).toBe('mobile')
  })

  it('reads the pointer type from the browser', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)' }))

    expect(detectViewMode('')).toBe('mobile')
  })
})
