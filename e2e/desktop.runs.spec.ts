import { API_URL, EVENT_SLUG, login } from './support/admin'
import { expect, test } from './support/test'

/**
 * Va después de `desktop.admin.spec.ts` (mismo proyecto, un solo worker): el evento ya tiene
 * participantes de los specs anteriores. Reiniciar lo archiva todo y lo deja vacío.
 */
test('admin: reiniciar archiva lo jugado → descargar, archivar y eliminar la ejecución', async ({
  page,
  request,
}) => {
  const before = (await (await request.get(`${API_URL}/stats/public`)).json()) as {
    registered: number
  }
  expect(before.registered).toBeGreaterThan(0)
  await login(page)

  await page.getByRole('tab', { name: 'Evento' }).click()
  // Cancelar devuelve el foco al botón que abrió el diálogo (teclado y lectores de pantalla).
  const opener = page.getByRole('button', { name: 'Reiniciar evento' })
  await opener.click()
  await page
    .getByRole('dialog', { name: 'Reiniciar el evento' })
    .getByRole('button', { name: 'Cancelar' })
    .click()
  await expect(opener).toBeFocused()

  await opener.click()
  const restart = page.getByRole('dialog', { name: 'Reiniciar el evento' })
  await restart
    .getByLabel(`Escribe REINICIAR ${EVENT_SLUG} para confirmar`)
    .fill(`REINICIAR ${EVENT_SLUG}`)
  await restart.getByRole('button', { name: 'Reiniciar y archivar' }).click()
  await expect(page.getByText(/ejecución 1 quedó archivada/i)).toBeVisible()

  // El evento quedó vacío para la gente y para las pantallas.
  const after = (await (await request.get(`${API_URL}/stats/public`)).json()) as {
    registered: number
    drawAvailable: boolean
  }
  expect(after).toMatchObject({ registered: 0, drawAvailable: false })

  await page.getByRole('tab', { name: 'Ejecuciones' }).click()
  const row = page.getByRole('cell', { name: '#1' }).locator('xpath=ancestor::tr')
  await expect(row).toContainText(String(before.registered))
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Participantes de la ejecución 1' }).click()
  expect((await download).suggestedFilename()).toMatch(/^participantes-btc-e2e--r1-.*\.xlsx$/)

  await page.getByRole('button', { name: 'Archivar ejecución 1' }).click()
  await expect(page.getByText('Ejecución 1 archivada')).toBeVisible()
  await expect(page.getByText(/aún no hay ejecuciones/i)).toBeVisible()
  await page.getByRole('button', { name: 'Archivadas' }).click()
  await expect(page.getByRole('cell', { name: '#1' })).toBeVisible()

  await page.getByRole('button', { name: 'Eliminar ejecución 1' }).click()
  const remove = page.getByRole('dialog', { name: 'Eliminar la ejecución 1' })
  await remove.getByLabel('Escribe ELIMINAR 1 para confirmar').fill('ELIMINAR 1')
  await remove.getByRole('button', { name: 'Eliminar para siempre' }).click()
  await expect(page.getByText(/ejecución 1 eliminada/i)).toBeVisible()
  await expect(page.getByText('No hay ejecuciones archivadas.')).toBeVisible()
})
