import { expect, type Page } from '@playwright/test'

export interface Player {
  name: string
  lastname: string
  email: string
}

export const newPlayer = (): Player => ({
  name: 'Ana',
  lastname: 'E2E',
  email: `e2e.${Date.now().toString(36)}@example.com`,
})

export const register = async (page: Page, player: Player): Promise<void> => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Bienvenido' })).toBeVisible()
  await page.getByLabel('Nombre(s)').fill(player.name)
  await page.getByLabel('Apellidos').fill(player.lastname)
  await page.getByLabel('Correo electrónico').fill(player.email)
  await page.getByRole('button', { name: 'Comenzar' }).click()
}
