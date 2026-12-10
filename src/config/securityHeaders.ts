/**
 * Cabeceras de seguridad del front (fuente única). Las usa `vite preview` (y así los e2e
 * corren bajo la misma CSP) y `npm run headers:render` las imprime para el dashboard de Render.
 * Sin dependencias: lo importan vite.config.ts y scripts de Node.
 */

export type SecurityHeaders = Readonly<Record<string, string>>

export interface RenderHeaderRule {
  path: string
  name: string
  value: string
}

const SELF = "'self'"
const ONE_YEAR_SEC = 31_536_000

const apiOrigin = (apiUrl: string): string => {
  const url = new URL(apiUrl)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`VITE_API_URL debe ser http(s): ${url.protocol}`)
  }
  return url.origin
}

/**
 * - `style-src 'unsafe-inline'`: sonner inyecta un `<style>`; scripts siguen sin inline/eval.
 * - `data:`/`blob:` en img/connect/worker: texturas y recursos que genera three en memoria.
 */
export const contentSecurityPolicy = (apiUrl: string): string =>
  [
    `default-src ${SELF}`,
    `script-src ${SELF}`,
    `style-src ${SELF} 'unsafe-inline'`,
    `img-src ${SELF} data: blob:`,
    `font-src ${SELF} data:`,
    `connect-src ${SELF} ${apiOrigin(apiUrl)} data: blob:`,
    `worker-src ${SELF} blob:`,
    `manifest-src ${SELF}`,
    `frame-ancestors 'none'`,
    `object-src 'none'`,
    `base-uri ${SELF}`,
    `form-action ${SELF}`,
  ].join('; ')

export const buildSecurityHeaders = (apiUrl: string): SecurityHeaders =>
  Object.freeze({
    'Content-Security-Policy': contentSecurityPolicy(apiUrl),
    // El juego lee el acelerómetro: nunca poner accelerometer=() aquí.
    'Permissions-Policy':
      'accelerometer=(self), gyroscope=(self), camera=(), microphone=(), geolocation=(), payment=()',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': `max-age=${ONE_YEAR_SEC}`,
  })

export const toRenderHeaderRules = (headers: SecurityHeaders): RenderHeaderRule[] =>
  Object.entries(headers).map(([name, value]) => ({ path: '/*', name, value }))
