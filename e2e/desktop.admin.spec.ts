import type { Page } from '@playwright/test'
import { API_URL, login } from './support/admin'
import { expect, test } from './support/test'

const SEEDED_PLAYERS = 12
const seededEmails = Array.from(
  { length: SEEDED_PLAYERS },
  (_, i) => `e2e.player.${String(i + 1).padStart(2, '0')}@example.com`,
)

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
  await page.getByRole('button', { name: /^(Realizar sorteo|Volver a sortear)$/ }).click()
  await page
    .getByRole('dialog', { name: 'Realizar el sorteo' })
    .getByRole('button', { name: 'Continuar' })
    .click()
  await page
    .getByRole('dialog', { name: 'Última confirmación' })
    .getByRole('button', { name: 'Sortear ahora' })
    .click()
  // Si ya hay un sorteo (el del test anterior) pide anularlo: se espera a que se resuelva la petición.
  await expect(page.getByRole('dialog', { name: 'Última confirmación' })).toBeHidden()
  const redraw = page.getByRole('dialog', { name: 'Ya hay un sorteo' })
  if (await redraw.isVisible()) {
    await redraw.getByRole('button', { name: 'Anular y sortear de nuevo' }).click()
    await expect(redraw).toBeHidden()
  }
  await expect(
    page.getByText(`${SEEDED_PLAYERS} ganadores entre ${SEEDED_PLAYERS} elegibles`),
  ).toBeVisible()
}

const expectDownload = async (page: Page, button: string, filename: RegExp) => {
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: button }).click()
  expect((await download).suggestedFilename()).toMatch(filename)
}

// Va primero: necesita que todavía no exista ningún sorteo (los siguientes ya lo encuentran hecho).
test('display: "Conocer resultados" sin sorteo lo hace directamente, sin contraseña', async ({
  page,
  context,
}) => {
  await login(page)
  await importAllowlist(page)
  const display = await context.newPage()
  await display.goto('/display')
  await display.getByRole('button', { name: 'Comenzar', exact: true }).click()
  await display.getByRole('button', { name: 'Comenzar ronda' }).click()
  await display.getByRole('button', { name: 'Terminar ronda' }).click()

  await display.getByRole('button', { name: 'Conocer resultados' }).click()

  await expect(display.getByRole('heading', { name: 'Resultados' })).toBeVisible()
  await expect(display.getByRole('dialog')).toHaveCount(0)
  await display.getByRole('button', { name: 'Siguiente' }).click()
  await expect(display.getByRole('listitem')).toHaveCount(SEEDED_PLAYERS)
  await expect(display.getByRole('main')).not.toContainText('@example.com')
  // No es un ensayo ni deja sesión de admin en la pantalla pública.
  await expect(display.getByText('Ensayo · no es el sorteo real')).toHaveCount(0)
  expect(await display.evaluate(() => sessionStorage.getItem('btc.admin.token'))).toBeNull()

  // El panel ve ese mismo sorteo, y "Volver al inicio" + "Conocer resultados" no lo repite.
  await page.getByRole('tab', { name: 'Sorteo' }).click()
  await expect(
    page.getByText(`${SEEDED_PLAYERS} ganadores entre ${SEEDED_PLAYERS} elegibles`),
  ).toBeVisible()
  const firstWinner = await page.getByRole('cell').nth(1).textContent()
  await display.getByRole('button', { name: 'Volver al inicio' }).click()
  await display.getByRole('button', { name: 'Comenzar', exact: true }).click()
  await display.getByRole('button', { name: 'Comenzar ronda' }).click()
  await display.getByRole('button', { name: 'Terminar ronda' }).click()
  await display.getByRole('button', { name: 'Conocer resultados' }).click()
  await expect(display.getByRole('heading', { name: 'Resultados' })).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Sorteo' }).click()
  await expect(page.getByRole('cell').nth(1)).toHaveText(firstWinner ?? '')
})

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
  // Cuenta regresiva: la primera fila es el último puesto y la última el primero; nunca el correo.
  await expect(rows.first()).toHaveText(new RegExp(`^${String(SEEDED_PLAYERS).padStart(2, '0')}`))
  await expect(rows.last()).toHaveText(/^01/)
  // Nombre completo, puntuación y premio; de menor a mayor.
  const scores = await rows.locator('[data-testid="score"]').allTextContents()
  expect(scores.map(Number)).toEqual([...scores.map(Number)].sort((a, b) => a - b))
  await expect(display.getByRole('main')).not.toContainText('@example.com')
})
