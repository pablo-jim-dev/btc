import { defineConfig, devices } from '@playwright/test'

/**
 * E2E contra la API real (`../btc-backend`, `npm run e2e:server`: MongoDB en memoria con
 * premios y 12 jugadores terminados) y el build de producción servido por `vite preview`.
 * Cada `npm run e2e` arranca ambos servidores desde cero.
 */
const API_PORT = 3100
const WEB_PORT = 4173
const WEB_URL = `http://localhost:${WEB_PORT}`

export default defineConfig({
  testDir: './e2e',
  // Comparten backend (un solo evento): en serie.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  // La ronda dura 40 s de verdad (el servidor exige ≥38 s entre start y finish).
  timeout: 120_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'mobile', testMatch: /mobile\..*spec\.ts/, use: { ...devices['Pixel 7'] } },
    {
      name: 'desktop',
      testMatch: /desktop\..*spec\.ts/,
      // Orden explícito: el sorteo del admin va después de que el móvil termine su intento.
      dependencies: ['mobile'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: [
    {
      command: 'npm --prefix ../btc-backend run e2e:server',
      url: `http://localhost:${API_PORT}/health`,
      env: { PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `vite build --outDir dist-e2e && vite preview --outDir dist-e2e --port ${WEB_PORT} --strictPort`,
      url: WEB_URL,
      env: {
        VITE_API_URL: `http://localhost:${API_PORT}/api/v1`,
        VITE_PUBLIC_URL: WEB_URL,
      },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
})
