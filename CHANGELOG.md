# Changelog · C2 HELL

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). El número de versión (`1.0.N`) lo sube solo el empaquetado (`npm run aab`); ver `tools/version.js`.

## [Sin publicar] · 23-dic-2026 · Primera partida
### Añadido
- Menú de la primera vez: un botón **EMPEZAR** lleva directo a la lección básica (antes, cuatro toques). Al terminarla u omitirla vuelve el menú normal.
- `tests/firstplay.test.js`: completa las tres lecciones aéreas tocando solo lo que se señala, con dedo y ratón.
- Fichas de tienda: Batalla del Atlántico y editor de niveles. Capturas y gráfico de cabecera nuevos en los 5 idiomas, con partidas jugadas de verdad.

### Corregido
- Lecciones aéreas: lo señalado sigue el orden real (tarjeta o ficha → botón → punto del mapa) y tiene en cuenta que con el dedo la unidad cae 46 px más arriba.
- En móviles pequeños (360 px) el hueco válido para el cañón medía unos 4 px: la lección amplía el mapa. El botón «Planificar salida» quedaba fuera de la vista y se señalaba «Iniciar operación».
- Tras colocar una unidad, el siguiente toque de la lección colocaba otra. Paneles y avisos ya no tapan lo que hay que tocar.
- Colocar en un sitio no válido avisa en pantalla, no solo en el registro.
- Lista de lecciones: un solo botón principal. Lint: los `.cjs` usan la configuración de Node.

## [Sin publicar] · 23-dic-2026
### Añadido
- Campaña naval **Batalla del Atlántico** (1940-1945, 11 misiones, en los 5 idiomas): buques y submarinos gobernables por puntos y posturas (sonar activo o escucha, radar, profundidad, fuego libre o alto el fuego), convoyes en marcha, torpederos Swordfish, submarinos, corsarios y escoltas enemigos. Motor en `naval_core.js`, mapa en `maps_naval.js` (`npm run navalmap`), datos en `hist/atlantic.js`, pruebas en `tests/naval.test.js`. Fotos de época en las misiones 1, 4, 5, 6, 7, 8 y 10 (fuentes en `hist/img/SOURCES.md`).
- **Lección naval** guiada (en los 5 idiomas): rutas, formación, sonar, cargas de profundidad, cota, silencio y torpedos. Se ofrece al abrir la campaña del Atlántico por primera vez y puede repetirse desde la campaña o el menú de lecciones.
- Teclado completo: cursor en el mapa (flechas e Intro), Escape para volver, mapas del editor y minijuego ARM manejables sin ratón. Pruebas en `tests/a11y.test.js`.
- Integridad también en cifra, no solo como barra. Traducciones fr/de/pt que faltaban (minijuego ARM y Crisis del Estrecho).

### Cambiado
- Interfaz unificada: una sola hoja de estilos con tokens para menús, partida, editor y minijuegos (ver «Sistema visual» en `DESIGN.md`). Privacidad y eliminación de datos usan la misma paleta.
- La tecla para cambiar de pestaña pasa de Tab a D; Tab recorre la interfaz.
- El tamaño de texto escala la tipografía en vez de ampliar la página. Movimiento reducido y contraste alto parten de la preferencia del sistema. Se permite ampliar con el pellizco en los menús.

### Corregido
- Fin de partida: el título de victoria o derrota no se veía nunca, y saltar la animación podía ocultar una sección.
- Cambiar un ajuste ya no devuelve la pantalla arriba ni pierde el foco. Los avisos no tapan el anuncio de oleada. El aviso de girar el móvil salía sin texto.

### Pendiente
- Balance validado solo con un bot; falta playtest con personas.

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
