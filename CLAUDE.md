# BTC · Piñata Digital — Frontend

App de la piñata digital para la fiesta "Boots & Country" (14–15 dic 2026). El participante se
registra en el móvil, agita el celular 40 s y suma puntuación. El admin lanza un sorteo aleatorio
entre quienes jugaron y están en la lista de correos permitidos.

- Backend: `../btc-backend` (Express 5 + Mongoose, TS).
- Plan y estado: **`docs/ROADMAP.md`** (léelo antes de empezar un punto).
- Rama de trabajo: `release/2026` (sale de `origin/btc-2025`; `main` está desactualizado).
- Figma: fileKey `4MK4weu4eJCjDSntza6R20` (Desktop `0:1`, Móvil `10:872`, Componentes `10:873`).

## Stack

Actual (legado `btc-2025`): React 18 + Vite 6 (JS), Tailwind v3, react-router 7, axios, sonner,
framer-motion/motion, react-device-detect.

Objetivo (punto 1.2): TypeScript, React 19, Tailwind v4 (tokens del Figma en `@theme`),
`motion/react`, `@tanstack/react-query`, `zod`, `axios`, `sonner`, `qrcode.react`,
`three` + `@react-three/fiber` v9 + `@react-three/drei`. Se eliminan `@nextui-org/react`,
`framer-motion` y `react-confetti-explosion`.

## Comandos

```bash
npm run dev            # Vite dev server
npm run build          # build de producción → dist/
npm run lint           # ESLint
npm run format         # Prettier --write (format:check para CI)
npm test               # Vitest (jsdom + Testing Library)
npm run test:watch
npm run test:coverage  # cobertura v8
```

Verificación de seguridad tras cada build: `npm run build && grep -ri "admin" dist/` debe estar vacío.

## Estructura objetivo (Fase 1)

```
src/
  app/            # App, router (lazy routes), providers (QueryClient, Toaster)
  config/env.ts   # VITE_API_URL validado con zod
  lib/api/        # cliente axios + mapeo de errores, endpoints tipados
  ui/             # Button, TextField, Card, RankRow, ScreenShell, Countdown
  features/
    registration/ # RegisterScreen, schema zod, useStartAttempt
    game/         # gameMachine (reducer), useShakeDetector, useGameTimer, pantallas
    pinata/       # <Pinata> {damage, hitSignal, broken, variant:'3d'|'2d'}; Pinata3D lazy + Pinata2D
    display/      # desktop: Welcome, QrRegister, Live, Finished, Results
    admin/        # Login, Dashboard, AllowlistTable, ImportDialog, NotInListTable, DrawPanel
  styles/         # tokens.css, fuentes
  test/           # setup de Vitest
```

Rutas: móvil `/` → `/play` → `/done`; desktop `/display`; admin `/admin`; dev `/dev/pinata`.
Los tests viven junto al código (`*.test.tsx`).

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
