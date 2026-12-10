import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import mkcert from 'vite-plugin-mkcert'
import { defineConfig } from 'vitest/config'
import { parsePublicEnv } from './src/config/envSchema'

export default defineConfig(({ command, mode }) => {
  // El build falla aquí (y no en el móvil de un invitado) si falta o sobra una variable VITE_*.
  if (command === 'build') parsePublicEnv(loadEnv(mode, process.cwd(), 'VITE_'))

  return {
    plugins: [
      react(),
      tailwindcss(),
      // `DEV_HTTPS=true npm run dev -- --host` para probar sensores en un móvil real.
      process.env.DEV_HTTPS === 'true' && mkcert(),
    ],
    // Móvil real: la API local es HTTP y desde HTTPS se llama a través de este proxy.
    // DEV_API_PROXY=http://localhost:3000 VITE_API_URL=https://<ip>:5173/api/v1 (ver CLAUDE.md)
    server: process.env.DEV_API_PROXY
      ? { proxy: { '/api': { target: process.env.DEV_API_PROXY, changeOrigin: true } } }
      : undefined,
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      env: {
        VITE_API_URL: 'http://api.test/api/v1',
        VITE_PUBLIC_URL: 'http://app.test',
      },
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.*', 'src/test/**', 'src/main.tsx', 'src/**/*.d.ts'],
        reporter: ['text', 'html'],
        thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  }
})
