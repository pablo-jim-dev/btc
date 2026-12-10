import { describe, expect, it } from 'vitest'
import { buildSecurityHeaders, contentSecurityPolicy, toRenderHeaderRules } from './securityHeaders'

const API = 'https://btc-api.onrender.com/api/v1'

const directives = (csp: string) =>
  Object.fromEntries(
    csp.split(';').map((part) => {
      const [name = '', ...values] = part.trim().split(/\s+/)
      return [name, values]
    }),
  )

describe('contentSecurityPolicy', () => {
  it('only lets the page talk to itself and to the API origin', () => {
    const csp = directives(contentSecurityPolicy(API))

    expect(csp['default-src']).toEqual(["'self'"])
    expect(csp['connect-src']).toEqual(["'self'", 'https://btc-api.onrender.com', 'data:', 'blob:'])
  })

  it('never allows inline or evaluated scripts', () => {
    const csp = directives(contentSecurityPolicy(API))

    expect(csp['script-src']).toEqual(["'self'"])
    expect(contentSecurityPolicy(API)).not.toContain('unsafe-eval')
  })

  it('allows what the app needs: injected toast styles and generated textures', () => {
    const csp = directives(contentSecurityPolicy(API))

    expect(csp['style-src']).toEqual(["'self'", "'unsafe-inline'"])
    expect(csp['img-src']).toEqual(["'self'", 'data:', 'blob:'])
    expect(csp['worker-src']).toEqual(["'self'", 'blob:'])
  })

  it('blocks framing, plugins and foreign forms or base URLs', () => {
    const csp = directives(contentSecurityPolicy(API))

    expect(csp['frame-ancestors']).toEqual(["'none'"])
    expect(csp['object-src']).toEqual(["'none'"])
    expect(csp['base-uri']).toEqual(["'self'"])
    expect(csp['form-action']).toEqual(["'self'"])
  })

  it('rejects an API URL that is not http(s)', () => {
    expect(() => contentSecurityPolicy('javascript:alert(1)')).toThrow()
    expect(() => contentSecurityPolicy('not a url')).toThrow()
  })
})

describe('buildSecurityHeaders', () => {
  it('keeps the motion sensors allowed for this origin (the game needs them)', () => {
    const policy = buildSecurityHeaders(API)['Permissions-Policy']

    expect(policy).toContain('accelerometer=(self)')
    expect(policy).toContain('gyroscope=(self)')
    expect(policy).toContain('camera=()')
  })

  it('adds the usual hardening headers', () => {
    expect(buildSecurityHeaders(API)).toMatchObject({
      'Content-Security-Policy': contentSecurityPolicy(API),
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Strict-Transport-Security': 'max-age=31536000',
    })
  })
})

describe('toRenderHeaderRules', () => {
  it('lists one /* rule per header, as the Render dashboard expects', () => {
    const rules = toRenderHeaderRules({ A: '1', B: '2' })

    expect(rules).toEqual([
      { path: '/*', name: 'A', value: '1' },
      { path: '/*', name: 'B', value: '2' },
    ])
  })
})
