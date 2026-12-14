import { login } from './support/admin'
import { expect, test } from './support/test'

/** Fuera del rango de los sembrados: al quitarlo, la lista queda como estaba. */
const NEW_RANK = 900

test('admin: importar un premio → verlo → descargar → quitarlo', async ({ page }) => {
  await login(page)
  await page.getByRole('tab', { name: 'Premios', exact: true }).click()
  await expect(page.getByRole('table', { name: 'Premios' })).toBeVisible()
  const total = page.getByText(/Página 1 de \d+ · \d+ premios/)
  const before = await total.textContent()

  await page.getByRole('button', { name: 'Importar CSV/XLSX' }).click()
  const dialog = page.getByRole('dialog', { name: 'Importar premios' })
  await dialog.getByLabel('Archivo CSV o XLSX').setInputFiles({
    name: 'premios.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`rank,hotel,vigencia\n${NEW_RANK},Hotel E2E,2099-12-31`),
  })
  await dialog.getByRole('button', { name: 'Importar 1 premio' }).click()
  const done = page.getByRole('dialog', { name: 'Importación completada' })
  await expect(done.getByText('1 premio añadido')).toBeVisible()
  await done.getByRole('button', { name: 'Cerrar' }).click()

  await page.getByLabel('Buscar por hotel, cadena o descripción').fill('Hotel E2E')
  await expect(page.getByRole('cell', { name: 'Hotel E2E' })).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar premios (XLSX)' }).click()
  expect((await download).suggestedFilename()).toMatch(/^premios-btc-e2e-.*\.xlsx$/)

  await page.getByRole('button', { name: `Quitar premio ${NEW_RANK}` }).click()
  await page
    .getByRole('dialog', { name: 'Quitar premio' })
    .getByRole('button', { name: 'Quitar' })
    .click()
  await expect(page.getByText('Sin coincidencias.')).toBeVisible()
  await page.getByLabel('Buscar por hotel, cadena o descripción').fill('')
  await expect(total).toHaveText(before ?? '')
})
