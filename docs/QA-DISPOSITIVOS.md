# BTC · Pruebas en móviles reales y ensayo con proyector

Lo que los e2e (Chromium con sensor simulado) **no** pueden comprobar. Hacerlo con el despliegue
de Render ya hecho (HTTPS, cabeceras y CSP reales) y apuntar los resultados en la tabla del final.

## Preparación

- Usar correos de prueba que **no** estén en la lista real: `qa.ios.1@example.com`,
  `qa.android.1@example.com`… (cada correo juega una vez: usar uno nuevo por ronda).
- Al terminar todas las pruebas: `/admin` → Evento → **Exportar participantes** (por si acaso) →
  **Reiniciar evento** y, en **Ejecuciones**, **Eliminar** las de prueba. Hacerlo antes del 14;
  reiniciar no toca la lista ni los premios.
- Inspección remota (para ver la consola y `sessionStorage` en el móvil):
  - **iPhone**: Ajustes → Safari → Avanzado → Inspector web ✓. Conectar por cable al Mac →
    Safari (Mac) → menú Desarrollo → el iPhone → la pestaña.
  - **Android**: Opciones de desarrollador → Depuración USB ✓. Conectar → Chrome (Mac) →
    `chrome://inspect` → Inspect.
- En la consola remota: `sessionStorage.getItem('btc.pinata.fallback')` → `null` = piñata 3D;
  si no, el motivo de la caída a 2D (`low-performance`, `context-lost`, `chunk-error`, `render-error`).

## Matriz mínima

| Dispositivo                         | Navegador         | Por qué                                   |
| ----------------------------------- | ----------------- | ----------------------------------------- |
| iPhone reciente (iOS 17/18+)        | Safari            | Permiso de sensores, "Deshacer escritura" |
| iPhone antiguo (iOS 15–16)          | Safari            | Wake Lock (16.4+), rendimiento 3D         |
| iPhone                              | Chrome iOS        | Mismo motor, otra UI de permisos          |
| Android gama media (Samsung/Xiaomi) | Chrome            | Sin aviso de permiso, sensor con gravedad |
| Android gama baja (≤ 3 GB RAM)      | Chrome            | Degradación y caída a 2D                  |
| Cualquiera, QR desde la cámara      | —                 | Abre el navegador del sistema             |
| Cualquiera, enlace en WhatsApp/IG   | Navegador interno | Ver si hay sensores; si no, el aviso      |

## Guion por dispositivo (≈3 min)

1. **QR**: escanear el de `/display` con la cámara desde 5–8 m. Abre `/` sin avisos de certificado.
2. **Registro**: teclear nombre/apellidos/correo y pulsar Comenzar.
   - iPhone: **no** debe aparecer "Deshacer escritura" al agitar después (la app recarga `/`
     tras registrar para evitarlo). Si aparece, anotar modelo/iOS.
3. **Permiso**: en Instrucciones → Comenzar.
   - iOS: sale el aviso del sistema → **Permitir**. Probar también **No permitir** en otro
     correo: debe salir "Sin acceso al movimiento" con Reintentar (y el texto de cerrar Safari).
   - Android: no hay aviso; empieza la cuenta 3-2-1.
4. **Ronda (40 s)**: agitar. El panel pide «¡Agita tu celular para romper la piñata!» y, al primer
   golpe, cambia a «¡Sigue agitando!»; la piñata reacciona con golpes fuertes sin salirse del
   encuadre. **No** debe verse ninguna cifra de golpes (orden del cliente). Con el bloqueo
   automático en **30 s** (Ajustes → Pantalla → Bloqueo automático), la pantalla **no** debe
   apagarse durante la ronda (Wake Lock). Anotar si se apaga.
5. **Rotura** → "¡Lo lograste!" → Continuar → "Ahora toca esperar".
6. **Repetir** con el mismo correo → "Ya participaste".
7. **Reanudación**: en otra ronda, bloquear el móvil a mitad y desbloquear; luego recargar.
   Debe seguir o reanudar, nunca perder el intento.
8. **Sin red**: en "¡Lo lograste!" activar modo avión → Continuar → aviso + Reintentar; quitar
   modo avión → Reintentar → espera. La puntuación no cambia.

## Calibrar `HIT_THRESHOLD`

Hoy: `HIT_THRESHOLD = 10 m/s²` (rearme si baja de 7 **o si la aceleración cambia de sentido**,
≥ 160 ms entre golpes, máx. ~6 golpes/s) en `src/features/game/shake.ts`. La primera ronda real
en iPhone (2026-12-10, umbral 12, rearme solo por módulo) contó **7 golpes en 40 s** agitando
fuerte: con la muñeca el módulo no baja entre golpes, así que se añadió el rearme por cambio de
sentido y se bajó el umbral. Daño completo de la piñata: 60 golpes. Con 2–3 personas y al menos un
iPhone y un Android:

| Prueba (una ronda cada una)               | Esperado                       |
| ----------------------------------------- | ------------------------------ |
| Móvil en la mano, quieto o caminando 10 s | 0–3 golpes                     |
| Agitado suave de muñeca (como si dudara)  | pocos (≈1 por segundo o menos) |
| Agitado enérgico normal durante 40 s      | 100–240 golpes                 |
| Agitado máximo (brazo entero)             | ≤ 240 (tope físico de 6/s)     |

- La puntuación ya no se ve en el móvil: después de cada ronda leerla en `/admin` → Evento →
  **Exportar participantes** (columna de puntuación).
- Golpes muy bajos con agitado enérgico (< 60 en 40 s) en varios móviles → ya está en **10**;
  si aun así salen pocos, revisar el rearme antes de seguir bajando el umbral.
- Cuenta golpes andando o con el móvil casi quieto → subir a **14–15**.
- Si solo falla un modelo (p. ej. Android que entrega solo `accelerationIncludingGravity`),
  anotarlo y **no** tocar el umbral global.
- Cambiar el umbral = editar la constante, `npm test` (`shake.test.ts` usa picos de 20 y
  valores de 10: revisar los que queden cerca del umbral nuevo), build, commit y deploy.
  Hacerlo **antes del freeze**.

## Rendimiento de la piñata 3D

- iPhone y Android de gama media: debe verse 3D (fallback `null`) y fluida en la ronda y la rotura.
- Android de gama baja: puede bajar de calidad o caer a 2D sola (bien). Lo que **no** vale: que la
  cuenta o los golpes de la piñata vayan a tirones o que la página se recargue.
- Modo ahorro de batería en iOS (30 fps): no debe caer a 2D.
- Si **varios** móviles normales van mal → el día del evento usar `VITE_PINATA_3D=off`
  (ver `RUNBOOK.md`, Rollback). Comprobar una vez que con `off` todo funciona (deploy de prueba).

## Ensayo con proyector (pantalla principal)

Con la laptop y el proyector reales, en el salón si es posible:

1. Resolución nativa del proyector; zoom del navegador al **100 %**. `/display` escala solo
   (diseño 1440×900; verificado sin scroll a 1440×900 y 1920×1080). Si el proyector es
   1280×720 o 1024×768, comprobar que nada se corta (no se ha probado).
2. Pantalla completa (Chrome: `Cmd+Ctrl+F` en Mac, `F11` en Windows). Ocultar la barra de marcadores.
3. **Que no se suspenda**: Mac → `caffeinate -d` en una Terminal durante el evento (o Ajustes →
   Pantalla bloqueada → nunca); Windows → Energía → pantalla y suspensión "Nunca". Desactivar
   salvapantallas y **No molestar** (sin notificaciones encima).
4. Laptop **enchufada** (el ahorro de batería frena la piñata 3D de la bienvenida).
5. Legibilidad desde la última fila: título, QR (escaneable a 8–10 m), contador y filas de
   resultados (posición, nombre completo, puntuación y premio, 12 en una columna, sin scroll también
   con nombres largos). Con las luces del salón como estarán.
6. Mando de presentaciones: → / AvPág avanzan los resultados.
7. Ensayar el guion completo: 01 → 02 → 03 (ver el contador subir con 2–3 móviles) → 04 →
   sorteo desde `/admin` en la otra laptop → "Conocer resultados" → 05 con todas las páginas.
8. Recargar `/display` en mitad de 05: vuelve a 01; navegar de nuevo hasta los resultados.
9. Cable/red: si la laptop pierde la red, en 03 sale "Reintentando…"; volver a conectar.

## Registro de resultados

| Fecha | Dispositivo / SO / navegador | Permiso | Deshacer escritura | Pantalla encendida | Puntuación en el XLSX (enérgico 40 s) | 3D / fallback | Notas |
| ----- | ---------------------------- | ------- | ------------------ | ------------------ | ------------------------------------- | ------------- | ----- |
|       |                              |         |                    |                    |                                       |               |       |
