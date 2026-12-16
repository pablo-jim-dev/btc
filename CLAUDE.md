# BTC · Piñata Digital — Frontend

App de la piñata digital para la fiesta "Boots & Country" (14–15 dic 2026). El participante se
registra en el móvil, agita el celular 40 s y suma puntuación. Los premios son para las mejores
puntuaciones entre quienes jugaron y están en la lista de correos permitidos (en la app y la API se
sigue llamando «sorteo», pero no hay azar). La puntuación solo se muestra en la pantalla de resultados.

- Backend: `../btc-backend` (Express 5 + Mongoose, TS).
- Plan y estado: **`docs/ROADMAP.md`** (léelo antes de empezar un punto).
- Rama de trabajo: `release/2026` (sale de `origin/btc-2025`; `main` está desactualizado).
- Figma: fileKey `4MK4weu4eJCjDSntza6R20` (Desktop `0:1`, Móvil `10:872`, Componentes `10:873`).

## Stack

TypeScript 5.9, React 19, Vite 6, Tailwind v4 (tokens del Figma en `src/styles/tokens.css`),
react-router 7, `@tanstack/react-query`, `zod` 4, `axios`, `sonner`, `motion` (`motion/react`),
`react-device-detect`, `qrcode.react`, `three` + `@react-three/fiber` v9 + `@react-three/drei`.
Tests: Vitest + Testing Library. Alias `@/*` → `src/*`.

## Comandos

```bash
npm run dev            # Vite dev server (valores por defecto en .env.development)
npm run build          # tsc -b + vite build → dist/ (falla sin VITE_API_URL y VITE_PUBLIC_URL)
npm run typecheck
npm run lint           # ESLint (typescript-eslint)
npm run format         # Prettier --write (format:check para CI)
npm test               # Vitest (jsdom + Testing Library)
npm run test:watch
npm run test:coverage  # cobertura v8 (umbral 80%)
DEV_HTTPS=true npm run dev -- --host   # HTTPS local para probar sensores en un móvil real
npm run e2e            # Playwright: arranca ../btc-backend (e2e:server, Mongo en memoria) y
                       # `vite preview` con la CSP de Render; ~1 min (la ronda dura 40 s de verdad)
npm run e2e:ui         # igual, con la UI de Playwright
npm run headers:render -- <VITE_API_URL>   # cabeceras de seguridad para el dashboard de Render
```

Primera vez: `npx playwright install chromium`. Los e2e viven en `e2e/` (`support/test.ts`
falla ante violaciones de CSP o errores de página; `support/motion.ts` simula el acelerómetro).

Despliegue: **`docs/DEPLOY.md`**. Día del evento: **`docs/RUNBOOK.md`**. Pruebas en móviles reales
y proyector: **`docs/QA-DISPOSITIVOS.md`**. `VITE_PINATA_3D=off` fuerza la piñata 2D (rollback).

Móvil real contra el backend local (misma red; `<ip>` = IP de la Mac). Sin el proxy, el móvil
llamaría a su propio `localhost`:

```bash
DEV_HTTPS=true DEV_API_PROXY=http://localhost:3000 \
  VITE_API_URL=https://<ip>:5173/api/v1 VITE_PUBLIC_URL=https://<ip>:5173 npm run dev -- --host
```

Verificación de seguridad tras cada build: `npm run build && grep -ri "admin" dist/` solo puede
mostrar nombres de rutas y pantallas, **nunca** contraseñas, tokens ni secretos.

## Estructura (Fase 1)

```
src/
  app/            # App, routes (lazy), providers (QueryClient, Toaster), error de ruta
  config/         # envSchema.ts (zod, también valida en el build) · env.ts · securityHeaders.ts (CSP)
  lib/api/        # client + errors (ApiError.code) · schemas/ · endpoints/ · hooks/ · adminSession
  lib/safeStorage # sessionStorage que no rompe si el navegador lo bloquea
  ui/             # Button, TextField, ErrorText, Card, RankRow, ScreenShell, Title, Countdown, HeroImage, Modal
  assets/         # recursos del Figma optimizados; importar desde `@/assets`
  features/
    registration/ # RegisterScreen, schema zod, enterGame (recarga en iOS)
    game/         # gameMachine (reducer), shake (puro), useShakeDetector, useGameTimer, useWakeLock,
                  # attemptStore (sessionStorage), pantallas
    pinata/       # <Pinata> {damage, hitSignal, broken, variant:'3d'|'2d'}; damage.ts + Pinata2D (3D en 1.4)
    display/      # desktop: Welcome, QrRegister, Live, Finished, Results
    admin/        # Login, StatsSummary y pestañas: AllowlistPanel (+ImportDialog), NotInListPanel,
                  # DrawPanel, EventPanel; adminErrors (copy por error.code)
  styles/         # tokens.css (@theme), index.css, fonts.ts
  test/           # setup, mockAdapter (axios), fixtures de docs/API.md
```

Rutas: móvil `/` → `/play` → `/done`; desktop `/display`; admin `/admin`; dev `/dev/pinata`.
Las rutas móviles redirigen a `/display` en escritorio; `?view=mobile|desktop` lo fuerza.
Los tests viven junto al código (`*.test.ts(x)`).

- Las pantallas usan los hooks de `@/lib/api/hooks/*`; el copy de errores se decide por
  `error.code` (`isApiError(error, 'ALREADY_PLAYED')`), nunca por el texto.
- Las clases de color y tipografía salen de los tokens (`bg-rust`, `text-gold`, `font-display`,
  `text-eyebrow`…): no escribir hex sueltos.
- Sin `window.confirm|alert`: los diálogos usan `ui/Modal` (`<dialog>` nativo).

## Reglas

- **TDD**: test primero (RED → GREEN → refactor). Cobertura **≥80%** en lógica
  (máquina de estados, detector de agitado, timers, mapeos de API, daño de la piñata).
- Archivos **<400 líneas**, funciones <50 líneas, sin anidamiento profundo.
- **Inmutabilidad**: nunca mutar estado ni props; reducers puros.
- **Nunca secretos con prefijo `VITE_`**: todo `VITE_*` acaba en el bundle público. La
  autenticación admin va por JWT emitido por el backend (en `sessionStorage`).
- Sin `console.log` en código de producción.
- Commits convencionales (`feat|fix|refactor|docs|test|chore|perf|ci: …`). No hacer push sin
  confirmación del usuario.
- Al cerrar un punto: `/code-review`, marcar el punto en `docs/ROADMAP.md` y dar el prompt de
  continuación del siguiente punto.
