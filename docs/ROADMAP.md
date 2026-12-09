# BTC · Piñata Digital — ROADMAP

> Plan aprobado el 2026-12-09, copiado como checklist. Cada punto se ejecuta en una sesión limpia
> con el modelo/effort indicado y termina con `/code-review`, este archivo actualizado y el prompt
> de continuación del siguiente punto.

## Estado

| #       | Punto                             | Estado                | Notas              |
| ------- | --------------------------------- | --------------------- | ------------------ |
| 1.0     | Setup y contención de seguridad   | ✅ hecho (2026-12-09) | Ver "Notas de 1.0" |
| 1.1     | Backend: refactor + dominio       | ⬜ pendiente          |                    |
| 1.2     | Front: fundación                  | ⬜ pendiente          |                    |
| 1.3     | Front: flujo móvil                | ⬜ pendiente          |                    |
| 1.4     | Piñata 3D R3F                     | ⬜ pendiente          |                    |
| 1.5     | Front: pantallas desktop          | ⬜ pendiente          |                    |
| 1.6     | Front: panel admin                | ⬜ pendiente          |                    |
| 1.7     | QA, rendimiento, deploy y runbook | ⬜ pendiente          |                    |
| 2.1–2.6 | Fase 2 (post-evento)              | ⬜ pendiente          |                    |

### Pendientes operativos (fuera del código)

- [ ] **Rotar `ADMIN_PASSWORD` en Render** (estuvo expuesta en el bundle JS vía `VITE_ADMIN_PASSWORD`).
- [ ] Borrar `VITE_ADMIN_PASSWORD` de las variables del servicio frontend en Render.
- [ ] Push de las ramas `release/2026` (pendiente de confirmación).

### Reset manual (temporal, hasta el panel admin de 1.6)

Se quitó el reset desde el frontend (exponía la contraseña). Mientras no exista el panel admin,
el reset de un modo (borra usuarios + todos los snapshots de ganadores de ese modo) se hace así,
con la contraseña **ya rotada** y sin guardarla en el historial de la shell:

```bash
read -s ADMIN_PASSWORD && export ADMIN_PASSWORD
curl -X DELETE "$API_URL/api/v1/scores/<mode>/winners/last" -H "x-admin-password: $ADMIN_PASSWORD"
# mode: 0 = desarrollo, 1 = producción. Responde 404 si no hay snapshot.
```

### Notas de 1.0 (2026-12-09)

Hecho:

- Ramas `release/2026` creadas (front desde `origin/btc-2025`, back desde `main`). Sin push.
- Front: fuera `VITE_ADMIN_PASSWORD`, el reset por clic en el logo, `/delete` y `deleteUsers`.
  `npm run build && grep -ri admin dist/` → vacío.
- Back: el reset solo borra usuarios del modo pedido y **todos** los snapshots de ese modo
  (antes `User.deleteMany({})` global y solo el último snapshot). Índice único → `{email, mode}`.
- Tooling: ESLint + Prettier + Vitest en ambos repos (`test`, `test:coverage`); back con
  supertest + mongodb-memory-server. Tests de regresión del reset y del Header.
- Back: TypeScript fijado en 5.9 (TS 6 depreca `baseUrl`, del que depende `tsc-alias`).
  `typecheck` usa `tsconfig.test.json` (incluye tests); el build excluye tests.
- Copy de instrucciones corregido de 90 s → 40 s.

Hallazgos del `/code-review` diferidos a **1.1** (el refactor reemplaza este código):

- [ ] Índice viejo `email_1_mode_1_event_1` sigue en las BDs existentes: con el nuevo modelo
      `Participant` usar `syncIndexes()` / migración que lo elimine (revisar duplicados antes).
- [ ] `getScores` crea el snapshot con check-then-create no atómico (dos pantallas a la vez →
      dos snapshots). El nuevo `draw` debe ser idempotente / con confirmación.
- [ ] `DELETE /:mode/users` deja el snapshot vivo → desaparece con el nuevo `DELETE /admin/event/participants`.
- [ ] `/auth/register` acepta cualquier score y sobrescribe intentos (sin Zod; carrera
      `findOne`→`save` da 500 E11000) → `participants/start|finish`.
- [ ] `GET /scores/:mode` público devuelve emails de ganadores → `/draw/latest` sin emails.
- [ ] Respuestas 500 con `error: err` y `console.log` en controladores legados → `errorHandler` + logger.

Lint front: 7 warnings `react-hooks/exhaustive-deps` en pantallas legadas (se reemplazan en 1.3).

## Decisiones

- **2026-12-09** · Mecánica: agitar 40 s, un intento por correo; la puntuación (>0) es requisito y
  espectáculo. Ganadores por **sorteo aleatorio uniforme** entre quienes jugaron ∩ lista permitida.
  N ganadores = premios activos (33). Juego libre, sin rondas del host.
- **2026-12-09** · Frontend parte de `origin/btc-2025` (no `main`). Backend parte de `main`.
- **2026-12-09** · Piñata 3D modelada en código con R3F + fallback 2D (PNG del Figma).
- **2026-12-09** · Allowlist: import CSV/XLSX, alta/baja individual, plantilla XLSX descargable.
- **2026-12-09** · (1.0) Backend fija TypeScript 5.9 hasta migrar alias sin `baseUrl`.
- **2026-12-09** · (1.0) Mientras no exista el panel admin, el reset se hace por `curl` (ver arriba).

---

## Contexto

El proyecto (frontend `btc/` React+Vite JS, backend `btc-backend/` Express 5 + Mongoose TS) se usará en la **Fiesta de fin de año "Boots & Country" el 14–15 dic 2026** (code freeze: **sáb 13 dic**). Hoy es mié 9 dic → ~4 días efectivos para la Fase 1.

**Mecánica confirmada:** el participante se registra en el móvil, agita el celular **40 s** y acumula puntuación. **Un solo intento por correo.** La puntuación es solo requisito (>0) y espectáculo. Los ganadores salen de un **sorteo aleatorio uniforme**, que el admin lanza cuando quiere, entre quienes jugaron **y** están en la **lista de correos permitidos**. N ganadores = premios activos (hoy 33, `prizes.json`). Juego libre: no hay rondas controladas por el host.

**Hallazgos del análisis (para justificar la limpieza):**

- ⚠️ **Rama real = `origin/btc-2025`** (front). `main` local está desactualizado (rutas y respuestas de API distintas). Todo el trabajo parte de `btc-2025`.
- 🔴 CRÍTICO: `VITE_ADMIN_PASSWORD` va **embebido en el bundle JS** (`Header.jsx`); al hacer clic en el logo se borran los datos. Cualquiera puede leerlo y vaciar la BD → **rotar la contraseña**.
- 🔴 `deleteLastWinnersSnapshotByMode` ejecuta `User.deleteMany({})`, es decir, borra **todos** los usuarios de todos los modos.
- 🟠 `/auth/register` acepta cualquier score sin validar y sobrescribe intentos. Devuelve el objeto de error completo y no usa Zod (aunque está instalado).
- 🟠 `GET /scores/:mode` es público y **expone emails**. El índice único incluye `event`, un campo que no existe en el schema.
- 🟠 `connectDB` traga el error: el servidor arranca sin BD. El CORS está hardcodeado (incluye una IP link-local). `xlsx@0.18.5` tiene CVEs conocidos.
- 🟡 El handler de `devicemotion` hace `setState` a ~60 Hz (re-render continuo). Suma `x+y+z` (los ejes se cancelan) y no tiene fallback cuando `acceleration` es null (algunos Android).
- 🟡 Deps muertas o duplicadas: `@nextui-org/react` (sin uso), `framer-motion` + `motion`. Todo es PNG de texto (no accesible ni editable).
- 🟡 Render free tier → cold start de unos 50 s el día del evento.

**Diseño (Figma `4MK4weu4eJCjDSntza6R20`):** estética western (paleta ink `#160f0e`, rust `#301c16`, gold `#f1ba68`, pale `#ffe2a8`, text `#fff1db`, muted `#d6bfa6`, line `#6a4834`, red `#ffad97`), piñata estrella dorada/azul/roja y 5 PNG de daño.

- Desktop (página `0:1`): 01 Bienvenida · 02 Registro QR · 03 Ronda en juego · 04 Ronda finalizada · 05 Resultados.
- Móvil (página `10:872`): Registro (+ error) · Instrucciones · Cuenta 3-2-1 · Juego · Golpes 1–5 · Piñata rota · Espera · Gracias por participar.
- Componentes (página `10:873`): CTA primario/secundario/texto/deshabilitado, Campo, Puesto, logos, hero, icono de agitar.
- Ignorar lo que es solo del prototipo: "Usar datos de ejemplo", "toca la piñata/botón Golpear", "Ganan quienes rompan en menos tiempo". El copy se ajusta a "40 s / mayor puntuación / sorteo".

---

## Arquitectura objetivo (Fase 1)

### Backend `btc-backend` (rama `release/2026` desde `main`)

```
src/
  config/env.ts            # Zod: valida env al arrancar (fail fast)
  app.ts · server.ts       # server: conecta BD → listen; graceful shutdown
  lib/                     # AppError, asyncHandler, logger, email normalize
  middlewares/             # validate(zod), errorHandler, requireAdmin(JWT Bearer), rateLimit
  modules/
    participants/          # model, schemas, service, controller, routes
    allowlist/             # model AllowedEmail, import CSV/XLSX, plantilla XLSX
    draw/                  # sorteo (crypto.randomInt + Fisher–Yates), snapshot inmutable
    prizes/                # model + seed (script existente adaptado)
    admin/                 # login (ADMIN_PASSWORD → JWT 8h), stats, reset
  tests/                   # vitest + supertest + mongodb-memory-server
```

- **Partición por evento:** el campo `eventSlug` (env `EVENT_SLUG=btc-2026`) reemplaza `mode`. Dev y prod se separan por **BD distinta** (`MONGODB_URI`), no por `mode`. Esto prepara el multi-evento de la Fase 2 sin construirlo todavía.
- **Participant:** `{eventSlug, name, lastname, email(normalizado), status: started|finished, attemptToken(hash), startedAt, finishedAt, score}`. Índice único `{eventSlug, email}`.
- **API pública:**
  - `POST /api/v1/participants/start`: valida con Zod. Si el email ya está `finished` → 409 "Ya participaste". Si está `started` sin score → reemite el token (permite reintentar si se cayó el móvil). Si no existe → crea. Devuelve `attemptToken`.
  - `POST /api/v1/participants/finish {attemptToken, score}`: valida el tiempo transcurrido en servidor (≥ 40 s − tolerancia, ≤ ventana máxima) y la cota de score plausible. Marca `finished`. Es idempotente.
  - `GET /api/v1/draw/latest`: el último sorteo **sin emails** (solo nombre, apellido inicial opcional y premio).
  - `GET /api/v1/stats/public`: conteo de participantes para la pantalla principal.
  - `GET /health`.
- **API admin (JWT):**
  - `POST /admin/login`.
  - `GET /admin/stats`: registrados, finalizados, en lista, elegibles = finalizados ∩ lista.
  - Allowlist: `GET/POST/DELETE /admin/allowlist` (paginado + búsqueda), `POST /admin/allowlist/import` (multer memoria, ≤2 MB, CSV/XLSX, modo merge|replace, reporte de inválidos/duplicados) y `GET /admin/allowlist/template.xlsx`.
  - `GET /admin/participants?inAllowlist=false`: jugadores que no están en la lista, para añadirlos rápido.
  - `POST /admin/draw`: el sorteo; si ya existe uno, requiere `confirm` y marca el anterior como `void`.
  - `GET /admin/draw/export.xlsx`.
  - `DELETE /admin/event/participants`: requiere la frase de confirmación y solo borra el evento actual.
- **Seguridad:** helmet, CORS desde `CORS_ORIGINS` (env), `express-rate-limit` en endpoints públicos, errores sin filtrar internals, `xlsx` desde `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` (parcheado).

### Frontend `btc` (rama `release/2026` desde `origin/btc-2025`)

- Stack: **TypeScript**, React 19, Vite, Tailwind v4 (tokens del Figma como CSS vars en `@theme` → base del theming de la Fase 2), `motion` (`motion/react`), `@tanstack/react-query`, `zod`, `axios`, `sonner`, `qrcode.react`, `three` + `@react-three/fiber` v9 + `@react-three/drei`.
- Se eliminan `@nextui-org/react`, `framer-motion` (duplicado) y `react-confetti-explosion`.

```
src/
  app/            # App, router (lazy routes), providers (QueryClient, Toaster)
  config/env.ts   # VITE_API_URL validado. NUNCA secretos con prefijo VITE_
  lib/api/        # client axios + mapeo de errores, endpoints tipados
  ui/             # Button(primary|secondary|text|disabled), TextField, Card, RankRow, ScreenShell(logo/divisor/footer/fondo), Countdown
  features/
    registration/ # RegisterScreen (+estado de error), schema zod, useStartAttempt
    game/         # gameMachine (reducer: idle→permission→countdown→playing→finished→submitted), useShakeDetector, useGameTimer, screens
    pinata/       # <Pinata> API única: {damage 0..1, hitSignal, broken, variant:'3d'|'2d'}; Pinata3D (lazy) + Pinata2D fallback (PNG Figma)
    display/      # desktop: Welcome, QrRegister, Live, Finished, Results(reveal paginado de 33)
    admin/        # Login, Dashboard, AllowlistTable, ImportDialog(+plantilla), NotInListTable, DrawPanel
  styles/         # tokens.css, fonts
```

- **Shake detector:** acumula en un `ref` la magnitud `√(x²+y²+z²)` sobre un umbral de ruido y usa `accelerationIncludingGravity` como fallback. Cuenta un "golpe" por cada pico. La UI se actualiza vía rAF (~15–20 fps) sin re-renders a 60 Hz. Hace cleanup estricto de listeners y timers.
- **Rutas:**
  - Móvil: `/` registro → `/play` (instrucciones → permiso → 3-2-1 → 40 s → piñata rota → enviar) → `/done`.
  - Desktop: `/display` (01→02→03→04→05).
  - Admin: `/admin` (login con JWT en `sessionStorage`).
  - Detección: `pointer: coarse` + `react-device-detect` como respaldo, con override `?view=`.

### Piñata 3D (R3F, modelada en código)

- **Modelo:** núcleo (disco/lathe) + **5 conos** en estrella + flecos de papel de china (instanced planes, alphaTest, _flutter_ por vertex shader), cordel (Tube sobre CatmullRom) y medallón central. Colores y texturas a partir de la paleta y los PNG del Figma.
- **Iluminación** como el hero: key cálida + rim rojo/azul (`Fuente · Efecto de iluminación`), env con `Lightformer` (sin HDR pesado) y ContactShadows solo en desktop.
- **Animación:**
  - Péndulo amortiguado (idle).
  - Impulso + squash y ráfaga de flecos por golpe.
  - **Daño progresivo** ligado a la puntuación (5 etapas como el Figma: conos que se aflojan, flecos que faltan, grietas).
  - **Rotura a los 40 s**: piezas pre-separadas (5 conos + 2–3 shards del núcleo) con física balística propia (gravedad, velocidad angular, rebote en suelo, sin wasm), explosión de dulces y confeti instanciados, flash y camera shake.
- **Rendimiento:** ≤60k tris en móvil, `dpr` [1, 1.75], `PerformanceMonitor` para degradar (menos partículas, sin sombras), chunk lazy. **Fallback automático a `Pinata2D`** (secuencia PNG del Figma + motion) si no hay WebGL o el rendimiento es bajo. Es la red de seguridad del evento.
- Ruta dev-only `/dev/pinata` con botones golpe / daño+ / romper / reset para iterar.

---

## Fase 1 — Puntos (orden y paralelismo)

Convenciones por punto: TDD (tests primero, ≥80% en lógica), archivos <400 líneas, inmutabilidad, `/code-review` al cerrar el punto y commit convencional. Al final de cada punto se actualiza `docs/ROADMAP.md` (repo `btc`) con un checklist y se entrega el **prompt de continuación**.

| #   | Punto                                                              | Modelo · effort     | Día             | Depende              |
| --- | ------------------------------------------------------------------ | ------------------- | --------------- | -------------------- |
| 1.0 | Setup y contención de seguridad                                    | Sonnet 5.5 · medium | Jue 10 AM       | —                    |
| 1.1 | Backend: refactor + dominio (participants, allowlist, draw, admin) | Opus 5.5 · high     | Jue 10          | 1.0                  |
| 1.2 | Front: fundación (TS, tokens Figma, assets, UI kit, router, api)   | Sonnet 5.5 · medium | Jue 10 PM       | 1.0                  |
| 1.3 | Front: flujo móvil (registro → juego 40 s → espera) con Pinata2D   | Sonnet 5.5 · high   | Vie 11          | 1.1, 1.2             |
| 1.4 | Piñata 3D R3F: modelo + golpes + daño + rotura + fallback          | Opus 5.5 · xhigh    | Vie 11–Sáb 12   | 1.2 (paralelo a 1.3) |
| 1.5 | Front: pantallas desktop (display)                                 | Sonnet 5.5 · medium | Sáb 12          | 1.2, 1.4             |
| 1.6 | Front: panel admin (lista, import/plantilla, sorteo, reset)        | Sonnet 5.5 · medium | Sáb 12          | 1.1, 1.2             |
| 1.7 | QA, rendimiento, deploy y runbook del evento                       | Opus 5.5 · high     | Sáb 13 (freeze) | todo                 |

**Recorte de emergencia** (si el viernes por la noche 1.4 va atrasado): se lanza con `Pinata2D` mejorado (PNG de daño del Figma + motion) y 3D solo en desktop. La API `<Pinata>` permite el cambio sin tocar pantallas.

### 1.0 Setup y contención de seguridad

- [x] Crear ramas `release/2026` (front desde `origin/btc-2025`, back desde `main`).
- [x] **Quitar `VITE_ADMIN_PASSWORD`** y el borrado por clic en el logo. Avisar al usuario que **rote `ADMIN_PASSWORD`** en Render.
- [x] Quitar `User.deleteMany({})` global.
- [x] `.env.example` en ambos repos. Prettier, ESLint y vitest configurados. `CLAUDE.md` por repo con convenciones y comandos. `docs/ROADMAP.md` con este plan como checklist.

### 1.1 Backend

- [ ] Estructura modular de arriba. Env con Zod. `server.ts` falla si no conecta la BD.
- [ ] Módulos participants, allowlist, draw, prizes y admin, con endpoints y reglas descritas arriba.
- [ ] Migrar los seeds a TS (`tsx`). Rate limit. CORS por env. `/health`.
- [ ] Tests:
  - [ ] Unit: sorteo (distribución y no repetición, N = premios, solo elegibles), normalización de emails, validación de intento (tiempo y score), parser de import (CSV/XLSX, inválidos, duplicados).
  - [ ] Integración: supertest + mongodb-memory-server en todos los endpoints.

### 1.2 Front fundación

- [ ] Migrar a TS y Tailwind v4. Tokens y fuentes con `get_design_context` y `get_variable_defs` del Figma; las fuentes salen del nodo de texto (título western + sans condensada).
- [ ] Exportar assets con `download_assets`: hero master, logo BTC, logo Boots & Country, PNG de piñata ×5, icono agitar y texturas. Optimizar a WebP/AVIF; el hero va con `srcset`.
- [ ] UI kit según los símbolos `3:17`–`3:34`. Router con lazy routes. API client tipado + React Query. Quitar deps muertas y PNG-texto.

### 1.3 Flujo móvil

- [ ] Pantallas del Figma `10:872`: registro + error inline, instrucciones (permiso iOS en el clic de "Comenzar"), cuenta 3-2-1, juego (tiempo restante + puntuación + golpes), piñata rota con score + "Continuar" (`finish`), espera y "ya participaste" (409).
- [ ] `gameMachine` + `useShakeDetector` + `useGameTimer` con tests unitarios (mock de `DeviceMotionEvent`).
- [ ] Persistencia de `attemptToken` en `sessionStorage` para reanudar.

### 1.4 Piñata 3D

- [ ] Lo descrito en la sección "Piñata 3D".
- [ ] Tests: lógica pura (`damage.ts` stage mapping, física de fragmentos determinista con seed) y smoke test de montaje.
- [ ] Verificación visual en `/dev/pinata` (capturas con chrome-devtools) y perf trace en móvil emulado (CPU 4× throttle).

### 1.5 Desktop display

- [ ] 01 Bienvenida (hero + piñata 3D idle) → 02 QR (generado desde `VITE_PUBLIC_URL`, no PNG) → 03 en vivo (contador de participantes con polling cada 5 s) → 04 "Terminó la ronda" + "Conocer resultados" → 05 Resultados.
- [ ] Resultados: reveal animado de 33 ganadores en páginas de 12 con nombre + hotel del premio. Si aún no hay sorteo → toast "El sorteo aún no se realiza".

### 1.6 Panel admin

- [ ] Login y dashboard de stats.
- [ ] Tabla de lista: búsqueda, alta y baja individual. Import CSV/XLSX con preview del reporte y modo merge/replace. Botón **"Descargar plantilla XLSX"**.
- [ ] Pestaña "Jugaron pero no están en la lista" (con botón añadir).
- [ ] Sorteo: confirmación doble, re-sorteo que anula el anterior y export XLSX de ganadores.
- [ ] Reset del evento con frase de confirmación.

### 1.7 QA y despliegue

- [ ] Playwright e2e:
  - [ ] Registro → juego (motion simulado) → finish → espera.
  - [ ] Segundo intento → "ya participaste".
  - [ ] Admin: import → sorteo → display de resultados.
- [ ] Pruebas reales en iOS Safari y Android Chrome (permiso de sensores). Lighthouse móvil.
- [ ] Carga con `autocannon` (≈300 registros concurrentes). Índices Mongo verificados.
- [ ] Render: instancia **sin sleep** (plan pago o cron keep-alive a `/health`) y variables nuevas.
- [ ] Backup: export de participantes. `docs/RUNBOOK.md` del día del evento: URLs, orden de pantallas, cómo sortear y cómo hacer rollback al 2D.

---

## Fase 2 — Escalabilidad, multi-evento y diseño editable (post-evento)

| #   | Punto                                                          | Modelo · effort     |
| --- | -------------------------------------------------------------- | ------------------- |
| 2.1 | Auditoría técnica y propuesta de arquitectura                  | Opus 5.5 · high     |
| 2.2 | Dominio multi-evento + usuarios admin con roles                | Opus 5.5 · high     |
| 2.3 | Motor de temas editable (colores, fuentes, logo, fondos, copy) | Sonnet 5.5 · high   |
| 2.4 | Configurador de piñatas (formas/colores/texturas paramétricas) | Opus 5.5 · xhigh    |
| 2.5 | Gestión de premios en el panel (CRUD + import XLSX)            | Sonnet 5.5 · medium |
| 2.6 | CI/CD, observabilidad, documentación y QA                      | Sonnet 5.5 · medium |

- [ ] **2.1** Monorepo pnpm/Turborepo con paquete compartido `@btc/contracts` (schemas Zod y tipos). GitHub Actions (lint, test, build). Entorno staging. Sentry. Evaluar el hosting (Render vs Fly/Vercel + Atlas) y el almacenamiento de assets (R2/S3).
- [ ] **2.2** Modelo `Event` `{slug, name, status, startsAt, endsAt, settings: {durationSec, winnersCount, minScore}}`, con todas las colecciones scopeadas. Rutas `/e/:slug`. `AdminUser` con bcrypt (ya está en deps) y roles owner|operator.
- [ ] **2.3** `Theme` por evento → CSS vars en runtime (los tokens ya están en vars desde 1.2), subida de assets, plantillas de copy y **preview en vivo** en el panel.
- [ ] **2.4** `PinataConfig` (forma: estrella/burro/clásica; paleta; densidad de flecos; textura) consumido por el componente 3D paramétrico, con presets.
- [ ] **2.5** Premios por evento editables.
- [ ] **2.6** README y docs, tests e2e multi-evento.

---

## Archivos críticos

- Backend: `src/app.ts`, `src/index.ts`, `src/db.ts`, `src/config.ts`, `src/controllers/*.ts`, `src/schemas/*.ts`, `src/middlewares/requireAdminPassword.ts`, `src/scripts/seed-*.mjs` → se reemplazan por `src/modules/**`.
- Frontend (`btc-2025`): `src/App.jsx`, `src/screens/{Home,Activity,Wait,Results,Delete}.jsx`, `src/components/{Header,Background,Instructions,Alert}.jsx`, `src/components/desktop/*.jsx`, `src/api/*.js`, `src/utils/index.js`, `public/*.png` → se reemplazan por `src/{app,ui,features,lib}/**`.
- Se reutiliza: la lógica de permisos iOS de `screens/Activity.jsx` (`grantPermissions`), el patrón de snapshot de `winnersSnapshot.schema.ts` (ahora `Draw`), el upsert por bulkWrite de `seed-prizes.mjs` y `prizes.json`.

## Verificación end-to-end

1. `npm test` en ambos repos (cobertura ≥80% en módulos de dominio) y `npm run build` sin errores.
2. Local: back `npm run dev` + front `npm run dev`. Emular móvil con chrome-devtools (`emulate` + `DeviceMotionEvent` inyectado) y completar el flujo. Comparar capturas contra los frames del Figma (`get_screenshot`).
3. Admin: importar la plantilla con 40 emails, seed de 40 participantes (20 en lista), sortear → 20 elegibles y N = min(premios, elegibles). Re-sorteo anula el anterior. Export XLSX correcto.
4. Seguridad: `grep -r "ADMIN" dist/` vacío. Endpoints admin → 401 sin JWT. `/draw/latest` sin emails.
5. Dispositivos reales iOS y Android en la URL de staging en Render. Perf trace de la piñata ≥45 fps en un móvil medio; si no, verificar el fallback 2D.
6. Ensayo general el sáb 13 con el runbook.

---

## Prompts de continuación (sesión limpia)

> Cada sesión termina actualizando `btc/docs/ROADMAP.md` y entregando el prompt del siguiente punto, con los ajustes reales. Plantilla base:

```
Proyecto BTC (frontend /Users/pablojimenez/Projects/BTC/btc, backend /Users/pablojimenez/Projects/BTC/btc-backend), rama release/2026 en ambos.
Lee btc/docs/ROADMAP.md (plan completo y estado) y el CLAUDE.md de cada repo.
Ejecuta el PUNTO <X.Y> — <título>. Alcance: <bullets del punto>.
Figma: fileKey 4MK4weu4eJCjDSntza6R20 (Desktop 0:1, Móvil 10:872, Componentes 10:873).
Reglas: TDD, ≥80% cobertura en lógica, archivos <400 líneas, inmutabilidad, /code-review al cerrar, commit convencional.
Al terminar: marca el punto en ROADMAP.md, resume lo hecho/pendiente y dame el prompt del siguiente punto.
Modelo sugerido: <modelo · effort>.
```

Primer prompt (Punto 1.0, Sonnet 5.5 · medium): la plantilla con X.Y = 1.0. Debe además **copiar este plan a `btc/docs/ROADMAP.md`** como checklist.
