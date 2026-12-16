# BTC · Piñata Digital — ROADMAP

> Plan aprobado el 2026-12-09, copiado como checklist. Cada punto se ejecuta en una sesión limpia
> con el modelo/effort indicado y termina con `/code-review`, este archivo actualizado y el prompt
> de continuación del siguiente punto.

## Estado

| #       | Punto                               | Estado                 | Notas                                                   |
| ------- | ----------------------------------- | ---------------------- | ------------------------------------------------------- |
| 1.0     | Setup y contención de seguridad     | ✅ hecho (2026-12-09)  | Ver "Notas de 1.0"                                      |
| 1.1     | Backend: refactor + dominio         | ✅ hecho (2026-12-09)  | Ver "Notas de 1.1"                                      |
| 1.2     | Front: fundación                    | ✅ hecho (2026-12-09)  | Ver "Notas de 1.2"                                      |
| 1.3     | Front: flujo móvil                  | ✅ hecho (2026-12-09)  | Ver "Notas de 1.3"                                      |
| 1.4     | Piñata 3D R3F                       | ✅ hecho (2026-12-09)  | Ver "Notas de 1.4"                                      |
| 1.5     | Front: pantallas desktop            | ✅ hecho (2026-12-09)  | Ver "Notas de 1.5"                                      |
| 1.6     | Front: panel admin                  | ✅ hecho (2026-12-09)  | Ver "Notas de 1.6"                                      |
| 1.7     | QA, rendimiento, deploy y runbook   | ✅ código (2026-12-10) | Ver "Notas de 1.7": desplegado, faltan pruebas reales   |
| 1.8     | Ajustes del cliente                 | ✅ hecho (2026-12-11)  | Ver "Notas de 1.8": desplegado; falta anotar iPhone     |
| 1.9     | Premios en el panel (import)        | ✅ hecho (2026-12-15)  | Ver "Notas de 1.9": desplegado; falta revisar premios   |
| 1.10    | Botón de ensayo (jugadas simuladas) | ✅ hecho (2026-12-15)  | Ver "Notas de 1.10": desplegado; falta probar en /admin |
| 1.11    | Sortear desde "Conocer resultados"  | ✅ hecho (2026-12-15)  | Ver "Notas de 1.11": desplegado; falta probar el botón  |
| 1.12    | Premiación por puntuación           | ✅ hecho (2026-12-15)  | Ver "Notas de 1.12": desplegado; falta probar el botón  |
| 2.1–2.6 | Fase 2 (post-evento)                | ⬜ pendiente           |                                                         |

### Pendientes operativos (fuera del código)

- [x] **Rotar `ADMIN_PASSWORD` en Render** (estuvo expuesta en el bundle JS vía `VITE_ADMIN_PASSWORD`).
- [x] Borrar `VITE_ADMIN_PASSWORD` de las variables del servicio frontend en Render (seguía ahí;
      borrada de verdad el 2026-12-10 con el deploy de 1.7).
- [x] Push de las ramas `release/2026` (2026-12-09).
- [x] Push de los commits de 1.7 (front y back) (2026-12-10).
- [ ] **Confirmar vigencias de los premios**: 23 de 33 en `prizes.json` tienen `vigencia` anterior
      al evento. Luego `seed-prizes` contra producción (`docs/DEPLOY.md`).
- [ ] **Confirmar la fecha del freeze**: el plan dice "sáb 13 dic", pero el 13 de dic de 2026 es
      **domingo** (el sábado es el 12). El evento es lun 14 – mar 15.
- [x] Render (2026-12-10): back `btc-backend-vwz3.onrender.com` (plan Starter, sin sleep) y front
      `btc-v9k8.onrender.com` desde `release/2026`, Auto-Deploy off, `/health`, variables nuevas
      (`JWT_SECRET` generado por Render), `VITE_API_URL_LOCAL` y `VITE_ADMIN_PASSWORD` borradas,
      6 cabeceras y rewrite. Índices OK y 33 premios sembrados desde la Shell de Render.
- [x] Push y deploy de `8cca4dc` (detector de golpes + golpes visibles) y comprobado en producción
      (2026-12-11, por hash del bundle). Ronda real en iPhone: **156 golpes en 40 s** agitando fuerte
      (antes del fix eran 7) y la piñata se rompe.
- [x] Push y deploy de los ajustes del cliente (1.8) (front `d0693f4` + `6536ff3`, back `cca61c4`),
      2026-12-11. Comprobado desde fuera: `/health`, rutas nuevas con 401, preflight `PATCH`,
      bundle `index-RSSRn3kz.js` igual al build local.
- [x] Lista permitida importada en producción (2026-12-14, confirmado por el usuario).
- [ ] **Ronda en iPhone con 1.8**: la jugó el usuario el 2026-12-11; falta anotar el resultado
      (sin cifra de golpes, «¡Sigue agitando!», golpes fuertes dentro del encuadre) en
      `docs/QA-DISPOSITIVOS.md`.
- [ ] **Probar en producción el flujo Reiniciar → Ejecuciones → Eliminar** (no se ha ejercitado:
      requiere la contraseña de admin) y **confirmar con el cliente la interpretación de «ejecutados»**.
- [ ] Pruebas en Android real y con una segunda persona + calibrar `HIT_THRESHOLD` (hoy 10;
      `docs/QA-DISPOSITIVOS.md`). El iPhone ya dio una ronda real.
- [ ] Ensayo con proyector y runbook (`docs/RUNBOOK.md`). Después: reiniciar el evento (archiva) y
      eliminar la ejecución de prueba desde Ejecuciones.

### Notas de 1.0 (2026-12-09)

Hecho:

- Ramas `release/2026` creadas (front desde `origin/btc-2025`, back desde `main`) y publicadas en origin.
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

- [x] Índice viejo `email_1_mode_1_event_1` → `migrate()` (al arrancar y `npm run db:migrate`) lo
      borra de `users` (y `email_1_mode_1`). `Participant` vive en `participants` (colección nueva,
      sin duplicados heredados); `syncIndexes()` crea `{eventSlug, email}` único.
- [x] Snapshot no atómico → `POST /admin/draw`: índice parcial único "un sorteo `active` por evento",
      `409 DRAW_EXISTS` sin `confirm`, re-sorteo anula el anterior (compare-and-set). Test con 5
      peticiones concurrentes → 1 activo.
- [x] `DELETE /:mode/users` → `DELETE /admin/event/participants` borra participantes **y sorteos** del evento.
- [x] `/auth/register` → `participants/start|finish` con Zod, upsert atómico (reintento ante E11000),
      score validado en servidor y `finish` idempotente.
- [x] Emails públicos → `GET /draw/latest` solo nombre + inicial del apellido + premio (test lo verifica).
- [x] `error: err` / `console.log` → `errorHandler` (sin internals) + logger JSON. Sin `console.*` en `src/`.

Lint front: 7 warnings `react-hooks/exhaustive-deps` en pantallas legadas (se reemplazan en 1.3).

### Notas de 1.1 (2026-12-09)

Hecho (backend `release/2026`, contrato en `btc-backend/docs/API.md`):

- Estructura `src/{config,lib,middlewares,modules/*,scripts,tests}`. `config/env.ts` (Zod, fail fast:
  `MONGODB_URI`, `ADMIN_PASSWORD` ≥8, `JWT_SECRET` ≥32, `EVENT_SLUG`, `CORS_ORIGINS`; opcionales
  `PORT`, `TRUST_PROXY`, `LOG_LEVEL`). `server.ts`: env → conecta → `migrate()` → listen; sin BD sale
  con código 1; SIGTERM/SIGINT cierran HTTP + Mongo (timeout 10 s).
- API pública: `participants/start|finish`, `draw/latest`, `stats/public`, `/health`. Admin (JWT HS256
  8 h, `aud=btc-admin`): login, stats, allowlist CRUD + import (`merge|replace`, `dryRun` para preview)
  - plantilla, participants (`inAllowlist`), draw + export, reset con frase `BORRAR <slug>`.
- Seguridad: helmet, CORS por env, rate limit (start/finish 600/min/IP por el NAT del recinto;
  lecturas 300/min; login 10 fallos/15 min), `trust proxy` 1, JSON ≤20 kB, comparación de contraseña
  en tiempo constante, token de intento de 256 bits guardado como SHA-256, xlsx 0.20.3 del CDN,
  `npm audit` = 0. Deps fuera: `bcrypt`, `morgan`, `cookie-parser`, `crypto-js` (bcrypt vuelve en 2.2).
- Seeds en TS: `seed:prizes` (bulkWrite por rank + Zod sobre `prizes.json`, `--reset` ya no vacía
  antes de insertar) y `seed:participants` (40/20 para la verificación 3; bloqueado en prod).
- Tests: 191 (unit + integración en todos los endpoints, concurrencia de start y de draw, 401 sin
  JWT/expirado/forjado/`alg:none`, `/draw/latest` sin emails). Cobertura ≈97 % líneas; lógica de
  dominio ≥98 %. Smoke real de `dist/server.js` (flujo de 40 s, admin, reset, shutdown).
- `/code-review` (high): 2 importantes corregidos con test — re-sorteo que fallaba al guardar dejaba
  el evento sin sorteo activo (ahora se restaura el anterior) y doble `start` dejaba a la 1.ª respuesta
  con un token inválido (gracia de 10 s para el token anterior; valores de usuario en `$literal` en el
  pipeline). 7 nits corregidos: ruta completa en logs, `exposedHeaders` CORS, limitador por ruta, TTL
  JWT único, columna Clasificación en el export, args del seed validados, `.prettierignore`.

**Breaking change (lo resuelve 1.3):** se retiraron `/api/v1/auth/*` y `/api/v1/scores/*`. El front
(`src/api/endpoints.js`) aún los usa → **no desplegar `release/2026` del back sobre el servicio que sirve
el front viejo** hasta que 1.3 esté listo. En Render: `npm start` ahora corre `dist/server.js` y hay
que añadir `JWT_SECRET`, `EVENT_SLUG=btc-2026`, `CORS_ORIGINS` antes de desplegar.

Pendiente / para puntos siguientes:

- 1.2: cliente tipado según `docs/API.md` (error `{error:{code,message,details}}`).
- 1.3: llamar `start` al registrar, guardar `attemptToken` en `sessionStorage`, `finish` con
  score entero 1..1000 tras ≥38 s; manejar `409 ALREADY_PLAYED`, `410 ATTEMPT_EXPIRED` (→ `start`),
  `422 TOO_EARLY|INVALID_SCORE`.
- 1.7: keep-alive a `/health`; tras el evento se pueden borrar las colecciones legadas `users` y
  `winnerssnapshots` (la migración solo quita su índice).

### Notas de 1.2 (2026-12-09)

Hecho (front `release/2026`):

- TypeScript 5.9 + React 19 + Tailwind v4. Fuera `@nextui-org/react`, `framer-motion`,
  `react-confetti-explosion`, las pantallas JS y los PNG-texto. `npm audit` = 0.
- Tokens del Figma en `src/styles/tokens.css`. Fuentes autoalojadas: **Rye** (título western),
  **Barlow Condensed** (rótulos y CTA), **Barlow** (texto).
- Assets en `src/assets` (índice `@/assets`): hero AVIF/WebP en 4 anchos, master, logos, piñata ×5
  (480/960), icono agitar, texturas. 35 MB de originales → 2,5 MB.
- UI kit en `src/ui`: Button, TextField, ErrorText, Card, RankRow, ScreenShell (móvil y desktop),
  Title, Countdown, HeroImage.
- `src/app`: rutas lazy (`/dev/pinata` fuera del build de producción), QueryClient + Toaster.
- `src/config`: `VITE_API_URL` (termina en `/api/v1`) y `VITE_PUBLIC_URL` validadas al arrancar y
  **al compilar**; cualquier `VITE_*PASSWORD|SECRET|TOKEN|KEY|CREDENTIAL` rompe el build.
- `src/lib/api`: `ApiError` con `code`, respuestas validadas con zod, todos los endpoints de
  `docs/API.md`, sesión admin en `sessionStorage` (se borra con un 401), descargas `.xlsx` por blob y
  hooks de React Query.
- Probado en navegador contra el backend local (Mongo en memoria + seeds): todos los endpoints,
  incluido `finish` a los 40 s; capturas comparadas con los frames de Figma.
- `/code-review` (high): 2 importantes y 4 menores, todos corregidos (con test salvo la
  tipografía): tras un reset el sorteo borrado seguía en pantalla; el timeout de 30 s era menor que
  el arranque en frío de Render (ahora 75 s); sin red las mutaciones quedaban en pausa; con la sesión
  admin caducada los correos seguían en caché; `aria-describedby` y tamaños de texto fuera de tokens.
- El MCP oficial de Figma agotó el cupo del plan Starter tras una consulta; tokens y assets se
  leyeron con `figma-console` (Desktop Bridge, solo lectura).

Para puntos siguientes:

- Las rutas son pantallas provisionales (`PlaceholderScreen`).
- Código legado de referencia: `git show origin/btc-2025:src/screens/Activity.jsx`
  (`grantPermissions`, permiso de sensores en iOS).
- 1.3: sin red, `start` y `finish` fallan con `NETWORK_ERROR` (no se pausan): la pantalla debe
  ofrecer "Reintentar" y conservar el `attemptToken` y la puntuación.
- 1.3: falta la detección móvil/desktop (`pointer: coarse` + `react-device-detect`, `?view=`).
- 1.3 y 1.5: **el copy no puede prometer que la puntuación decide quién gana ni que habrá tabla de
  puntajes** (la API no la expone; los ganadores salen por sorteo). Además de lo ya anotado en
  "solo del prototipo", instrucciones `3:288` dice "Los puntajes más altos aparecerán en la
  pantalla principal": cambiarlo.
- 1.7: en Render (front) definir `VITE_API_URL` y `VITE_PUBLIC_URL` y borrar `VITE_API_URL_LOCAL`
  (sin ellas el build falla y sigue sirviendo el despliegue anterior); rewrite SPA `/*` →
  `/index.html`; cabeceras CSP.
- Datos (fuera del código): 23 de los 33 premios de `prizes.json` tienen `vigencia` anterior al
  evento. Confirmarlo con quien facilita la lista antes del sorteo.

### Notas de 1.3 (2026-12-09)

Hecho (front `release/2026`):

- `/` → `/play` → `/done` según los frames móviles. `gameMachine` (reducer puro), `shake.ts` (un
  golpe por pico), `useShakeDetector` (UI a ~18 fps por rAF), `useGameTimer` (contra el reloj),
  `useWakeLock` y `attemptStore` (`sessionStorage`, con respaldo en memoria).
- Permiso de sensores en el clic de "Comenzar" + sonda de 2,5 s: sin lecturas → "sin sensores".
- `ALREADY_PLAYED` → "Ya participaste"; `ATTEMPT_EXPIRED|NOT_FOUND` → registro precargado;
  sin red → "Reintentar" conservando token y puntuación (también tras recargar).
- Rutas móviles en escritorio → `/display`; `?view=mobile|desktop` lo fuerza (se recuerda).
- 289 tests, cobertura ≈99 % líneas / 97 % ramas. Build sin secretos.
- Probado en Chrome a 390×844 contra el backend local (Mongo en memoria) con sensor simulado:
  flujo completo, envío sin red y reintento, mismo correo, y la carga nueva con UA de iPhone.
- `/code-review` (high): 4 importantes y 1 menor, corregidos con test — segundo `start` mientras
  cargaba el juego anulaba el token; se podía jugar una ronda ya caducada; en iOS se podía volver
  al formulario enviado; el wake lock no se recuperaba; invisibles pegados en el correo.

Cosas que no estaban en el diseño:

- **iOS "Deshacer escritura"**: al agitar con texto tecleado, iOS abre ese aviso. Tras el registro,
  en iPhone/iPad se recarga `/` (que reanuda en `/play`), como hacía la app de 2025.
- **Chrome 158 también expone `DeviceMotionEvent.requestPermission`**: no sirve para detectar iOS.
- **Pantalla encendida** (Wake Lock): el bloqueo automático de iOS (30 s) es menor que la ronda.

**Para 1.4:**

- API en `features/pinata/types.ts`: `{damage 0..1, hitSignal, broken, variant, className}`.
  `Pinata.tsx` devuelve siempre `Pinata2D`: ahí se decide 3D/2D. `Arena.tsx` y `DoneScreen.tsx`
  pasan `variant='2d'`.
- `Arena.tsx` mantiene la **misma instancia** desde la cuenta hasta la rotura (hay test): el canvas
  no se recrea y `broken: false → true` es el momento de la explosión. En la cuenta mide 176 px,
  jugando 272 y rota 282 (menos en pantallas bajas).
- `hitSignal` es el nº de golpes (≤ ~6/s); en la ronda sube como mucho cada 55 ms.
- `damage = golpes / 100` (`damage.ts`): leve ≥15 golpes, media ≥40, avanzada ≥75. Nunca rompe.
- `/done` monta la piñata ya rota (`broken` desde el inicio, sin animación de rotura).

Pendiente para 1.7:

- **Dispositivos reales** (no probado en ninguno): permiso en iOS Safari y Android Chrome, que no
  aparezca "Deshacer escritura", pantalla encendida y **calibrar el umbral de golpe**
  (`HIT_THRESHOLD = 12 m/s²` en `features/game/shake.ts`).
- Render: el rewrite SPA `/*` → `/index.html` es imprescindible (sin él, recargar `/play` da 404).
- Ya se puede desplegar el back de `release/2026`, **a la vez que este front**. El aviso de "no
  desplegar" al final de `btc-backend/docs/API.md` quedó obsoleto.
- Chunk principal 585 kB (189 kB gzip); `react-device-detect` aporta ~14 kB gzip.

### Notas de 1.4 (2026-12-09)

Hecho (front `release/2026`):

- `features/pinata/three/`: `model/` (geometría, flecos, desgarro, texturas generadas en código,
  materiales), `motion/` (péndulo, actor, ráfaga balística determinista con seed, efectos, cámara),
  `scene/` (`PinataScene`, `Stage`, `renderFrame` muta three fuera de React) y `Pinata3D.tsx`.
  Toda la lógica es pura e inmutable; three solo se toca en `scene/`.
- Núcleo + 5 conos + medallón; 1.615 tiras de flecos instanciadas (alphaTest, flutter en el
  vertex shader). Presupuesto < 60k triángulos (test). Daño por etapas: el cono de abajo a la
  derecha se rasga primero (cartón a la vista), luego faltan flecos y se agrieta el núcleo.
- Luz: key cálida + rim rojo/azul + `Lightformer` (sin HDR); `ContactShadows` solo en desktop.
- Rotura: 5 conos + 3 gajos con física propia (gravedad, giro, rebote), dulces y confeti
  instanciados, flash, halo y temblor de cámara; la cámara baja al suelo con los restos.
  Con `prefers-reduced-motion`: sin vaivén ni flash; la rotura va directa a los restos.
- **Red de seguridad** (`Pinata.tsx` → `PinataBoundary` + `fallback.ts`): sin WebGL, fallo del
  chunk, error al pintar, contexto perdido o rendimiento bajo → `Pinata2D` el resto de la sesión
  (`sessionStorage` `btc.pinata.fallback`). Mientras carga el chunk se ve la 2D (Suspense) y la
  imagen queda debajo hasta los 2 primeros frames. Los golpes los cuenta el juego, no la piñata.
- Calidad con `PerformanceMonitor`: high (dpr ≤1,75, sombras en desktop) → medium (1,5; 75 % de
  flecos) → low (1; 50 %, menos dulces y confeti) → 2D. El nivel de partida sale del equipo
  (núcleos y memoria); tras 3 cambios de sentido ya no vuelve a subir, pero bajar siempre puede.
  Los límites de fps escalan con el refresco medido: 30 fps estables (modo ahorro de iOS) no
  degradan.
- El canvas es un 30 % mayor que la caja (`CANVAS_OVERSCAN`, sin eventos, borde desvanecido con
  `mask-*`): el vaivén y la explosión no se cortan; el cordel se desvanece en el borde de arriba.
- `Arena` usa 3D (misma instancia de la cuenta a la rotura). `DoneScreen` sigue en 2D (decisión:
  montar three solo para una imagen quieta no compensa). `PlayScreen` precarga el chunk.
- `/dev/pinata`: golpe, daño +, golpes automáticos (6/s), romper, reset, montar de nuevo
  (reanudar ya rota), 3D/2D, tamaños 176/272/282/desktop y "Se ve: …" con el motivo del fallback.
- 483 tests (214 de la piñata), cobertura ≈99 % líneas / 94 % ramas. Build sin secretos.
- `/code-review` (high): 2 importantes y 4 menores. Corregidos con test: `PerformanceMonitor`
  dejaba de medir a los ~10 s (`flipflops` cuenta cada cambio, no los vaivenes) y quitaba la red
  de seguridad justo en la explosión; con el navegador a 30 fps se caía a la 2D sin motivo; la
  física de la rotura simulaba todos los dulces aunque la calidad pintara menos; funciones de más
  de 50 líneas; y (de 1.2) `adminSession` rompía el panel con el almacenamiento bloqueado.
  Descartado: el `sizes='18rem'` de la imagen de carga ya elige la de 960 px con DPR ≥ 2.
- Verificado en Chrome: estados intacta→rota en `/dev/pinata`, reduced motion, reanudación,
  fallback real por fallo de chunk, y `/play?view=mobile` con `DeviceMotionEvent` simulado a 50 Hz
  (200 golpes, mismo canvas de la cuenta a la rotura, calidad alta). Con CPU 4×: 60 fps en el
  vaivén con 6 golpes/s y en la explosión (p95 18,6 ms), sin bajar de calidad.

Cosas a saber:

- Chunk `Pinata3D` 1.032 kB (285 kB gzip), solo bajo demanda; el principal no cambia (585 kB).
- La explosión en vivo y los restos al reanudar (`/done`, recarga) se colocan con la misma seed
  pero no siempre acaban igual: la reanudación no simula el vuelo.
- En dev, si Vite recompila mientras carga el chunk, salta el fallback "no cargó el 3D" para esa
  sesión: en `/dev/pinata` hay "Reintentar 3D"; en otra pestaña, `sessionStorage.clear()`.
- Pulido posible (no bloquea): en el suelo los gajos del núcleo enseñan su lateral liso.

**Para 1.5:**

- Bienvenida desktop: `<Pinata damage={0} hitSignal={0} broken={false} className='w-[…]' />`
  (3D por defecto; en desktop lleva sombra de contacto). `preloadPinata3D()` de
  `features/pinata/loadPinata3D` adelanta la descarga si hace falta.
- El canvas desborda un 15 % por cada lado (sin eventos): dejar aire alrededor de la caja.

Pendiente para 1.7:

- Rendimiento en móviles reales (el throttling de Chrome no frena la GPU) y comprobar que la
  degradación y el fallback se comportan bien en un Android de gama baja.
- Runbook: rollback al 2D = `variant='2d'` en `Arena.tsx` (un cambio y deploy).

### Notas de 1.5 (2026-12-09)

Hecho (front `release/2026`, `features/display/`):

- `/display`: Bienvenida → QR → En vivo → Terminó la ronda → Resultados. La avanza el anfitrión con
  botones; se puede volver atrás en cada paso.
- QR con `qrcode.react` desde `VITE_PUBLIC_URL` (debajo se muestra la URL).
- En vivo: participantes registrados y "ya terminaron", polling de 5 s; sin red avisa y conserva
  la última cifra.
- Resultados: 33 ganadores en páginas de 12, fila a fila. "Siguiente" (o → / AvPág, sirve un mando
  de presentaciones) completa la página y luego pasa; "Anterior" no repite la animación. Se muestra
  la foto del sorteo pedida al pulsar "Conocer resultados" (un re-sorteo exige volver a pedirla).
- Sin sorteo → toast "El sorteo aún no se realiza".
- Proyector: en `/display` el `font-size` raíz escala con la ventana (diseño 1440×900), sin scroll
  a 1440×900 y 1920×1080.
- 517 tests, cobertura ≈99 % líneas / 94 % ramas. Build sin secretos.
- Verificado en Chrome contra el backend local (Mongo en memoria, 60 participantes, 45 en lista),
  sin sorteo y con sorteo de 33.
- `/code-review` (high): 1 importante y 7 menores, todos corregidos — sin red el contador se pausaba
  sin avisar; premios largos cortados; toast "sin sorteo" encima de los ganadores; la animación se
  repetía al volver; plurales; botón del encabezado más alto que el diseño; imagen 2D pequeña para
  pantallas grandes; clave de caché sin uso.

Diferencias con el Figma:

- Copy cambiado en 02 y 04 (prometían un top por puntaje).
- 03 añade contador, "Volver al QR" y "Terminar ronda"; 05 añade paginación.
- 01 lleva la piñata 3D en el hueco del hero; no se incluyó la placa de latón "btc" del frame.

Para 1.7:

- Recargar `/display` vuelve a la bienvenida (no se recuerda el paso). Los ganadores no se pierden.
- Ensayar en el proyector real: legibilidad, y que el equipo no suspenda la pantalla.
- La pantalla "en vivo" no muestra el QR: quien llegue tarde necesita "Volver al QR".

### Notas de 1.6 (2026-12-09)

Hecho (front `release/2026`, `features/admin/`):

- `/admin`: login (JWT en `sessionStorage`; un 401 vuelve al login con aviso), cifras del evento
  (sondeo de 10 s) y pestañas Lista permitida · Jugaron pero no están en la lista · Sorteo · Evento.
- Lista: paginada con búsqueda, alta y baja, plantilla XLSX e import CSV/XLSX con preview
  (`dryRun`) en modo merge o replace.
- Sorteo: dos confirmaciones; con sorteo previo, una tercera que avisa de la anulación (solo ahí se
  envía `confirm: true`). Export XLSX. Reset con la frase `BORRAR <slug>`.
- Diálogos propios (`ui/Modal`, `<dialog>` nativo); copy por `error.code` (`adminErrors.ts`).
- Funciona en laptop y móvil (en móvil las tablas son tarjetas).
- 584 tests, cobertura ≈99 % líneas / 94 % ramas. Build sin secretos.
- Verificado en Chrome contra el backend local (Mongo en memoria): import de la plantilla con 40
  correos, 40 participantes, 20 elegibles → 20 ganadores, re-sorteo (el anterior queda `void`),
  XLSX con los mismos 20 y en el mismo orden que la pantalla, reset (conserva lista y premios) y
  sesión caducada.
- `/code-review` (high): 5 importantes y 4 menores, todos corregidos — cancelar el selector de
  archivos cerraba el import; Escape repetido podía esconder un diálogo con petición en curso; la
  paginación rebotaba con caché vieja; la tabla de ganadores no seguía un sorteo hecho desde otro
  dispositivo; un "Añadir" fallido no avisaba tras cambiar de pestaña.

Para 1.7:

- Runbook: el sorteo se lanza en `/admin` (en laptop) y se muestra en `/display` con "Conocer
  resultados"; tras un re-sorteo hay que volver a pedirlos en la pantalla principal.
- Runbook: exportar ganadores **antes** de cualquier reset.
- El login admite 10 fallos cada 15 min por IP: tener la contraseña a mano el día del evento.

### Notas de 1.7 (2026-12-10)

Hecho (código; front y back `release/2026`, sin push ni deploy):

- **Backup**: `GET /admin/participants/export.xlsx` (hojas Participantes —estado, puntuación,
  horas UTC, en lista, elegible— y Lista permitida). Botón "Exportar participantes (XLSX)" en la
  pestaña Evento; el diálogo de reset pide exportar participantes y ganadores antes.
- **Índices**: `tests/integration/indexes.test.ts` hace `explain("executionStats")` de las
  consultas calientes y exige que examinen solo lo que devuelven. Encontró un problema real:
  `finish` recorría **todo el evento** (el índice parcial `$type` de `previousTokenHash` no se
  usaba en el `$or`). Ahora es un índice normal; `migrate()` lo sustituye al arrancar (test).
  `npm run db:indexes` (solo lectura, sin crear colecciones) compara la BD con los modelos e
  incluye los índices legados.
- **Carga** (`npm run load:test`, autocannon, una sola IP como el NAT; `dist/server.js` +
  mongod 8.3 locales en un MacBook):

  | Escenario           | start (p50 / p99) | finish (p50 / p99) | Resultado |
  | ------------------- | ----------------- | ------------------ | --------- |
  | 300 simultáneos     | 158 / 191 ms      | 97 / 136 ms        | 300/300 ✓ |
  | 600, 300 conexiones | 96 / 251 ms       | 67 / 218 ms        | 600/600 ✓ |

  El rate limit (600 `start`/min/IP) se agotó justo en 0 con 600: más de 600 registros en el
  mismo minuto desde el mismo NAT recibirían 429. Una ejecución con 600 conexiones a la vez dio
  errores de conexión del cliente local (no del servidor; no se repitió). En Render la CPU del
  plan será menor: medir en staging con `--allow-remote` si se quiere.

- **E2E Playwright** (`npm run e2e`, ~1 min): registro → juego con `devicemotion` simulado → finish
  → espera; mismo correo → "Ya participaste"; admin: import → sorteo → exports → `/display` hasta
  los resultados (sin correos); cabeceras y rewrite SPA. Corren contra el build de producción con
  **la CSP de Render** y fallan ante cualquier violación (`securitypolicyviolation`) o error de
  página. El back aporta `npm run e2e:server` (Mongo en memoria, premios y 12 jugadores).
- **CSP y cabeceras**: `src/config/securityHeaders.ts` (fuente única) → `vite preview` y
  `npm run headers:render -- <VITE_API_URL>` para Render. `Permissions-Policy` mantiene
  `accelerometer=(self)`. zod corre `jitless` (su sondeo de `new Function` violaba la CSP en cada
  carga; lo detectó la guardia de los e2e).
- **Rollback a 2D sin tocar código**: `VITE_PINATA_3D=off` (tolera mayúsculas/espacios; una errata
  rompe el build) → Manual Deploy del front.
- **Lighthouse móvil** (build de producción, Slow 4G + CPU 4× simulados): `/` rendimiento 86,
  accesibilidad 100, buenas prácticas 100 (FCP 2,7 s, LCP 3,5 s, TBT 120 ms, CLS 0); `/play` 87
  (LCP 3,8 s). El LCP es el logo y lo retrasa el JS principal (189 kB gzip, ~101 kB sin usar en
  `/`). No se optimiza antes del evento (riesgo > beneficio en Wi-Fi). Añadidos `robots.txt`
  (Disallow) y `meta description`.
- **Docs**: `docs/DEPLOY.md` (Render paso a paso), `docs/RUNBOOK.md` (día del evento),
  `docs/QA-DISPOSITIVOS.md` (móviles reales, calibración, proyector).
- Tests: front 605 (≈99 % líneas / 94 % ramas) + 4 e2e; back 221 (≈98 % líneas). Build sin
  secretos (`grep -ri admin dist/` → rutas, claves de caché y el nombre de la clave de sesión).
- `/code-review` (high) en ambos repos: 0 importantes, 12 menores. Corregidos: CSP vs. zod,
  guardia de CSP por evento (no solo consola), cabeceras solo en `vite preview`, interruptor
  tolerante a mayúsculas, etiqueta de `/dev/pinata` con el interruptor, orden explícito de los
  proyectos e2e, `db:indexes` sin crear colecciones e incluyendo legados, consultas admin fuera del
  router (`participant.admin.service.ts`), cierre ordenado del e2e-server, `adminStats` cuenta
  elegibles con `countDocuments`. Descartado: `page=1e20` ya da 400 (zod exige entero seguro;
  queda un test de regresión).

Pendiente (fuera del código, ver "Pendientes operativos"): deploy, móviles reales, calibración,
proyector, vigencias de premios y fecha del freeze.

Para la Fase 2 / después del evento:

- `npm audit` (dev) del back: avisos moderados de `vitest@3` (`@vitest/mocker`, `glob`,
  `minimatch`, `tinypool`); prod = 0. Subir a vitest 5 como el front.
- Bundle principal 585 kB (189 kB gzip): partir `/` del resto (zod/axios/react-query solo donde se
  usan) para bajar el LCP móvil.
- Borrar colecciones legadas `users` y `winnerssnapshots`; rotar `ADMIN_PASSWORD` y `JWT_SECRET`.

### Notas de 1.8 — ajustes del cliente (2026-12-11)

Hecho (código; front `d0693f4` y back `cca61c4` en `release/2026`, commiteados, **sin push ni deploy**):

- **Copy**: instrucciones, cuenta atrás, ronda y ronda sin movimiento piden explícitamente _agitar el
  celular para romper la piñata_ («¡Agita tu celular para romper la piñata!» → «¡Sigue agitando!»).
  Se mantiene «celular» (es la palabra del resto de la app).
- **Sin cifra de golpes** (orden del cliente): fuera de la pantalla de ronda (queda solo el tiempo),
  de «¡Lo lograste!», de la tabla de ganadores del admin y del XLSX de ganadores (sin columna
  «Puntuación»). La pantalla pública de resultados ya no la llevaba. **Siguen** con puntuación, a
  propósito: la pestaña «Jugaron pero no están en la lista» (admin), la copia de seguridad de
  participantes (XLSX) y `/dev/pinata` (solo desarrollo). El front sigue enviando el score al
  servidor (es el requisito `> 0`).
- **Golpes más agresivos** (3D y 2D). Picos por golpe, antes → ahora: sacudida sobre el centro
  0,13 → 0,30 rad (7° → 17°; tope 0,18 → 0,40), squash 0,10 → 0,22, giro sobre el cordel
  0,34–0,43 → 0,60, tirón de cámara 0,035 → 0,05, 15 papelitos por golpe más rápidos; en 2D el
  empujón pasa de 9 % / 14° a 16 % / 24°. **El balanceo lateral baja** (tope 0,08 → 0,06): era lo
  que más ocupaba del canvas y el margen real era de solo 0,03 unidades, así que la fuerza se pasó
  a la sacudida, que casi no lo usa. `framing.test.ts` incluye ahora el tirón de cámara.
  **No se ha visto en un móvil real**: revisar a ojo y, si hace falta, tocar `MAX_ROLL`, `jolt` y
  `squash` en `pendulum.ts` (más amplitud exige más canvas: `CANVAS_OVERSCAN`).
- **Ejecuciones del evento** (backend `src/modules/runs`, front pestañas «Evento» y «Ejecuciones»).
  _Interpretación_: «reiniciar el evento, listar y archivar o eliminar los que ya se han ejecutado»
  = reiniciar guarda lo jugado como una **ejecución** en vez de borrarlo. Reiniciar mueve
  participantes y sorteo a `<EVENT_SLUG>--r<n>`, copia la lista permitida y deja el evento vacío (el
  mismo correo puede volver a jugar). La pestaña Ejecuciones lista (fecha, participantes,
  terminaron, elegibles, ganadores), descarga Participantes y Ganadores de cada una, **archiva /
  restaura** y **elimina** (única acción que borra; frase `ELIMINAR <n>`). Un reinicio interrumpido
  se reanuda en el siguiente. El botón «Borrar participantes y sorteos» desaparece del panel (el
  endpoint `DELETE /admin/event/participants` sigue en el back). Contrato en
  `btc-backend/docs/API.md`.
- Revisión del backend (agente independiente) → corregido: una carrera real entre reinicios
  simultáneos dejaba una ejecución vacía (índice único parcial `one_pending_run_per_event`, el
  reinicio revalida en cada vuelta y descarta la ejecución que no movió nada); reanudar un reinicio
  interrumpido ya no arrastra a la ejecución vieja a quien volvió a jugar (solo se mueve lo anterior
  a `closedAt`; antes un correo repetido bloqueaba el reinicio con 500); archivar dos veces ya no
  cambia la fecha; `EVENT_SLUG` no puede acabar en `--r<n>`; CORS no permitía `PATCH` (el navegador
  bloqueaba archivar; lo cazó el e2e nuevo). **Limitaciones conocidas** (un solo admin, sin
  consecuencias en el evento): un sorteo lanzado en el mismo instante exacto que un reinicio podría
  dejar un sorteo vivo con ganadores ya archivados; los números de ejecución se reutilizan si se
  elimina la última.
- Revisión del front (agente independiente) → corregido: el giro de la piñata 2D ensanchaba la
  página hasta +52 px en 320 px (`overflow-x-clip` en `ScreenShell`); tras reiniciar, la tabla de
  participantes reabierta mostraba a los archivados desde la caché (`resetQueries`); el filtro de
  Ejecuciones enseñaba filas y botones del otro filtro mientras cargaba (sin `keepPreviousData`);
  dos activaciones simultáneas de «confirmar» enviaban la acción dos veces (cerrojo en
  `ConfirmDialog`); el foco se perdía en `body` al cerrar cualquier diálogo (`Modal` cierra en un
  efecto de layout; lo comprueba el e2e en Chromium). **Sin tocar**: el guardarraíl de encuadre 3D
  no incluye giro/perspectiva/squash (simulación completa: puntas hasta 0,97 del semiancho con
  golpes cada 160 ms, 1,02–1,04 con tiempos irregulares; HEAD daba 1,01–1,04 y el canvas tiene máscara
  de borde, así que no empeora). Tope de papelitos por golpe = tope del nivel bajo de confeti (60):
  subir `SPARKS_PER_HIT` se truncaría en móviles flojos.
- Tests: front 679 (≈98,7 % líneas) + e2e nuevo `desktop.runs.spec.ts` (el de móvil ya no lee los
  golpes); back 274.

Pendiente: deploy conjunto, ronda en iPhone, ver los golpes en un móvil real y confirmar con el
cliente la interpretación de «ejecutados».

### Notas de 1.9 — premios en el panel (2026-12-14)

Pedido el día del evento: el panel no mostraba los premios. Adelanta la parte de importación de 2.5
(siguen siendo globales, sin alta manual de un premio suelto).

- Pestaña **Premios**: tabla con búsqueda y vigencias vencidas marcadas, quitar, importar CSV/XLSX con
  vista previa (añadir/actualizar por número o reemplazar) y descargar los premios en el mismo formato.
- Back: `GET/DELETE /admin/prizes`, `POST /admin/prizes/import`, `GET /admin/prizes/export.xlsx`
  (`docs/API.md`). La lectura de CSV/XLSX pasa a `lib/importSheet` (compartida con la lista) y
  ahora acepta CSV en Windows-1252.
- Necesita deploy de back y front a la vez. Sin migración: usa la colección `prizes` existente.
- **Desplegado el 2026-12-15** (back y luego front, Manual Deploy). Comprobado desde fuera: `/health`
  ok, bundle nuevo `index-COrNik3y.js` con las rutas `/admin/prizes*` en el chunk del admin, sin
  secretos, y `GET|POST /api/v1/admin/prizes*` sin token → 401. Falta abrir `/admin` → Premios con la
  contraseña y ver los 33 premios (no verificable sin ella).
- No volver a ejecutar `seed-prizes` tras importar desde el panel: reescribe por número.
- Dato a revisar con la organización: el premio 10 dice "2 noches" pero tiene `noches: 0`.
- Pendiente de la organización: confirmar vigencias (23 vencidas, 4 vencen el 17-dic, 6 sin fecha).
  Corregir los premios **antes del sorteo**: el sorteo copia los datos del premio al sortear.

### Notas de 1.10 — botón de ensayo (2026-12-15)

Pedido el día del evento: probar en producción una jugada completa (registro → sorteo → pantalla final)
con los correos de la lista real.

- Pestaña **Ensayo** (`/admin`): registra N jugadas terminadas con correos de la lista permitida que aún no
  han jugado (por defecto una por premio) y las marca `rehearsal: true`. **Terminar ensayo** borra solo
  lo marcado y los sorteos con algún ganador simulado; reactiva el sorteo real que uno de ensayo anuló.
- Aviso **Ensayo activo** en todas las pestañas mientras haya jugadas simuladas; el sorteo con ganadores
  simulados sale con `rehearsal: true` y `/display` lo rotula "Ensayo · no es el sorteo real".
- Back: `GET|POST|DELETE /admin/rehearsal`, `rehearsal` en `GET /admin/stats` y en `GET /draw/latest`
  (`docs/API.md`). Campo nuevo `rehearsal` en `participants` y `draws` (default false; sin migración).
- **Desplegado el 2026-12-15** (back y luego front, Manual Deploy). Comprobado desde fuera: `/health` ok,
  bundle nuevo `index-D_gmeOIw.js` con la pestaña Ensayo en el chunk del admin y el rótulo en el de
  `/display`, sin secretos, y `GET|POST|DELETE /api/v1/admin/rehearsal` sin token → 401. Estadísticas
  públicas sin cambios (1 registrado, sin sorteo). Falta abrir `/admin` → Ensayo con la contraseña
  (no verificable sin ella).
- Riesgo asumido: mientras exista el ensayo esos correos reales figuran como «ya jugó» (409 al jugar). El
  operador debe terminarlo antes de abrir; el aviso lo recuerda. No se tocó `start`/`finish`.
- Reiniciar el evento / borrar participantes no distinguen simulados (los archivan/borran con todo).

### Notas de 1.11 — sortear desde "Conocer resultados" (2026-12-15)

Pedido el día del evento: además de "Realizar sorteo" en `/admin`, que el botón de `/display` también sortee,
**sin contraseña** (el cliente asume el riesgo; se le advirtió antes).

- Back: `POST /api/v1/draw/run` (público, 20/min/IP) devuelve el sorteo activo y, si no hay, lo hace con las
  reglas de siempre. **Nunca anula ni repite**: ante carreras devuelve el existente (solo un sorteo activo).
  `422 NO_PRIZES|NO_ELIGIBLE` no crean nada. Log `public_draw_created`. Sin migración.
- Interruptor: `PUBLIC_DRAW_ENABLED=false` en Render → `403 PUBLIC_DRAW_DISABLED` y el front vuelve a leer
  `GET /draw/latest` ("El sorteo aún no se realiza"). Por defecto activado.
- Front: "Conocer resultados" llama a ese endpoint; sin contraseñas, sin diálogos, sin sesión de admin.
- Riesgo asumido: cualquiera con la URL puede lanzar el primer sorteo; N = min(premios, elegibles), así que
  sortear pronto reparte premios entre quienes ya terminaron. Mitigación: se puede anular desde el panel.
- Necesita deploy de back y front (back primero: el front nuevo llama a una ruta que el back viejo no tiene).
- **Desplegado el 2026-12-15.** Comprobado desde fuera: `/health` ok, front nuevo (`index--P1MVENv.js`; el
  HTML estuvo en caché de Render unos minutos con el hash anterior) con `/draw/run` y el plan B
  `PUBLIC_DRAW_DISABLED` en el chunk compartido, sin diálogo de contraseña ni secretos, rutas 200. **La ruta
  `POST /draw/run` del back no se puede probar desde fuera sin crear un sorteo real**: falta pulsar
  "Conocer resultados" (sin ensayo activo y con los premios ya corregidos).
- Se descartó (a petición) la variante con contraseña de admin en la pantalla.

### Notas de 1.12 — premiación por puntuación (2026-12-15)

Pedido del cliente el día 2 del evento. Sustituye al sorteo aleatorio.

- Regla: entre `finished` ∩ lista ganan las **N mejores puntuaciones** (N = min(premios activos, elegibles));
  la mejor recibe el premio 1; a igual puntuación va antes quien envió primero su resultado. Sin azar ni
  migración. Las puntuaciones guardadas por encima de la cota no compiten.
- `/display` → Resultados: una columna con posición, nombre completo, puntuación y premio; cuenta regresiva
  (55 → 1), 12 por página. La puntuación solo se muestra ahí (ni en el móvil ni en el XLSX de ganadores).
- La API pública añade `lastname` y `score` (conserva `lastnameInitial` para el front anterior).
- `scoreMax` 1000 → **260**: el juego no da más de ~251. **Riesgo asumido:** la puntuación la envía el
  teléfono; un valor falso creíble gana. Revisar antes de entregar (RUNBOOK, "Cómo sortear").
- Textos actualizados: QR, "Terminó la ronda", subtítulo de resultados, confirmación del panel y `meta`.
  Los botones y la pestaña siguen llamándose "sorteo".
- Verificado en local con los 55 premios y 60 jugadas: 12 filas sin scroll ni cortes a 1440×900,
  1920×1080 y 1280×720. Falta verlo en el proyector real.
- Necesita deploy de back y front (**back primero**). Si ya hay un sorteo hecho con la regla anterior:
  "Volver a sortear".
- Límite conocido (sin cambiar): quien no pulsa "Continuar" puede volver a registrarse y repetir la ronda
  (así se recupera un móvil caído). No ve su puntuación, pero repetir da práctica.
- **Desplegado el 2026-12-15** (back `b6eda65`, front `eb2d4f1`). Comprobado desde fuera: `/health` ok,
  rutas admin 401 sin token, front nuevo (`index-B5ImK0jc.js`) con los textos nuevos y sin secretos.
  Producción: 4 registrados, sin sorteo. Falta pulsar "Conocer resultados" (sin ensayo activo).

## Decisiones

- **2026-12-09** · Mecánica: agitar 40 s, un intento por correo; la puntuación (>0) es requisito y
  espectáculo. Ganadores por **sorteo aleatorio uniforme** entre quienes jugaron ∩ lista permitida.
  N ganadores = premios activos (33). Juego libre, sin rondas del host.
- **2026-12-15** · (1.12) Se sustituye el sorteo aleatorio: ganan las mejores puntuaciones y la puntuación
  se muestra en la pantalla de resultados. Score 1..260.
- **2026-12-09** · Frontend parte de `origin/btc-2025` (no `main`). Backend parte de `main`.
- **2026-12-09** · Piñata 3D modelada en código con R3F + fallback 2D (PNG del Figma).
- **2026-12-09** · Allowlist: import CSV/XLSX, alta/baja individual, plantilla XLSX descargable.
- **2026-12-09** · (1.0) Backend fija TypeScript 5.9 hasta migrar alias sin `baseUrl`.
- **2026-12-09** · (1.6) El reset se hace desde `/admin` (sustituye al `curl` temporal de 1.0).
- **2026-12-09** · (1.1) Score = nº de golpes, entero 1..1000; `finish` válido entre 38 s y 15 min
  desde `start` (reloj del servidor). `start` con intento `started` reemite token y reinicia el reloj;
  si el anterior `start` fue hace <10 s (doble envío) su token sigue valiendo.
- **2026-12-09** · (1.1) Re-sorteo anula (no borra) el anterior; reset del evento borra participantes
  y sorteos, conserva lista permitida y premios. Pantalla pública: nombre + inicial del apellido.
- **2026-12-09** · (1.1) Premios siguen siendo globales (por evento en 2.5).
- **2026-12-09** · (1.2) `VITE_API_URL_LOCAL` desaparece: una sola `VITE_API_URL` por entorno
  (`.env.development` trae los valores locales).
- **2026-12-09** · (1.2) Las pantallas legadas se borraron en vez de adaptarlas: 1.3 y 1.5 las
  reescriben.
- **2026-12-09** · (1.3) Un golpe = un pico de aceleración (umbral 12 m/s², rearme < 7, ≥160 ms
  entre golpes). La rotura solo ocurre al acabar el tiempo; con 0 golpes se repite, sin enviar.
- **2026-12-09** · (1.3) No se empieza una ronda si quedan < 70 s de la ventana de 15 min.
- **2026-12-09** · (1.5) La pantalla principal la avanza una persona; no hay avance automático.
  El contador principal son los registrados (`stats/public`).
- **2026-12-09** · (1.4) La piñata 3D se usa en la ronda (`Arena`) y en desktop; `/done` sigue en
  2D. Cualquier fallo del 3D cae a la 2D para el resto de la sesión, sin avisar al jugador.
- **2026-12-10** · (1.7) Rollback a 2D por variable (`VITE_PINATA_3D=off` + redeploy), no por
  cambio de código durante el evento.
- **2026-12-10** · (1.7) Copia de seguridad = un XLSX con participantes y lista permitida
  (los ganadores siguen en su propio export).
- **2026-12-10** · (1.7) La CSP vive en código (`securityHeaders.ts`) y los e2e corren bajo ella;
  en Render se copia con `npm run headers:render`.
- **2026-12-10** · (1.7) Recomendado plan de pago en Render del 13 al 16 de dic (sin sleep); el
  monitor externo a `/health` es la alternativa.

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

- [x] Estructura modular de arriba. Env con Zod. `server.ts` falla si no conecta la BD.
- [x] Módulos participants, allowlist, draw, prizes y admin, con endpoints y reglas descritas arriba.
- [x] Migrar los seeds a TS (`tsx`). Rate limit. CORS por env. `/health`.
- [x] Tests:
  - [x] Unit: sorteo (distribución y no repetición, N = premios, solo elegibles), normalización de emails, validación de intento (tiempo y score), parser de import (CSV/XLSX, inválidos, duplicados).
  - [x] Integración: supertest + mongodb-memory-server en todos los endpoints.
- [x] Contrato de API para 1.2/1.3/1.5/1.6: **`btc-backend/docs/API.md`**.

### 1.2 Front fundación

- [x] Migrar a TS y Tailwind v4. Tokens y fuentes con `get_design_context` y `get_variable_defs` del Figma; las fuentes salen del nodo de texto (título western + sans condensada).
- [x] Exportar assets con `download_assets`: hero master, logo BTC, logo Boots & Country, PNG de piñata ×5, icono agitar y texturas. Optimizar a WebP/AVIF; el hero va con `srcset`.
- [x] UI kit según los símbolos `3:17`–`3:34`. Router con lazy routes. API client tipado + React Query. Quitar deps muertas y PNG-texto.

### 1.3 Flujo móvil

- [x] Pantallas del Figma `10:872`: registro + error inline, instrucciones (permiso iOS en el clic de "Comenzar"), cuenta 3-2-1, juego (tiempo restante + puntuación + golpes), piñata rota con score + "Continuar" (`finish`), espera y "ya participaste" (409).
- [x] `gameMachine` + `useShakeDetector` + `useGameTimer` con tests unitarios (mock de `DeviceMotionEvent`).
- [x] Persistencia de `attemptToken` en `sessionStorage` para reanudar.

### 1.4 Piñata 3D

- [x] Lo descrito en la sección "Piñata 3D".
- [x] Tests: lógica pura (`damage.ts` stage mapping, física de fragmentos determinista con seed) y smoke test de montaje.
- [x] Verificación visual en `/dev/pinata` (capturas con chrome-devtools) y perf trace en móvil emulado (CPU 4× throttle).

### 1.5 Desktop display

- [x] 01 Bienvenida (hero + piñata 3D idle) → 02 QR (generado desde `VITE_PUBLIC_URL`, no PNG) → 03 en vivo (contador de participantes con polling cada 5 s) → 04 "Terminó la ronda" + "Conocer resultados" → 05 Resultados.
- [x] Resultados: reveal animado de 33 ganadores en páginas de 12 con nombre + hotel del premio. Si aún no hay sorteo → toast "El sorteo aún no se realiza".

### 1.6 Panel admin

- [x] Login y dashboard de stats.
- [x] Tabla de lista: búsqueda, alta y baja individual. Import CSV/XLSX con preview del reporte y modo merge/replace. Botón **"Descargar plantilla XLSX"**.
- [x] Pestaña "Jugaron pero no están en la lista" (con botón añadir).
- [x] Sorteo: confirmación doble, re-sorteo que anula el anterior y export XLSX de ganadores.
- [x] Reset del evento con frase de confirmación.

### 1.7 QA y despliegue

- [x] Playwright e2e:
  - [x] Registro → juego (motion simulado) → finish → espera.
  - [x] Segundo intento → "ya participaste".
  - [x] Admin: import → sorteo → display de resultados.
- [ ] Pruebas reales en iOS Safari y Android Chrome (permiso de sensores) — guía en
      `docs/QA-DISPOSITIVOS.md`. [x] Lighthouse móvil.
- [x] Carga con `autocannon` (≈300 registros concurrentes; también 600). Índices Mongo verificados.
- [ ] Render: instancia **sin sleep** y variables nuevas — documentado en `docs/DEPLOY.md`,
      **sin aplicar** (requiere confirmación).
- [x] Backup: export de participantes. `docs/RUNBOOK.md`: URLs, orden de pantallas, cómo sortear,
      exportar antes de resetear y rollback al 2D.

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
   Desde 1.7 también `npm run e2e` (front) y `npm run load:test` (back).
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
