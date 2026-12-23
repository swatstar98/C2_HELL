# C2 HELL — notas de diseño y arquitectura

Lite sim de mando y control antiaéreo (estilo Command: Modern Operations) con mecánica de tower defense.
Web pura (Canvas 2D + HTML), sin dependencias. Funciona en PC (ratón/teclado) y móvil (táctil).

## Ejecutar
Abre `index.html` (doble clic) o sirve la carpeta (`npx serve .`).
Parámetros de depuración: `?unlock` (todos los niveles), `?level=7` (salta al nivel), `?lang=en|es`.

## Empaquetar para Android (Capacitor)
```
npm init -y && npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init c2hell com.tuempresa.c2hell --web-dir=.
npx cap add android && npx cap sync && npx cap open android
```

## Arquitectura
- Diseño **vertical** (portrait-first; en escritorio se centra una columna). `index.html` + `style.css` + `game.js` (IIFE).
- `maps.js`: **datos generados** (Natural Earth vía world-atlas) en `window.C2_MAPS`: 3 teatros reales (Iberia, Mediterráneo central, Norte de Australia) con anillos [lon,lat] que se proyectan al cargar cada nivel. Conflictos ficticios entre países reales; el teatro cambia cíclicamente por nivel.
- **Dos fases por nivel**: PREPARACIÓN (en pausa: defensas + reparto de aeronaves entre 3 bases) y OPERACIÓN (salidas, radares ON/OFF; desplegar cuesta +50 %). Los misiles antirradar (ARM) cazan emisores encendidos.
- **i18n** (ES + EN, ampliable): `i18n.js` (`I18N.t(clave, {param})`, detección por navegador/`?lang=xx`, se guarda en `localStorage c2hell.lang`), diccionarios en `lang/es.js` y `lang/en.js`. En `game.js` se usa `tr('clave')`; el HTML estático usa `data-i18n`, `data-i18n-aria`, `data-i18n-title`. Los nombres de datos (SAM, aviones, amenazas, mejoras, niveles, activos) son *getters* que consultan el diccionario, así el idioma cambia en caliente desde AJUSTES. Para añadir un idioma: crea `lang/xx.js` con `I18N.add('xx', {...})` (incluye `'lang.name'`) y añade la etiqueta `<script>`. Las claves que falten caen a en → es.
- Progreso en `localStorage c2hell.save`; el idioma va aparte (no se borra con «Borrar progreso»).

## Recompensa y meta-progresión
- **Ceremonia de victoria** (`endLevel` → `startVictory` → `showEnd`): vuelta de honor con zoom al activo mejor defendido, fanfarria, estrellas una a una (sonido + vibración), contadores animados con «tick», etiqueta de *victoria económica*, récords por nivel, medallas, SITREP, tarjetas de desbloqueo (unidades, teatro, amenaza) y logros nuevos. Tocar la pantalla salta la animación.
- **Medallas por nivel** (`MEDALS`, +PM la primera vez): Cielo limpio, Cirujano (`SURG`), Ojo de águila (`EAGLE`), Silencio de radio, Ataque preventivo. Umbrales calibrados con un bot; se ven en el briefing y en la pausa.
- **Logros globales** (`ACH`, 18) con contadores de por vida (`p.life`), recompensa en PM y toast en directo; pantalla LOGROS en menú y campaña.
- **Feedback de combate**: hitstop + golpe grave en derribos balísticos, cráter al destruir una rampa, pulso verde y banner «OLEADA RECHAZADA» en oleadas sin impactos, toasts de hitos (racha ×5/10/20, primer ARM esquivado, medalla perdida).
- **Campaña por teatros**: minimapas reales con 4 nodos por teatro; teatro «asegurado» = azul y rampas tachadas.
- **Estilo** (`COS`): color de estelas y tinte de símbolos propios, desbloqueables por nivel 6 o logros.
- Guardado: `localStorage c2hell.save` → `stars, up, cp, ach, life, medals, rec, set`.

## Bucle de juego
- Niveles 1–12 (duración ≈ 35 s → 5 min), a partir del 13 escalan sin fin. Empiezan en pausa (fase de planificación) y admiten 1×/2×/4×.
- Amenazas: UAS, señuelos (indistinguibles de UAS), misiles de crucero, balísticos. Salen de **rampas hostiles**.
- Defensas (pestaña DEFENSA): AAA, SHORAD, SAM medio, ABM, radar. Cada una con Pk por tipo de amenaza, munición finita, ROE (libre / ahorrar).
- Aviones (pestaña AIRE): F-16C, F-15E, E-2D (AEW), MQ-9. Misiones: CAP, interceptación, ataque a rampa (con % de éxito mostrado), estación AEW/ISR. Combustible, munición, turnaround, bajas por AA enemiga.
- Detección: solo ves lo que cubren radares/sensores (los balísticos se detectan siempre).
- Economía: créditos pasivos + recompensa por derribo; reabastecer munición cuesta créditos.
- Derrota: capital destruida o integridad < 25 %. Estrellas por integridad final (≥65 % / ≥90 %).

## Controles
- Tarjeta del dock: tap = armar, luego tap/arrastrar en el mapa (en táctil el fantasma sube 46 px para no taparlo con el dedo). Arrastrar la tarjeta hacia el mapa también funciona.
- Tap en unidad/contacto/rampa: panel con acciones y % de éxito.
- Teclado: Espacio = pausa, 1/2/3 = 1×/2×/4×, Esc = cancelar o volver atrás, D = cambiar de pestaña. **Tab** recorre la interfaz (no se puede reasignar). En el mapa, las flechas mueven un cursor (con Mayús, más deprisa) e Intro equivale a un toque; en los mapas del editor funciona igual y +/− cambian el zoom.

## Dónde tocar el balance
`SAM`, `AIR`, `THREAT`, `SPAWN_WIN`, `makeLevel()` en `game.js`. `window.__C2` expone el estado para tests headless
(ver el bot de simulación: `step(dt)` avanza la sim sin render).

## Ideas siguientes
Más teatros, más tipos de amenaza (enjambres con evasión), audio real, guardado en la nube, empaquetado Capacitor, más idiomas.

## Créditos
Simbología NTDS: fuente **NTDS Icons** de Peter Ellis Jones — https://github.com/peterellisjones/ntds-icons
(fuente bajo SIL OFL 1.1, código MIT/Apache-2.0). Archivos y licencias en `assets/fonts/`.
La fuente va incrustada en base64 en `style.css` (funciona desde `file://` y en Capacitor); si no carga, el juego usa símbolos vectoriales de respaldo.

## Profundidad táctica (Fase A)
- **Clima** por nivel (despejado/niebla/noche/tormenta): multiplica el alcance de sensores (`WX`, `emRange`); la tormenta frena las aeronaves. Overlay visual y chip `#wx`.
- **Guerra electrónica**: evento `jam` reduce un emisor a ×.35 durante 16 s; apagarlo 2 s lo resintoniza.
- **Eventos en nivel**: refuerzos, ataque sorpresa (drones desde un flanco), orden del mando (proteger un activo 40 s, +120 créditos), interferencia.
- **Oleadas concentradas** (nivel ≥5): foco en un objetivo, a veces en dos ejes con llegada simultánea. **Drones evasivos** (nivel ≥7) con Pk ×.78.
- **Unidades nuevas**: CIWS láser, destructor DDG (solo en el mar a ≤ `PORT_R` de un puerto), AH-64, nodriza KC-46 (repostaje en vuelo).
- **Dificultad** Normal/Veterano/Experto (`DIFF`): amenazas, créditos y PM; medalla «Temple» y 3 logros nuevos.

## Teatros y modos (Fase B)
- `maps2.js` añade 4 teatros (Báltico, Mar Rojo, Taiwán, Balcanes) generados con `world-atlas` (Natural Earth, dominio público). Niveles 13-28 (4 por teatro); `theaterOf(n)`, `CAMP_N()`, `levelsOf(k)` lo generalizan.
- `newGame(n, cfg)`: `cfg = {mode:'endless'|'daily'|'special', ...}`; `buildModeLevel(cfg)` construye el nivel. Los modos no tocan estrellas/medallas de campaña; pagan PM y puntúan.
- **Sin fin**: oleadas generadas al vuelo (`endlessWave`), rampas que se reconstruyen, puntuación = derribos + oleadas + oleadas limpias. Top‑5 local (`p.endless`).
- **Reto diario**: nivel fijado por la fecha (`dailyConfig`, semilla FNV). La *composición* del nivel (teatro, clima, regla, oleadas, rampas) es idéntica para todos; los dados del combate no están sincronizados. Racha diaria (`p.daily`). `?date=YYYY-MM-DD` para pruebas.
- **Misiones especiales** (`SPECIALS`): Solo aire, Austeridad, Tormenta perfecta, Enjambre, Lluvia de misiles (`lv.rule`).
- Marcadores: solo en el dispositivo; la clasificación online queda para el endpoint opcional de la Fase D.

## Audio, repetición y accesibilidad (Fase C)
- **Música** procedural (WebAudio, tema en re menor con samples VSCO 2, o sintetizador si no cargan) con 4 niveles de intensidad según la situación (`musicLevel`), que cambian a principio de compás (`musicBar`). **Temas por campaña** (`SND.THEMES`, `audio/themes/`): planificación, operación y (principal e inglesa) crítico, con fundido; si no cargan, suena la música procedural. **Ambiente**: bucle de 2 min `audio/cic-loop.mp3` con bus y ajuste propios (`SET.amb`). Bus separado del SFX; `AudioContext.resume()` en el primer gesto (necesario en iOS) y suspensión al pasar a segundo plano.
- **Repetición**: instantáneas a 10 Hz de los últimos 14 s (`RP`), reproducibles tras una derrota. **Cámara lenta** (×0,3) tras un impacto grave (`FXS.slow`).
- **Accesibilidad**: modo daltónico (paleta naranja/celeste/amarillo + CSS vars), tamaño de texto A/A+/A++ (token `--ts`), pausa automática al abrir un panel.
- **Idiomas**: es, en, fr, de, pt (`lang/*.js`; `tools` de generación en el repo de trabajo). Los nombres de país del mapa solo están localizados en es/en.

## Entrega móvil (Fase D)
- **PWA** (`manifest.webmanifest`, `sw.js`, iconos) y **Capacitor 8** (Android targetSdk 36, iOS con SPM) (`capacitor.config.json`, `tools/build_www.js` → `www/`). Las carpetas `android/` e `ios/` se regeneran con `npm run native:add:*` y `tools/patch_native.js` las parchea (vertical, VIBRATE, notch; iOS solo vertical y sin barra de estado).
- `buzz()` usa `Capacitor.Plugins.Haptics` si existe (iOS) y `navigator.vibrate` si no. `nativeInit()` oculta la barra de estado, gestiona el botón atrás y pausa en segundo plano. `SND.init()` reanuda el AudioContext y arranca un `<audio>` silencioso (truco del interruptor de silencio de iOS).
- **Red opcional** (`Net`, `showSaveTools`, `showBoard`): copia de seguridad por código `C2H1.`, y con `config.js` + `server/server.js`: marcadores, telemetría anónima (opt‑in) y guardado en la nube por código.

## Fase E — Tienda
- Campaña de 12 niveles gratis; de pago único: **Juego completo** (`c2hell_full`: teatros extra, Sin fin, Reto diario, Misiones especiales) o **pack por teatro** (`c2hell_pack_<id>`, 4 niveles). Sin anuncios.
- `Store` (game.js) gestiona derechos (`save.iap`, fuera de `SAVE_KEYS`), precios y compra; `unlocked(n)`, `showBrief`, `newGame` y `showModes` consultan `Store.theater(k)` / `Store.modes()`.
- Pasarela por contrato `window.C2_BILLING`; `initBilling()` la rellena con `@capgo/native-purchases` en nativo. Modos `off/sim/live/nobilling` (ver README_DELIVERY.md).
- El primer nivel de un pack comprado se abre sin exigir los anteriores; el resto del pack sigue la progresión por estrellas.

## Fase F — Feedback de playtest (tutorial, textos, aviones en el mapa)
- **Tutorial = nivel** (`mode:'tut'`, `tutLevel()`): 16 pasos con ventanas emergentes (`TSTEPS`, `coachShow/Next/Tick`) que explican y exigen cada acción (colocar baterías, abrir AIRE/RADARES, encender/apagar radares, iniciar operación, tocar un contacto, enviar un caza). Se pausa en los pasos de acción durante la operación. Oleadas suaves y deterministas; no cuenta para estadísticas ni logros. Es gratis, se puede omitir, y es la primera entrada de la campaña (la primera vez, «Campaña» lo lanza directamente).
- **Textos más grandes:** fuentes del CSS ×1,2 (mínimo 12 px) y etiquetas del mapa ≥ 11,5 px; log más corto.
- **Aviones en el mapa:** los aviones en hangar se dibujan como **fichas tocables** junto a su base (`airChips/drawAirChips/hitChip`). En operación: tocar ficha → arma la salida de ese avión → tocar destino (CAP/AEW/ISR, interceptar contacto o atacar emplazamiento). También se puede **arrastrar la ficha** hasta el destino. En preparación, tocar la ficha abre su panel (cambiar de base). La pestaña AIRE sigue valiendo para comprar.

## Guerra naval (Batalla del Atlántico)
- Con un buque seleccionado, tocar el mar es ir allí y tocar un contacto es atacarlo; sin órdenes, la escolta mantiene su puesto junto al convoy y persigue por su cuenta a los submarinos cercanos.
- El sonar activo llega más lejos pero pone en guardia al submarino; en superficie solo lo ven serviolas, radar o aviones. Las cargas de profundidad hacen perder el contacto un momento; el Hedgehog no.
- Símbolos NTDS: figura completa = superficie, mitad inferior = sumergido. Ampliar la flota solo es posible en preparación.
- Un convoy en formación cerrada encaja también los tiros largos; dispersarlo lo evita, a cambio de no poder escoltarlo.

## Campañas históricas (PoC: Guerra de Corea)

- **Datos** en `hist/<id>_*.js` → `window.C2_HIST[id]`; mapa real en `maps_hist.js` (`window.C2_HMAPS`, generado con `g/gen_korea.js` desde world-atlas 50m, no incluido en el repo salvo que se copie).
- Una campaña = `*_core.js` (nombre, intro, epílogo, capítulos, `era`), `*_m1..m4.js` (24 misiones, 6 por archivo) y `*_units.js` (fichas del archivo + glosario).
- `era` aplica overrides sobre SAM/AIR/THREAT (`applyEra`, con snapshot BASE) y `era.str` (textos UI/nombres por idioma; `tr()` lo consulta primero).
- Misión: `{n,ch,date,place,name,ctx,obj,out,fact,notes,view,wx,as,sites[[nombre,lat,lon,sanct?]],front,w{n,pts,mix,ramp},cr,inc,fleet,def,unit}`. Las unidades se desbloquean por nº de misión (`era.unlock`). Sin mejoras permanentes. Notas «RADIO» a t=[s].
- Progreso: `save.hist[camp] = {stars:{m:n}, best:{m:{ig,time}}}`; misiones secuenciales (`?unlock` lo salta). Estrellas por integridad ≥90/≥65.
- Para añadir un conflicto: nuevo mapa en `C2_HMAPS`, nuevos archivos `hist/`, registrar en `index.html`, `sw.js` y `tools/build_www.js`, y una entrada en el hub (`HIST`).
- **Traducciones**: los datos llevan `{es,en}`; fr/de/pt se añaden en `hist/<id>_<lang>.js` con `C2_HTR(id, lang, {'ruta|del|texto': '...'})` (rutas como `missions|0|ctx`, `era|str|hint.sam`, `units|f86|d`). Se cargan después de los datos. Lo que no está traducido cae a inglés (p. ej. designaciones de aviones). Las especificaciones de fichas (`sp`) se derivan de un pequeño diccionario en `korea_units.js`.
- **Pago**: producto `c2hell_camp_<id>` (no incluido en «Juego completo»); `C.free` misiones gratis (Corea: 4). Lógica en `Store.camp()` y `histPaid()`.
- **Mejoras propias**: `C.upg` (ids del motor, nombres/descripciones propios); puntos de campaña `save.hist[id].cp` (primera victoria 10+10×★; repetir +5 por ★ extra); niveles en `save.hist[id].up`; `G.up` de una misión histórica sale de ahí (no de las mejoras de la campaña moderna).
- Contenido escrito sin revisión de historiador.

## Impacto alto/medio sobre las campañas (Fase G)
- **Objetivos de misión** (`ms.goal`, `ms.lim` en `hist/<camp>_m*.js`): `evac` (proteger un activo y llenar una barra de evacuación en T s), `strike` (destruir N sitios con misiones de ataque), `ace` (N derribos aéreos), `keep` (activo con ≥ X % de integridad al final). Sin `goal` = sobrevivir. `lim` multiplica la munición inicial. Motor: `goalInit/goalTick/goalProgress` en `game.js`; chip `#goal` en el HUD; el motivo de derrota (`goal.fail.*`) sale en el debrief.
- **Skin de época** (`era.skin`): mar sepia, rejilla y textos, cian → fósforo verde, viñeta y scanlines; se aplica con `applyEra → skinApply` (clase `body.s50`) y se retira al volver al menú. Los toasts «hist» salen como teletipo (`ttyType`).
- **Fotos de archivo**: `hist/img/` + `hist/img/credits.js`. `histImg` solo pinta una figura si existe crédito (licencia) para esa foto. No hay fotos incluidas: `tools/fetch_hist_photos.js` las descarga/redimensiona desde `manifest.json` (rellenar URLs de dominio público/CC con atribución) y escribe `credits.js`.
- **Indicativos y ases**: `era.callsigns` (por campaña) → `an(a)`; los derribos se acumulan en `save.hist[camp].aces`. Panel de ases en el hub de campaña, «mejor piloto» en el debrief.
- **Condecoraciones**: `C.ribbons` con condiciones evaluadas por `ribbonOk`; se guardan en `save.hist[camp].rib`.
- **Parte de misión compartible**: `reportCard(d)` dibuja un PNG en canvas; `shareReport` usa Web Share con archivo y cae a descarga.
- **Tienda**: `tools/store_shots.js` (capturas 1080×1920 ×5 idiomas), `tools/store_graphic.js` (feature graphic 1024×500), `store/listing_<lang>.md`. Playtests: `PLAYTEST.md`.
- **Limitaciones conocidas**: sin fotos reales, sin trailer por campaña, balance verificado solo con bot, fr/de/pt sin revisión nativa, comportamiento de Web Share en Capacitor sin probar en dispositivo.

- **Fase H (UI móvil)**: barra de mando inferior (#cmd, zona del pulgar) con INICIAR/velocidades, menú y sonido junto a la integridad, objetivos táctiles ≥44 px (--tap), safe areas. (Las esquinas achaflanadas y los marcos tipo visor se retiraron en la unificación visual: ver «Sistema visual».) Solo CSS/DOM del HUD; el canvas y los iconos del mapa no se tocan. Comparativa en store/ui/.
## Sistema visual
Una sola identidad para menús, HUD, editor y minijuegos. Revisado con las reglas de [Impeccable](https://impeccable.style) (`npx impeccable detect style.css index.html`).
- **Tokens** (`:root` en `style.css`): superficies `--ground/--pan/--pan2/--pan3/--well`, bordes `--bd/--bd2`, tinta `--ink/--ink2/--ink3`, acción `--acc/--accBg/--onAcc`, estado `--green/--amber/--red/--cyan`, foco `--focus`, tipografía `--ui/--mono/--f1…--f5` × `--ts`, espacio `--s1…--s5`, radio `--r`. Ningún color, radio o tamaño suelto fuera de ellos: la piel de los años 50 y los modos de contraste solo cambian tokens.
- **Significado del color**: azul = acción o selección; ámbar = recurso, objetivo o aviso; rojo = hostil o daño; verde = operativo. El color nunca va solo: lo acompaña texto o símbolo.
- **Una acción principal por pantalla** (`.big.go`, azul relleno). El resto, `.big` o `.pbtn`. Ajustes de elección: `.seg`; de sí/no: `role=switch`.
- **Tipografía**: `--ui` para leer, `--mono` solo para cifras y datos. Mínimo 12 px.
- **No usar**: brillos, franjas laterales de color, esquinas achaflanadas, rebotes, rayas de fondo ni emojis como iconos de interfaz (iconos en SVG con `.i`).
- **Accesibilidad**: contraste ≥ 4,5:1, objetivos ≥ 44 px (`--tap`), foco siempre visible, pellizco de zoom permitido. Con una pantalla abierta, `#app` queda `inert`. `showOverlay` pone el foco en el título y, si repinta la misma pantalla, conserva foco y desplazamiento; dentro de un panel se usa `keepFocus`. `labelControls` pone nombre y estado a los controles. Movimiento reducido y contraste alto toman como valor inicial la preferencia del sistema. Pruebas: `tests/a11y.test.js`.

## Editor de niveles de jugador
- **`level_core.js`** (`window.C2_LEVEL`, también `require` desde Node): modelo de nivel v1 (`LIMITS` compartidos con la UI), **validación/saneado** (`validateLevel`, descarta campos desconocidos, acota números y textos), **codec** (`C2L1.` + JSON comprimido en base64url; límites `maxCode`/`maxJson`), **teatro** (`worldTheater`, `frameBox`, `sidesInFrame`: arma el teatro del nivel a partir del mundo) y **almacén** (`makeStore`, `localStorage c2hell.levels`; mejor resultado local por nivel).
- **`maps_world.js`**: mundo completo generado por `tools/make_world_map.js` (`npm run world`), cargado **perezosamente** (`loadWorld()`) al abrir el editor o jugar un nivel de jugador; no está en el arranque (el coste de inicio no cambia). El **esquema de ids de país está congelado** (3 dígitos o `x-slug`): reasignarlos rompería niveles guardados y códigos compartidos.
- **Modo `user`** (`newGame(1, {mode:'user', level, key, back})` → `userLevel`): exento de la puerta de la tienda (como `tut`), sin mejoras permanentes, sin dificultad, sin PM/estrellas/logros/`p.life`/`Net.score`. Los bandos se muestran solo como «hostil»/«propio» (sin nombres reales). El final (`endUser`) solo actualiza el mejor resultado y vuelve al paso del editor desde el que se probó.
- **Encuadre seguro `MIN_H`**: todo lo que se coloca debe caer dentro del encuadre medido a `LVL.MIN_H`, no a `computeH()`; así lo que está dentro en un dispositivo está dentro en todos (los más apaisados recortan por arriba y abajo). El editor oscurece la franja exterior.
- **Compartir**: código de texto + QR (`vendor/qrcode.js`), todo sin conexión. Pendiente (fase posterior): enlaces/archivos `.c2l` con un toque, compartir archivos reales y lectura de QR con cámara.
