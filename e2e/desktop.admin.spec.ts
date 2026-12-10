import type { Page } from '@playwright/test'
import { expect, test } from './support/test'

/** Los mismos valores que impone `npm run e2e:server` en ../btc-backend (BD en memoria). */
const ADMIN_PASSWORD = 'e2e-admin-password'
const API_URL = 'http://localhost:3100/api/v1'
const SEEDED_PLAYERS = 12
const seededEmails = Array.from(
  { length: SEEDED_PLAYERS },
  (_, i) => `e2e.player.${String(i + 1).padStart(2, '0')}@example.com`,
)

const login = async (page: Page) => {
  await page.goto('/admin')
  await page.getByLabel('Contraseña').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('tab', { name: 'Lista permitida' })).toBeVisible()
}

const importAllowlist = async (page: Page) => {
  await page.getByRole('button', { name: 'Importar CSV/XLSX' }).click()
  const dialog = page.getByRole('dialog', { name: 'Importar lista' })
  await dialog.getByLabel('Archivo CSV o XLSX').setInputFiles({
    name: 'lista.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(['email,nombre', ...seededEmails.map((e) => `${e},E2E`)].join('\n')),
  })
  await dialog.getByRole('button', { name: `Importar ${SEEDED_PLAYERS} correos` }).click()
  const done = page.getByRole('dialog', { name: 'Importación completada' })
  await done.getByRole('button', { name: 'Cerrar' }).click()
}

const runDraw = async (page: Page) => {
  await page.getByRole('tab', { name: 'Sorteo' }).click()
  await page.getByRole('button', { name: 'Realizar sorteo' }).click()
  await page
    .getByRole('dialog', { name: 'Realizar el sorteo' })
    .getByRole('button', { name: 'Continuar' })
    .click()
  await page
    .getByRole('dialog', { name: 'Última confirmación' })
    .getByRole('button', { name: 'Sortear ahora' })
    .click()
  await expect(
    page.getByText(`${SEEDED_PLAYERS} ganadores entre ${SEEDED_PLAYERS} elegibles`),
  ).toBeVisible()
}

const expectDownload = async (page: Page, button: string, filename: RegExp) => {
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: button }).click()
  expect((await download).suggestedFilename()).toMatch(filename)
}

test('admin: import → sorteo → backups → resultados en /display', async ({
  page,
  context,
  request,
}) => {
  await login(page)
  await importAllowlist(page)
  await runDraw(page)

  // Copias de seguridad antes de cualquier reset (RUNBOOK).
  await expectDownload(page, 'Exportar XLSX', /^ganadores-btc-e2e-.*\.xlsx$/)
  await page.getByRole('tab', { name: 'Evento' }).click()
  await expectDownload(page, 'Exportar participantes (XLSX)', /^participantes-btc-e2e-.*\.xlsx$/)

  const display = await context.newPage()
  await display.goto('/display')
  await display.getByRole('button', { name: 'Comenzar', exact: true }).click()
  await display.getByRole('button', { name: 'Comenzar ronda' }).click()
  // Los specs móviles pueden haber sumado jugadores: la cifra es la de la API.
  const stats = (await (await request.get(`${API_URL}/stats/public`)).json()) as {
    finished: number
  }
  expect(stats.finished).toBeGreaterThanOrEqual(SEEDED_PLAYERS)
  await expect(display.getByRole('main')).toContainText(`${stats.finished} ya terminaron`)
  await display.getByRole('button', { name: 'Terminar ronda' }).click()
  await display.getByRole('button', { name: 'Conocer resultados' }).click()

  await expect(display.getByRole('heading', { name: 'Resultados' })).toBeVisible()
  // "Siguiente" completa el revelado de la página en curso.
  await display.getByRole('button', { name: 'Siguiente' }).click()
  const rows = display.getByRole('listitem')
  await expect(rows).toHaveCount(SEEDED_PLAYERS)
  for (const row of await rows.all()) await expect(row).toBeVisible()
  // Nombre + inicial del apellido; nunca el correo.
  await expect(rows.first()).toHaveText(/^01\s*\p{L}+ \p{Lu}\./u)
  await expect(display.getByRole('main')).not.toContainText('@example.com')
})
