import { parsePublicEnv } from './envSchema'

// Referencias explícitas: pasar `import.meta.env` entero haría que Vite incrustara en el
// bundle TODAS las variables VITE_* definidas en el entorno.
export const env = parsePublicEnv({
  VITE_API_URL: import.meta.env.VITE_API_URL,
  VITE_PUBLIC_URL: import.meta.env.VITE_PUBLIC_URL,
  VITE_PINATA_3D: import.meta.env.VITE_PINATA_3D,
})
