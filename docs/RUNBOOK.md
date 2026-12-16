# BTC · Piñata Digital — Runbook del evento

Fiesta "Boots & Country", **lun 14 – mar 15 dic 2026**. Despliegue: `docs/DEPLOY.md`.
Pruebas en móviles y ensayo con proyector: `docs/QA-DISPOSITIVOS.md`.

## URLs

| Qué                | URL                                            | Dónde                       |
| ------------------ | ---------------------------------------------- | --------------------------- |
| Juego (móviles)    | `https://btc-v9k8.onrender.com/`               | La abre el QR               |
| Pantalla principal | `https://btc-v9k8.onrender.com/display`        | Laptop del proyector        |
| Panel admin        | `https://btc-v9k8.onrender.com/admin`          | **Otra** laptop (o móvil)   |
| Salud del back     | `https://btc-backend-vwz3.onrender.com/health` | `{"status":"ok","db":"up"}` |

Contraseña admin: en el gestor de contraseñas (nunca en el chat del equipo). 10 fallos seguidos
bloquean la IP 15 min.

## Roles

- **Anfitrión** (laptop del proyector): avanza `/display` con botones, flechas o un mando.
- **Operador** (otra laptop): `/admin`. Lista, sorteo, exportaciones. No proyectar esta pantalla:
  muestra correos.

## Antes de abrir puertas (T-60 min)

1. `GET /health` → `ok` (si tarda ~50 s, el servicio estaba dormido: revisar plan/monitor).
2. `/admin` → login. Cifras: **registrados 0, premios activos 33** (o los confirmados).
   Si hay restos de pruebas: reiniciar el evento (sección "Reiniciar el evento"); quedan
   guardados como una ejecución que luego se elimina.
3. Lista permitida importada (pestaña Lista → Importar → preview → merge o replace).
   El número "en lista" cuadra con el archivo.
4. Proyector: `/display` a pantalla completa, sin suspensión (ver `QA-DISPOSITIVOS.md`).
5. Probar el QR desde el fondo del salón con 2 móviles (iPhone y Android) **sin** jugar.
6. Wi-Fi del recinto: anotar si todos salen por una IP (NAT). Límite: 600 registros/min por IP;
   con ~300 invitados sobra, pero no anunciar el QR a todo el salón en el mismo segundo.

## Orden de pantallas (`/display`)

| #   | Pantalla             | Qué hace el anfitrión                                                                                          |
| --- | -------------------- | -------------------------------------------------------------------------------------------------------------- |
| 01  | Bienvenida           | "Comenzar" (o "Registro por QR")                                                                               |
| 02  | Registro por QR      | Dejarla mientras la gente escanea. "Comenzar ronda" al dar la salida.                                          |
| 03  | ¡A romper la piñata! | Contador de registrados / terminados (cada 5 s). "Volver al QR" para rezagados. "Terminar ronda" al cerrar.    |
| 04  | Terminó la ronda     | "Conocer resultados": muestra los ganadores y, si todavía no hay, los calcula en ese momento (sin contraseña). |
| 05  | Resultados           | Cuenta regresiva hasta el 1.º. "Siguiente" (→ / AvPág): completa la página y pasa (12 por página).             |

- La pantalla 05 muestra, en una columna, **posición, nombre completo, puntuación y premio**, del último
  puesto al primero. Con 55 premios son 5 páginas; la última trae los puestos 7 a 1 y el 1.º sale al final.
- Recargar `/display` vuelve a la bienvenida: los ganadores no se pierden, se navega de nuevo.
- "Conocer resultados" **sortea** si aún no hay sorteo (sin contraseña); si ya lo hay (del panel o de otro
  clic) lo muestra tal cual. Nunca re-sortea: para eso, `/admin` → Sorteo → "Volver a sortear".
- ⚠️ Cualquiera con la URL puede disparar ese primer sorteo (decisión del cliente). Sortear pronto reparte
  premios entre quienes ya terminaron: no compartir `/display` y, si ocurre antes de tiempo, anularlo con
  "Volver a sortear". Cada sorteo así deja el log `public_draw_created`.
- Apagarlo sin tocar código: en Render poner `PUBLIC_DRAW_ENABLED=false` en `btc-backend` y guardar (reinicia).
  Entonces "Conocer resultados" solo muestra el sorteo hecho en el panel ("El sorteo aún no se realiza").
- El juego es libre: los móviles juegan aunque la pantalla esté en 01 o 05. "Terminar ronda" solo
  cambia la pantalla; no cierra registros.

## Premios (operador, en `/admin` → Premios) — antes de sortear

1. Revisar la lista: las vigencias pasadas salen marcadas como **Vencida**.
2. Para corregir en bloque: **Descargar premios (XLSX)** → editar en Excel → **Importar CSV/XLSX** →
   revisar la vista previa → importar. "Añadir y actualizar" cambia por número de premio;
   "Reemplazar" deja exactamente el archivo (mirar cuántos dice que elimina).
3. **Quitar** saca un premio: habrá menos ganadores (N = min(premios, elegibles)).
4. El sorteo copia los datos del premio: si se cambian **después** de sortear, hay que volver a sortear
   (las mismas puntuaciones dan los mismos ganadores).
5. No volver a correr `seed-prizes`: pisaría lo importado.
6. **El número de premio es la jerarquía:** el 1 es para la mejor puntuación y el último para la más baja
   de los ganadores.

## Ensayo en producción (operador, en `/admin` → Ensayo) — antes de abrir puertas

Sirve para ver el sorteo y la pantalla final con la lista real **sin que haya jugado nadie**.

1. Pestaña **Ensayo** → "Jugadas a simular" (vacío = una por premio) → **Registrar jugadas de ensayo**.
   Crea jugadas terminadas con correos de la lista permitida que aún no han jugado.
2. Pestaña **Sorteo** → "Realizar sorteo". Abrir `/display` → "Conocer resultados": la pantalla lleva el
   rótulo **Ensayo · no es el sorteo real** para que nadie lo confunda.
3. Revisar premios y nombres. Corregir lo que haga falta en **Premios** y repetir el sorteo.
4. **Terminar ensayo** (obligatorio antes de abrir): borra solo lo simulado y sus sorteos; si había un
   sorteo real que el de ensayo anuló, vuelve a quedar activo.

- ⚠️ Mientras haya jugadas simuladas, esos correos salen como «ya jugó»: quien intente jugar recibe
  "Ya participaste". El panel muestra el aviso **Ensayo activo** en todas las pestañas.
- Los nombres de la pantalla salen de la columna de nombre de la lista permitida (sin nombre: "Invitado E.").
- "Exportar" y "Reiniciar el evento" **no distinguen** lo simulado: terminar el ensayo antes.
- Hacerlo con el evento vacío: si ya hay jugadores reales, el sorteo de ensayo los mezcla con los simulados.

## Cómo sortear (operador, en `/admin`)

**No hay azar.** Ganan las mejores puntuaciones entre los elegibles (= terminaron ∩ lista): la más alta
recibe el premio 1 y así hacia abajo. A igual puntuación va antes quien envió primero su resultado
(botón "Continuar"). Quien termine de jugar **después** del sorteo no entra.

⚠️ **Si hay un sorteo hecho antes de publicar esta regla** (era al azar), "Conocer resultados" lo mostraría
tal cual, con las puntuaciones desordenadas: entrar a **Sorteo** y pulsar "Volver a sortear".

1. Pestaña **Sorteo**. Revisar "elegibles". Si alguien jugó con otro correo:
   pestaña "Jugaron pero no están en la lista" → Añadir (solo si organización lo aprueba).
2. "Realizar sorteo" → Continuar → **Sortear ahora**. N ganadores = min(premios activos, elegibles).
3. **Revisar las puntuaciones antes de entregar premios** (pantalla de resultados, o Evento → Exportar
   participantes; la pestaña Sorteo no las muestra). La puntuación la envía el teléfono: un juego real no
   pasa de ~250 y el servidor rechaza más de 260 (y no premia las que
   se hubieran guardado antes por encima), pero **no detecta un valor falso creíble**. Para
   descalificar: **Lista permitida** → quitar el correo → "Volver a sortear".
4. **Exportar XLSX** de ganadores inmediatamente (y guardarlo fuera de la laptop).
5. Avisar al anfitrión → "Conocer resultados" en `/display`. (Si no se sortea antes en `/admin`, ese botón
   sortea por sí mismo.)
6. **Re-sorteo** (solo si organización lo decide): "Volver a sortear" → tercera confirmación →
   el anterior queda anulado. Solo cambia algo si cambiaron los elegibles o los premios. El anfitrión debe
   **volver a pulsar "Conocer resultados"** (la pantalla muestra la foto pedida al pulsarlo). Exportar otra vez.

## Exportar (copias de seguridad)

| Archivo                         | Dónde                                  | Contiene                                                                                  |
| ------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `ganadores-btc-2026-….xlsx`     | Sorteo → Exportar XLSX                 | Posición, nombre, correo, premio (sin puntuación: solo la muestra la pantalla)            |
| `participantes-btc-2026-….xlsx` | Evento → Exportar participantes (XLSX) | Todos los participantes (estado, puntuación, en lista, elegible) + hoja "Lista permitida" |

Exportar **ambos**: tras el sorteo y al cerrar cada noche. Una ejecución ya reiniciada se descarga
desde Ejecuciones (botones Participantes y Ganadores), **antes de eliminarla**.
Contienen correos: guardarlos en la carpeta privada del evento, no en chats.

## Reiniciar el evento (no borra nada)

1. Evento → "Reiniciar evento" → escribir `REINICIAR btc-2026` → Reiniciar y archivar.
2. Lo jugado (participantes, sorteo y una copia de la lista) pasa a una **ejecución** y el evento
   queda vacío para volver a jugar: el mismo correo puede jugar otra vez. Se conservan la lista
   permitida y los premios. Si no hay nada jugado, avisa "nadie ha jugado todavía".
3. Pestaña **Ejecuciones**: lista de lo ya ejecutado (fecha, participantes, terminaron, elegibles,
   ganadores). Por cada una: descargar **Participantes** y **Ganadores**, **Archivar** (la quita de
   la lista; se ve en "Archivadas" y se puede **Restaurar**) o **Eliminar**.
4. **Eliminar** sí borra para siempre esa ejecución (participantes, sorteo y copia de la lista) y
   pide escribir `ELIMINAR <n>`. Descargar antes los dos archivos.

Entre el 14 y el 15: **no** reiniciar salvo que organización lo pida (cada correo juega una vez en
cada ejecución, así que quien ya jugó podría volver a participar).

## Problemas frecuentes

| Síntoma                                         | Qué hacer                                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| iPhone: "Sin acceso al movimiento"              | Tocar Reintentar → **Permitir**. Si no sale el aviso: cerrar Safari del todo (deslizar fuera) y volver a abrir el enlace. |
| "No recibimos datos del sensor"                 | Abrir en Safari/Chrome (no dentro de Instagram/WhatsApp). Probar otro navegador.                                          |
| "Ya participaste"                               | Correcto: un intento por correo. No hay excepción desde la app.                                                           |
| Se apagó la pantalla a mitad                    | Desbloquear: la misma pestaña sigue (recargar reanuda el intento).                                                        |
| Cerró la pestaña sin terminar                   | Abrir el enlace y registrarse con el **mismo correo**: vuelve a jugar (aún no había terminado).                           |
| Móvil sin red al enviar                         | "Reintentar" conserva la puntuación.                                                                                      |
| Piñata se ve plana (2D) en algunos móviles      | Normal: es la red de seguridad (sin WebGL o rendimiento bajo).                                                            |
| Muchos móviles van a tirones / fallan con la 3D | **Rollback a 2D**: Render → front → `VITE_PINATA_3D=off` → Manual Deploy (2–3 min). Quien ya esté jugando termina normal. |
| `/display` sin contador: "Reintentando…"        | Red de la laptop o back caído: abrir `/health`.                                                                           |
| Todo el mundo recibe "Demasiadas peticiones"    | Rate limit por IP (NAT): esperar 1 min. Si persiste, revisar `TRUST_PROXY=1` en el back.                                  |
| `/health` → 503 `db: down`                      | Atlas: estado del clúster / IP access list. El back reconecta solo.                                                       |
| Admin vuelve al login con aviso de sesión       | Volver a entrar (la sesión dura 8 h).                                                                                     |

## Rollback

- **Piñata 2D**: `VITE_PINATA_3D=off` en el front + Manual Deploy (no hace falta tocar código).
  Volver a `on` al día siguiente si se quiere.
- **Despliegue roto**: Render → Deploys → Rollback al anterior de `release/2026` (back y front a la
  vez). Nunca a 2025.

## Cierre de cada noche

1. Exportar participantes y ganadores.
2. Anotar incidencias (modelos de móvil con problemas, tiempos) para la Fase 2.
