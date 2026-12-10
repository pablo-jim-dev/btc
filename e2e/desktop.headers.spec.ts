import { expect, test } from './support/test'

test('el build se sirve con las cabeceras de seguridad de Render', async ({ request }) => {
  const response = await request.get('/play')

  // Rewrite SPA: una ruta profunda devuelve el index.html (en Render: /* → /index.html).
  expect(response.status()).toBe(200)
  expect(await response.text()).toContain('<div id="root"></div>')
  const headers = response.headers()
  expect(headers['content-security-policy']).toContain("script-src 'self'")
  expect(headers['permissions-policy']).toContain('accelerometer=(self)')
  expect(headers['x-frame-options']).toBe('DENY')
})
