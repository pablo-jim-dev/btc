import type { Page } from '@playwright/test'
import { expect } from './test'

/** Los mismos valores que impone `npm run e2e:server` en ../btc-backend (BD en memoria). */
export const ADMIN_PASSWORD = 'e2e-admin-password'
export const API_URL = 'http://localhost:3100/api/v1'
export const EVENT_SLUG = 'btc-e2e'

export const login = async (page: Page): Promise<void> => {
  await page.goto('/admin')
  await page.getByLabel('Contraseña').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('tab', { name: 'Lista permitida' })).toBeVisible()
}
