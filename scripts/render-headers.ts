/**
 * Imprime las cabeceras de seguridad para el sitio estático de Render
 * (Settings → Headers: una regla por línea, Path `/*`).
 *
 *   npm run headers:render -- https://<backend>.onrender.com/api/v1
 */
import { buildSecurityHeaders, toRenderHeaderRules } from '../src/config/securityHeaders.ts'

const apiUrl = process.argv[2] ?? process.env.VITE_API_URL
if (!apiUrl) {
  process.stderr.write('Uso: npm run headers:render -- <VITE_API_URL>\n')
  process.exit(1)
}

toRenderHeaderRules(buildSecurityHeaders(apiUrl)).forEach(({ path, name, value }) => {
  process.stdout.write(`${path}\t${name}\t${value}\n`)
})
