# BTC · Piñata Digital — Despliegue en Render (release/2026)

> Checklist para desplegar **back y front de `release/2026` a la vez**. El back de 2026 no es
> compatible con el front de 2025 (ni al revés): no se despliega uno sin el otro.
> Nada de esto lo ejecuta Claude sin tu confirmación.

## URLs

| Servicio | Tipo en Render | URL                                     |
| -------- | -------------- | --------------------------------------- |
| Front    | Static Site    | `https://btc-v9k8.onrender.com`         |
| Back     | Web Service    | `https://btc-backend-vwz3.onrender.com` |

Si alguna cambia, actualiza `CORS_ORIGINS` (back), `VITE_API_URL`/`VITE_PUBLIC_URL` (front) y el
QR (sale de `VITE_PUBLIC_URL`: hay que volver a desplegar el front).

## 1. Backend (Web Service)

**Settings → Build & Deploy**

| Campo             | Valor                                         |
| ----------------- | --------------------------------------------- |
| Branch            | `release/2026`                                |
| Build Command     | `npm ci && npm run build`                     |
| Start Command     | `npm start` (= `node dist/server.js`)         |
| Health Check Path | `/health`                                     |
| Auto-Deploy       | **Off** hasta después del evento (ver freeze) |

Si el Start Command apuntaba a `node dist/index.js` (2025), cámbialo: ese archivo ya no existe.

**Environment** (el servidor no arranca si falta o sobra algo inválido; ver `.env.example`)

| Variable              | Valor                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| `NODE_VERSION`        | `24`                                                                                                |
| `MONGODB_URI`         | la de producción (Atlas)                                                                            |
| `ADMIN_PASSWORD`      | la **rotada** (≥ 8). Tenerla a mano el día del evento: 10 fallos / 15 min bloquean la IP            |
| `JWT_SECRET`          | nueva, ≥ 32: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`       |
| `EVENT_SLUG`          | `btc-2026`                                                                                          |
| `CORS_ORIGINS`        | `https://btc-v9k8.onrender.com` (exacto, sin barra final)                                           |
| `TRUST_PROXY`         | `1` (Render = un proxy; sin esto todo el recinto comparte cuota de rate limit… y la de Render)      |
| `LOG_LEVEL`           | `info` (opcional)                                                                                   |
| `PUBLIC_DRAW_ENABLED` | `true` por defecto (opcional). `false` apaga el sorteo desde `/display`: solo sortea el panel admin |

**Sin sleep.** En el plan Free el servicio se duerme tras 15 min sin tráfico y tarda ~50 s en
despertar (el primer invitado vería "cargando" casi un minuto). Opciones, de mejor a peor:

1. **Plan Starter** (de pago) al menos del 13 al 16 de dic: nunca duerme. Se puede bajar después.
2. Monitor externo (UptimeRobot, cron-job.org…) con `GET https://btc-backend-vwz3.onrender.com/health`
   cada 5–10 min. Además avisa si cae. **No** usar GitHub Actions `schedule`: se retrasa
   10–30 min.

Con cualquiera de las dos, el 14 abrir `/health` una hora antes para confirmar `{"status":"ok"}`.

**Datos** (una vez, tras el primer deploy): en Render → back → **Shell** (la URI de Mongo no sale
de Render; el repo está en `~/project/src` y `tsx` viene de las devDependencies del build):

```bash
npx tsx src/scripts/check-indexes.ts   # solo lectura: "Índices OK", legacyToDrop vacío
npx tsx src/scripts/seed-prizes.ts     # upsert por rank (solo la 1.ª vez: pisa lo importado en /admin → Premios)
```

Los índices se crean solos al arrancar (`migrate()`); `check-indexes` confirma que coinciden con
los modelos. Hecho el 2026-12-10: índices OK, 33 premios en `btc-2026`.

## 2. Frontend (Static Site)

**Settings → Build & Deploy**

| Campo             | Valor                            |
| ----------------- | -------------------------------- |
| Branch            | `release/2026`                   |
| Build Command     | `npm ci && npm run build`        |
| Publish Directory | `dist`                           |
| Auto-Deploy       | **Off** hasta después del evento |

**Environment**

| Variable                  | Valor                                           |
| ------------------------- | ----------------------------------------------- |
| `VITE_API_URL`            | `https://btc-backend-vwz3.onrender.com/api/v1`  |
| `VITE_PUBLIC_URL`         | `https://btc-v9k8.onrender.com`                 |
| `VITE_PINATA_3D`          | `on` (o vacía). `off` = rollback a la piñata 2D |
| ~~`VITE_API_URL_LOCAL`~~  | **borrar** (ya no se usa)                       |
| ~~`VITE_ADMIN_PASSWORD`~~ | **borrar** si siguiera ahí (ya no se usa)       |

El build **falla** si falta `VITE_API_URL`/`VITE_PUBLIC_URL`, si `VITE_PINATA_3D` no es on/off o si
hay alguna `VITE_*PASSWORD|SECRET|TOKEN|KEY`: Render sigue sirviendo el despliegue anterior.

**Redirects/Rewrites** (imprescindible: sin esto recargar `/play` o `/admin` da 404)

| Source | Destination   | Action  |
| ------ | ------------- | ------- |
| `/*`   | `/index.html` | Rewrite |

**Headers** — genera las reglas con la URL real del back y cópialas tal cual (una por fila):

```bash
cd btc && npm run headers:render -- https://btc-backend-vwz3.onrender.com/api/v1
```

Salen `Content-Security-Policy`, `Permissions-Policy` (deja `accelerometer=(self)`: sin él no hay
juego), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y `Strict-Transport-Security`,
todas con Path `/*`. Son las mismas que usa `vite preview` en los e2e (`npm run e2e` falla ante
cualquier violación de la CSP).

## 3. Orden del despliegue

1. Back: guardar variables (**Save** sin desplegar) y ajustar Build/Start/Health/Branch.
2. Front: guardar variables, rewrite y headers.
3. **Manual Deploy** del back → esperar `Live` y `GET /health` = `ok`.
4. **Manual Deploy** del front (Clear build cache & deploy) inmediatamente después.
5. Humo (5 min), con el móvil y la laptop:
   - `https://btc-v9k8.onrender.com/` → registro → instrucciones (no jugar con un correo real).
   - Recargar `/play` y `/admin` → la app, no un 404.
   - `/display` en la laptop → QR con la URL correcta.
   - `/admin` → login → cifras. En DevTools → Network: respuestas sin errores de CORS.
   - DevTools → Console: ningún "Refused to … Content Security Policy".
   - `curl -sI https://btc-v9k8.onrender.com/ | grep -i content-security` → presente.

## 4. Prueba de carga (opcional, solo staging)

`npm run load:test` (back) crea participantes `@loadtest.invalid`. Local da 300/300 y 600/600
(ver ROADMAP, notas de 1.7). Contra Render mide la CPU real del plan, pero **escribe en la BD**:

```bash
npm run load:test -- --url https://<staging>.onrender.com --allow-remote
```

Solo contra un servicio de staging con **otra BD u otro `EVENT_SLUG`**; después, reiniciar el evento
y eliminar la ejecución desde `/admin` de ese entorno. Nunca contra producción después de importar la lista real.

## 5. Rollback

| Problema                           | Acción                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| Piñata 3D va mal en muchos móviles | Front → `VITE_PINATA_3D=off` → Manual Deploy (≈2–3 min). Sin tocar git.              |
| Un despliegue nuevo de 2026 rompe  | Render → Deploys → **Rollback** al deploy anterior de `release/2026` (back y front). |
| Volver a la versión 2025           | No: la API y los datos cambiaron. Rollback solo entre despliegues de 2026.           |

## 6. Después del evento

- Exportar participantes y ganadores (`/admin`) y guardarlos fuera de Render.
- Bajar el plan / quitar el monitor; reactivar Auto-Deploy si se quiere.
- Se pueden borrar a mano las colecciones legadas `users` y `winnerssnapshots`.
- Rotar `ADMIN_PASSWORD` y `JWT_SECRET`.
