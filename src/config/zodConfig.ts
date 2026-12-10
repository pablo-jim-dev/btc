import { z } from 'zod'

/**
 * Sin JIT: al construir el primer `z.object`, zod sondea `new Function('')` y la CSP de
 * producción (`script-src 'self'`, sin eval) lo denuncia como violación en cada carga.
 * Efecto de módulo: `main.tsx` lo importa **el primero**, antes que cualquier esquema.
 */
z.config({ jitless: true })
