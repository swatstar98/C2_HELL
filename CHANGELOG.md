# Changelog · C2 HELL

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). El número de versión (`1.0.N`) lo sube solo el empaquetado (`npm run aab`); ver `tools/version.js`.

## [Sin publicar] · 3-nov-2026
### Añadido
- Editor de niveles de jugador (gratis y sin conexión): 4 pasos (zona, bases y objetivo, oleadas, arsenal), prueba en cualquier momento, mejor resultado local y compartir por código de texto o QR. Los niveles no dan recompensas. Mundo completo en `maps_world.js` (`npm run world`), cargado solo al usarlo.
- Lint: `level_core.js` con su propia configuración.

### Pendiente (fase posterior)
- Abrir enlaces y archivos `.c2l` con un toque, compartir archivos reales y escanear QR con la cámara.
- Verificar en dispositivo: flujo completo en modo avión y tiempo de arranque en frío.

## [Sin publicar] · 13-oct-2026
### Añadido
- Código de canje en la Tienda: desbloquea el juego completo y las campañas históricas en el dispositivo (para la revisión de Google Play). Solo se guarda su hash SHA-256.
- Sincronización silenciosa de compras al abrir la app: tras reinstalar o cambiar de móvil se recupera lo comprado sin pulsar «Restaurar».
- Página de eliminación de datos (`delete-data.html`, 5 idiomas), publicada junto a la política de privacidad.

### Cambiado
- Compras nativas: se consultan también los precios de las campañas, una compra pendiente (p. ej. pago en efectivo) ya no concede contenido hasta confirmarse, y los productos se marcan como no consumibles con reconocimiento automático.
- Android: vista de extremo a extremo con `WindowInsetsController` (sin APIs obsoletas de Android 15), sin bloqueo de orientación y actividad redimensionable (aviso de pantallas grandes de Play). Se elimina el plugin `@capacitor/status-bar`.
- Política de privacidad reescrita con la estructura RGPD/LOPDGDD en es/en/fr/de/pt; el responsable figura con nombre y correo (sin NIF ni domicilio).

### Pendiente de verificar en dispositivo
- Facturación real con Google Play (productos activos y cuenta de pruebas de licencia).
- Vista de extremo a extremo con notch, tableta y plegables; rotación sin perder la partida.

## [1.0.x] · 12-oct-2026 · Preparación de la primera publicación
### Añadido
- Numerador de versiones automático en el empaquetado (`version.json`; propaga a Android, iOS, service worker y `config.js`).
- Suite de pruebas automáticas (`npm test`): traducciones, simulaciones de partida, tienda, guardado, accesibilidad, PWA sin conexión, backend.
- Guardado versionado con migraciones y copias de seguridad; exportar/importar con código.
- Backend opcional en Cloudflare Workers + D1 (marcadores, guardado en la nube y estadísticas anónimas, con consentimiento y desactivado por defecto).
- Firma del AAB de Play Store con `npm run aab` (`keystore.properties`).
- Documentación de cumplimiento de tienda (`store/COMPLIANCE.md`) y fichas de Play Store en 5 idiomas.

### Cambiado
- ID de paquete: `com.rotorliftsim.c2hell`.
- La política de privacidad se publica como única página de GitHub Pages.

## [Antes de la primera publicación] · 11-oct-2026
### Añadido
- Campañas históricas: guerra de Corea (1950–1953) con 24 misiones, objetivos, aspecto de época, indicativos y ases, condecoraciones, archivo histórico y parte de misión compartible. Compra por campaña con mejoras propias.
- Intro animada de arranque, música con instrumentos reales (muestras CC0) y tema propio.
- Zoom y desplazamiento del mapa (pellizco, rueda, botones, teclado).
- Botón de informe de errores (correo con datos técnicos) y créditos en la app.
- Nuevo icono (radar) y logos SVG.

### Cambiado
- Interfaz móvil táctica: barra de mando inferior, objetivos táctiles ≥ 44 px, zonas seguras y menú principal rediseñado con glifos NTDS.
