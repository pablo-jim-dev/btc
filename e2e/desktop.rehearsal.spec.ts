import type { Page } from '@playwright/test'
import { ADMIN_PASSWORD, API_URL, login } from './support/admin'
import { expect, test } from './support/test'

const PLAYS = 3

interface PublicStats {
  registered: number
}
const emails = Array.from({ length: PLAYS }, (_, i) => `ensayo.${i + 1}@example.com`)

const addToAllowlist = async (page: Page) => {
  await page.getByRole('button', { name: 'Importar CSV/XLSX' }).click()
  const dialog = page.getByRole('dialog', { name: 'Importar lista' })
  await dialog.getByLabel('Archivo CSV o XLSX').setInputFiles({
    name: 'lista.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      ['email,nombre', ...emails.map((e, i) => `${e},Invitada Ensayo${i}`)].join('\n'),
    ),
  })
  await dialog.getByRole('button', { name: `Importar ${PLAYS} correos` }).click()
  await page
    .getByRole('dialog', { name: 'Importación completada' })
    .getByRole('button', { name: 'Cerrar' })
    .click()
}

const registerPlays = async (page: Page) => {
  await page.getByRole('tab', { name: 'Ensayo', exact: true }).click()
  await page.getByLabel(/Jugadas a simular/).fill(String(PLAYS))
  await page.getByRole('button', { name: 'Registrar jugadas de ensayo' }).click()
  await page
    .getByRole('dialog', { name: 'Registrar jugadas de ensayo' })
    .getByRole('button', { name: 'Registrar' })
    .click()
  await expect(page.getByRole('status', { name: 'Ensayo activo' })).toContainText(
    `${PLAYS} jugadas simuladas`,
  )
}

/** Si otro spec dejó un sorteo, pide anularlo (el servidor lo restaura al terminar el ensayo). */
const runDraw = async (page: Page) => {
  await page.getByRole('tab', { name: 'Sorteo', exact: true }).click()
  await page.getByRole('button', { name: /^(Realizar sorteo|Volver a sortear)$/ }).click()
  await page
    .getByRole('dialog', { name: 'Realizar el sorteo' })
    .getByRole('button', { name: 'Continuar' })
    .click()
  await page
    .getByRole('dialog', { name: 'Última confirmación' })
    .getByRole('button', { name: 'Sortear ahora' })
    .click()
  // El texto del sorteo anterior ya puede estar en pantalla: se espera a que se resuelva la petición.
  await expect(page.getByRole('dialog', { name: 'Última confirmación' })).toBeHidden()
  const redraw = page.getByRole('dialog', { name: 'Ya hay un sorteo' })
  if (await redraw.isVisible()) {
    await redraw.getByRole('button', { name: 'Anular y sortear de nuevo' }).click()
    await expect(redraw).toBeHidden()
  }
  await expect(page.getByText(/\d+ ganadores? entre \d+ elegibles?/)).toBeVisible()
}

/** Si el test falla a medias no debe quedar un ensayo activo para los specs siguientes. */
test.afterEach(async ({ request }) => {
  const session = await request.post(`${API_URL}/admin/login`, {
    data: { password: ADMIN_PASSWORD },
  })
  const { token } = (await session.json()) as { token: string }
  await request.delete(`${API_URL}/admin/rehearsal`, {
    headers: { Authorization: `Bearer ${token}` },
  })
})

test('admin: ensayo → sorteo → pantalla final rotulada → terminar ensayo', async ({
  page,
  context,
  request,
}) => {
  const registered = async () =>
    ((await (await request.get(`${API_URL}/stats/public`)).json()) as PublicStats).registered
  const before = await registered()
  await login(page)
  await addToAllowlist(page)
  await registerPlays(page)
  expect(await registered()).toBe(before + PLAYS)
  await runDraw(page)

  const display = await context.newPage()
  await display.goto('/display')
  await display.getByRole('button', { name: 'Comenzar', exact: true }).click()
  await display.getByRole('button', { name: 'Comenzar ronda' }).click()
  await display.getByRole('button', { name: 'Terminar ronda' }).click()
  await display.getByRole('button', { name: 'Conocer resultados' }).click()
  await expect(display.getByRole('heading', { name: 'Resultados' })).toBeVisible()
  await expect(display.getByText('Ensayo · no es el sorteo real')).toBeVisible()
  await display.close()

  await page.getByRole('tab', { name: 'Ensayo', exact: true }).click()
  await page.getByRole('button', { name: 'Terminar ensayo' }).click()
  await page
    .getByRole('dialog', { name: 'Terminar el ensayo' })
    .getByRole('button', { name: 'Terminar y borrar' })
    .click()
  await expect(page.getByText(/Ensayo terminado: se borraron 3 jugadas/)).toBeVisible()
  await expect(page.getByRole('status', { name: 'Ensayo activo' })).toBeHidden()

  // Lo simulado desaparece del todo: los correos vuelven a quedar libres para jugar de verdad.
  expect(await registered()).toBe(before)
})
