import { expect, test } from './support/test'
import { simulateShaking } from './support/motion'
import { newPlayer, register } from './support/register'

const ROUND_MS = 40_000
/** Cuenta 3-2-1 + ronda + rotura, con margen. */
const ROUND_DONE_TIMEOUT = ROUND_MS + 20_000

test.describe.serial('móvil: un intento por correo', () => {
  const player = newPlayer()

  test('registro → juego con movimiento simulado → finish → espera', async ({ page }) => {
    await simulateShaking(page)
    await register(page, player)

    await expect(page).toHaveURL(/\/play$/)
    await expect(page.getByRole('heading', { name: 'Instrucciones' })).toBeVisible()
    await page.getByRole('button', { name: 'Comenzar' }).click()

    // El movimiento simulado arranca con la página: el título inicial («¡Agita tu celular…!») dura
    // un instante y lo cubren los tests de PlayScreen. Aquí: ya detecta golpes y nunca muestra su
    // cantidad (orden del cliente).
    await expect(page.getByRole('heading', { name: '¡Sigue agitando!' })).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByTestId('seconds')).toBeVisible()
    await expect(page.getByText(/golpe/i)).toHaveCount(0)

    await expect(page.getByRole('heading', { name: '¡Lo lograste!' })).toBeVisible({
      timeout: ROUND_DONE_TIMEOUT,
    })
    await expect(page.getByText(/golpe/i)).toHaveCount(0)
    const finish = page.waitForResponse((r) => r.url().endsWith('/participants/finish'))
    await page.getByRole('button', { name: 'Continuar' }).click()
    expect((await finish).status()).toBe(200)

    await expect(page).toHaveURL(/\/done$/)
    await expect(page.getByRole('heading', { name: /ahora toca\s*esperar/i })).toBeVisible()
  })

  test('segundo intento con el mismo correo → "Ya participaste"', async ({ page }) => {
    await register(page, player)

    await expect(page).toHaveURL(/\/done$/)
    await expect(page.getByRole('heading', { name: 'Ya participaste' })).toBeVisible()
    await expect(page.getByText('Cada correo participa una sola vez.')).toBeVisible()
  })
})
