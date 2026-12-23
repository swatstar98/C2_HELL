/* Campaña naval: BATALLA DEL ATLÁNTICO (1940-1945). Acciones reales con buques y submarinos gobernables (motor en naval_core.js, mapa en maps_naval.js).
 * Reconstrucción jugable: situación, buques y desenlace son históricos; el número de barcos y las posiciones, representativos.
 * ms.sea = { T duración s, radar, hfdf, hedgehog, esm (el enemigo detecta tu radar), dcMul, buy [clases], names {clase: [...]},
 *   conv { path [[x, dy]…], ships [[nombre, tipo?, [dx, dy]?]…] }, own [[clase, nombre, x, dy, {depth, spdK, hp}]…], foes [[uboat|raider|escort, nombre, x, dy, t, {hp, spd, dmgK, ai, path, guard, off, torp, depth}]…] } */
(function () {
  const T = (es, en) => ({ es, en });
  const H = window.C2_HIST = window.C2_HIST || {};
  const K = H.atlantic = { id: 'atlantic', naval: true, years: '1940–1945', map: 'atlantic', missions: [], units: {}, gloss: [] };
  const conv = (n, names) => Array.from({ length: n }, (_, i) => [names[i] || 'Nº ' + (i % 3 + 1) + (Math.floor(i / 3) + 1)]);   // sin nombre conocido: gallardete columna/fila, como en los convoyes reales
  K.name = T('Batalla del Atlántico', 'Battle of the Atlantic');
  K.sub = T('Mando de escoltas y submarinos aliados · 11 misiones', 'Allied escort and submarine command · 11 missions');
  K.intro = T('Atlántico, 1940. Gran Bretaña depende de los barcos que cruzan el océano. Mandas escoltas y submarinos: tú decides dónde navegan, qué escuchan y cuándo disparan, mientras la defensa aérea sigue siendo cosa tuya. Once acciones reales, de la noche más negra de los convoyes al único duelo entre dos submarinos sumergidos.',
    'Atlantic, 1940. Britain depends on the ships that cross the ocean. You command escorts and submarines: you decide where they steer, what they listen for and when they fire, and air defense is still your job. Eleven real actions, from the convoys\' darkest night to the only duel between two submerged submarines.');
  K.epi = T('La batalla del Atlántico duró del primer día de la guerra en Europa al último. Se hundieron unos 3500 mercantes aliados y murieron más de 30 000 marinos mercantes. Alemania perdió 783 submarinos y unos 30 000 de sus 40 000 tripulantes, la proporción de bajas más alta de cualquier arma del conflicto (las cifras varían según la fuente). Ganaron los convoyes: escoltas entrenadas, radar, HF/DF, portaaviones de escolta y descifrado, todo a la vez.',
    'The Battle of the Atlantic lasted from the first day of the war in Europe to the last. Some 3,500 Allied merchant ships were sunk and more than 30,000 merchant seamen died. Germany lost 783 U-boats and about 30,000 of their 40,000 crew, the highest loss rate of any service in the war (figures vary by source). The convoys won: trained escorts, radar, HF/DF, escort carriers and codebreaking, all together.');
  K.ribbons = [
    { id: 'star', name: T('Estrella 1939-1945', '1939–1945 Star'), desc: T('Estrella de campaña británica por servicio operativo. Gana tu primera misión.', 'British campaign star for operational service. Win your first mission.'), st: [['#1b2a5c', 1], ['#b3202c', 1], ['#7fb6dc', 1]], c: { t: 'wins', n: 1 } },
    { id: 'atl', name: T('Estrella del Atlántico', 'Atlantic Star'), desc: T('Para quienes sirvieron a flote en la batalla del Atlántico. Completa los capítulos I y II.', 'For those who served afloat in the Battle of the Atlantic. Complete chapters I and II.'), st: [['#2a4fa0', 1], ['#f4f4f4', 1], ['#2f8f73', 1]], c: { t: 'chapter', n: 2 } },
    { id: 'arc', name: T('Estrella del Ártico', 'Arctic Star'), desc: T('Creada en 2012 para los veteranos de los convoyes a la URSS. Completa el capítulo III.', 'Created in 2012 for veterans of the convoys to the USSR. Complete chapter III.'), st: [['#7fb6dc', 2], ['#1b2a5c', 1], ['#b3202c', 2], ['#f4f4f4', 1]], c: { t: 'chapter', n: 3 } },
    { id: 'dsc', name: T('Cruz de Servicios Distinguidos', 'Distinguished Service Cross'), desc: T('Por valentía ante el enemigo en la mar. Consigue 3 estrellas en 5 misiones.', 'For gallantry against the enemy at sea. Earn 3 stars in 5 missions.'), st: [['#1b2a5c', 1], ['#f4f4f4', 1], ['#1b2a5c', 1]], c: { t: 'stars3', n: 5 } },
    { id: 'dso', name: T('Orden de Servicios Distinguidos', 'Distinguished Service Order'), desc: T('Por mando sobresaliente en combate. Completa las 11 misiones.', 'For outstanding command in action. Complete all 11 missions.'), st: [['#1b2a5c', 1], ['#b3202c', 5], ['#1b2a5c', 1]], c: { t: 'all' } }
  ];
  K.upg = [
    { id: 'budget', cost: 20, max: 4, name: T('Astilleros del Clyde', 'Clyde shipyards'), desc: T('+10 % de créditos iniciales por rango.', '+10% starting credits per rank.') },
    { id: 'pk', cost: 30, max: 4, name: T('Escuela de Tobermory', 'Tobermory training'), desc: T('+5 % de acierto por rango: cañones, cargas, aviones y antiaérea.', '+5% accuracy per rank: guns, depth charges, aircraft and AA.') },
    { id: 'ammo', cost: 25, max: 4, name: T('Raíles de popa ampliados', 'Extended stern racks'), desc: T('+12 % de cargas de profundidad y munición antiaérea por rango.', '+12% depth charges and AA ammunition per rank.') },
    { id: 'radar', cost: 25, max: 4, name: T('Operadores de escucha', 'Sensor operators'), desc: T('+8 % de alcance de sonar y radar por rango.', '+8% sonar and radar range per rank.') },
    { id: 'armor', cost: 35, max: 4, name: T('Control de averías', 'Damage control'), desc: T('−7 % de daño recibido por rango, también en los mercantes.', '−7% damage taken per rank, merchant ships included.') }
  ];
  K.chapters = [
    { n: T('I · Los tiempos felices', 'I · The Happy Time'), d: T('oct – dic 1940', 'Oct – Dec 1940'), t: T('Caída Francia, los submarinos alemanes salen al Atlántico desde Lorient y Brest. Atacan de noche y en superficie, donde el ASDIC no los oye. Las escoltas son pocas, sin radar y sin doctrina común.', 'With France fallen, German U-boats reach the Atlantic from Lorient and Brest. They attack at night and on the surface, where ASDIC cannot hear them. Escorts are few, with no radar and no common doctrine.') },
    { n: T('II · El Atlántico responde', 'II · The Atlantic fights back'), d: T('mar – dic 1941', 'Mar – Dec 1941'), t: T('Llegan el radar embarcado, los grupos de escolta permanentes y el primer portaaviones de escolta. La Kriegsmarine pierde a sus ases y a su mayor acorazado.', 'Shipborne radar, permanent escort groups and the first escort carrier arrive. The Kriegsmarine loses its aces and its greatest battleship.') },
    { n: T('III · Ártico', 'III · Arctic'), d: T('feb – sep 1942', 'Feb – Sep 1942'), t: T('Los convoyes a la URSS pasan entre el hielo y la Noruega ocupada, al alcance de buques, submarinos y torpederos a la vez.', 'The convoys to the USSR pass between the ice and occupied Norway, within reach of ships, U-boats and torpedo bombers all at once.') },
    { n: T('IV · La marea cambia', 'IV · The tide turns'), d: T('may 1943 – feb 1945', 'May 1943 – Feb 1945'), t: T('En mayo de 1943 los submarinos pierden la batalla. Quedan un último crucero de batalla y las armas secretas que Alemania intenta salvar.', 'In May 1943 the U-boats lose the battle. A last battlecruiser remains, and the secret weapons Germany tries to save.') }
  ];
  /* Ranuras del motor aéreo reutilizadas: f16 = caza embarcado, ah64 = torpedero Swordfish. asv/asvDmg/bombs: ataque a buques. */
  K.era = {
    air: {
      f16: { short: 'F4F', name: 'Martlet / Sea Hurricane', cost: 110, speed: 170, fuel: 90, ammo: 6, reload: 1, mspeed: 480, mcost: 10, engage: 120, radar: 130, strike: 0, orbit: 34, turn: 14, unlock: 1, pk: { drone: .6, cruise: .55, ballistic: 0, arm: 0 } },
      ah64: { short: 'SWD', name: 'Fairey Swordfish', cost: 120, speed: 80, fuel: 130, ammo: 0, engage: 120, radar: 170, strike: 0, orbit: 28, turn: 18, unlock: 1, asv: .55, asvDmg: 80, bombs: 1, pk: {} }
    },
    thr: {
      drone: { spd: 50, dmg: 14, val: 40, bounty: 8, tag: 'BMR' }, decoy: { spd: 34, dmg: 0, val: 10, bounty: 4, tag: 'REC' },
      cruise: { spd: 44, dmg: 26, val: 90, bounty: 14, tag: 'TRP' }, ballistic: { spd: 90, dmg: 10, val: 90, bounty: 14, tag: 'CZA' }
    },
    str: {
      'hud.level': T('MISIÓN', 'MISSION'), 'log.level': T('MISIÓN {n} — {name} · {th}', 'MISSION {n} — {name} · {th}'), 'th.atlantic.name': T('ATLÁNTICO', 'ATLANTIC'),
      'tab.def': T('FLOTA', 'FLEET'), 'restock.title': T('Reponer cargas y munición de todos los buques [F]', 'Replenish depth charges and ammunition for all ships [F]'),
      'sam.esc.name': T('Corbeta de escolta', 'Escort corvette'), 'sam.esc.desc': T('Barata, con ASDIC y muchas cargas. Lenta: un submarino en superficie corre más.', 'Cheap, with ASDIC and plenty of depth charges. Slow: a surfaced U-boat can outrun it.'),
      'sam.dd.name': T('Destructor', 'Destroyer'), 'sam.dd.desc': T('Rápido y completo: ASDIC, cargas, cañones, torpedos y buena antiaérea.', 'Fast and versatile: ASDIC, depth charges, guns, torpedoes and good AA.'),
      'sam.ca.name': T('Crucero', 'Cruiser'), 'sam.ca.desc': T('Cañones potentes y la mejor vista. No caza submarinos.', 'Strong guns and the best lookout. Cannot hunt submarines.'),
      'sam.bb.name': T('Acorazado', 'Battleship'), 'sam.bb.desc': T('Artillería pesada de largo alcance y mucho blindaje. No caza submarinos.', 'Long-range heavy guns and thick armor. Cannot hunt submarines.'),
      'sam.sub.name': T('Submarino', 'Submarine'), 'sam.sub.desc': T('Torpedos y escucha pasiva. Rápido arriba, invisible abajo.', 'Torpedoes and passive listening. Fast on top, invisible below.'),
      'air.f16.role': T('Caza embarcado', 'Carrier fighter'), 'air.f16.mission': T('Protege el convoy de aviones', 'Protects the convoy from aircraft'),
      'air.ah64.role': T('Torpedero', 'Torpedo bomber'), 'air.ah64.mission': T('Ataca buques y submarinos', 'Attacks ships and submarines'),
      'thr.drone': T('Bombarderos (Ju 88)', 'Bombers (Ju 88)'), 'thr.decoy': T('Reconocimiento (BV 138)', 'Reconnaissance (BV 138)'), 'thr.cruise': T('Fw 200 y torpederos He 111', 'Fw 200s and He 111 torpedo bombers'), 'thr.ballistic': T('Cazas', 'Fighters'), 'thr.arm': T('Ataque a radares', 'Radar attack'),
      'kind.drone': T('BMR', 'BMR'), 'kind.decoy': T('REC', 'REC'), 'kind.cruise': T('TRP', 'TRP'), 'kind.ballistic': T('CZA', 'FTR'), 'kind.arm': T('RAD', 'RAD'),
      'site.name': T('AERÓDROMO-{n}', 'AIRFIELD-{n}'), 'p.siteSub': T('Aeródromo hostil', 'Hostile airfield'), 'br.sites': T('Aeródromos hostiles', 'Hostile airfields'),
      'hist.sanct': T('Fuera de tu alcance: solo puedes defenderte de sus salidas.', 'Out of your reach: you can only defend against its sorties.'),
      'hint.air2': T(' Toca un <b>contacto</b> aéreo para interceptarlo (Pk {u}%).', ' Tap an air <b>contact</b> to intercept it (Pk {u}%).'),
      'hint.plan': T('Coloca tus buques: toca uno y luego el mar. Después, INICIAR.', 'Place your ships: tap one, then the sea. Then START.'),
      'log.wave': T('ATAQUE AÉREO {i}/{m} — {n} aviones', 'AIR RAID {i}/{m} — {n} aircraft')
    }
  };
  const M = K.missions, add = o => { o.n = M.length + 1; M.push(o); };

  /* ---- I ---- */
  add({ ch: 0, date: [1940, 10, 18], place: T('Noroeste de Rockall', 'Off Rockall'), name: T('La noche de los cuchillos', 'Night of the Long Knives'),
    ctx: T('El convoy lento SC 7 se acerca a Escocia tras dos semanas de mar. Un puñado de escoltas que nunca han trabajado juntas lo protege. Esa noche, cinco submarinos atacan a la vez en superficie: es una de las primeras «manadas de lobos».',
      'Slow convoy SC 7 nears Scotland after two weeks at sea. A handful of escorts that have never worked together protect it. That night five U-boats attack together on the surface: one of the first "wolf packs".'),
    obj: T('Lleva el convoy a puerto. Toca una escolta y después el mar para enviarla allí; toca un contacto enemigo para que lo persiga. Sin órdenes, mantiene su puesto junto al convoy y sale sola tras los submarinos cercanos.',
      'Bring the convoy home. Tap an escort, then the sea to send it there; tap an enemy contact to make it give chase. With no orders it keeps station on the convoy and goes after nearby U-boats by itself.'),
    out: T('SC 7 perdió 20 de sus 35 barcos y las escoltas no hundieron ningún submarino: pasaron buena parte de la noche recogiendo náufragos. El U-99 de Otto Kretschmer hundió seis o siete. La noche siguiente, el convoy HX 79 perdió otros 12.',
      'SC 7 lost 20 of its 35 ships and the escorts sank no U-boats: they spent much of the night picking up survivors. Otto Kretschmer\'s U-99 sank six or seven. The next night convoy HX 79 lost another 12.'),
    fact: T('La corbeta HMS Bluebell, con unos 85 tripulantes, llegó al Clyde con más de 200 náufragos a bordo.', 'The corvette HMS Bluebell, with a crew of about 85, reached the Clyde carrying more than 200 survivors.'),
    notes: [[14, T('Cuidado: el ASDIC solo oye submarinos sumergidos. En superficie dependes de los serviolas.', 'Careful: ASDIC only hears submerged boats. On the surface you depend on your lookouts.')], [95, T('Más periscopios. No dejes un costado del convoy sin escolta.', 'More periscopes. Do not leave one side of the convoy uncovered.')]],
    view: [57.6, -9.5, 9], wx: 'night', nw: [T('Corbetas y balandras de escolta', 'Escort corvettes and sloops')], goal: { t: 'convoy', n: 5 }, cr: 380, inc: 1.2, def: 0, sites: [], unit: 'flower',
    sea: { T: 200, hfdf: true, dcMul: .95, buy: ['esc'], names: { esc: ['HMS Heartsease', 'HMS Fowey', 'HMS Gladiolus'] },
      conv: { path: [[190, -230], [620, 230]], ships: conv(9, ['Assyrian', 'Beatus', 'Convallaria', 'Creekirk', 'Empire Brigade', 'Empire Miniver', 'Fiscus', 'Languedoc', 'Blairspey']) },
      own: [['esc', 'HMS Leith', 230, -110], ['esc', 'HMS Bluebell', 90, -190], ['esc', 'HMS Fowey', 300, -260]],
      foes: [['uboat', 'U-46', 480, -260, 6], ['uboat', 'U-101', 120, 170, 18], ['uboat', 'U-123', 640, -60, 48], ['uboat', 'U-100', 260, 300, 70], ['uboat', 'U-99', 660, 120, 100]] } });

  add({ ch: 0, date: [1940, 11, 5], place: T('Atlántico central', 'Mid-Atlantic'), name: T('El Jervis Bay', 'The Jervis Bay'),
    ctx: T('El convoy HX 84 solo lleva una escolta: el HMS Jervis Bay, un transatlántico armado con siete viejos cañones de 152 mm. Al atardecer aparece el acorazado de bolsillo Admiral Scheer, con piezas de 280 mm. El capitán Fegen pone proa al enemigo.',
      'Convoy HX 84 has a single escort: HMS Jervis Bay, a liner armed with seven old 6-inch guns. At dusk the pocket battleship Admiral Scheer appears with 11-inch guns. Captain Fegen steers straight for the enemy.'),
    obj: T('No puedes hundir al Scheer: gana tiempo hasta la noche. Interpón al Jervis Bay y toca un mercante para DISPERSAR el convoy en el momento justo.',
      'You cannot sink the Scheer: buy time until dark. Put the Jervis Bay in the way and tap a merchant ship to SCATTER the convoy at the right moment.'),
    out: T('El Jervis Bay ardió y se hundió con unos 190 hombres, pero entretuvo al Scheer lo suficiente. De los 37 o 38 mercantes, el alemán solo alcanzó a hundir cinco o seis, según la fuente. Fegen recibió la Cruz Victoria a título póstumo.',
      'The Jervis Bay burned and sank with about 190 men, but held the Scheer long enough. Of the 37 or 38 merchant ships the German sank only five or six, depending on the source. Fegen was awarded the Victoria Cross posthumously.'),
    fact: T('El petrolero San Demetrio fue abandonado en llamas. Parte de su tripulación volvió a abordarlo dos días después, apagó el fuego y lo llevó hasta el Clyde.', 'The tanker San Demetrio was abandoned in flames. Part of her crew reboarded her two days later, put out the fire and brought her to the Clyde.'),
    notes: [[6, T('Humo por el norte. ¡Silueta de acorazado!', 'Smoke to the north. Battleship silhouette!')]],
    view: [52.75, -32.2, 10], wx: 'clear', nw: [T('Orden: DISPERSAR CONVOY', 'Order: SCATTER CONVOY')], goal: { t: 'convoy', n: 6 }, cr: 0, inc: 1, def: 0, sites: [], unit: 'scheer',
    sea: { T: 170, buy: [], conv: { path: [[430, 60], [820, 20]], ships: conv(9, ['Rangitiki', 'Maidan', 'Trewellard', 'Kenbane Head', 'Beaverford', 'Fresno City', 'San Demetrio', 'Stureholm', 'Cornish City']) },
      own: [['ca', 'HMS Jervis Bay', 440, -60, { spdK: .75, hp: 130 }]], foes: [['raider', 'Admiral Scheer', 600, -330, 4, { hp: 900, spd: 11, dmgK: 1.15 }]] } });

  add({ ch: 0, date: [1940, 12, 15], place: T('Estuario de la Gironda', 'Gironde estuary'), name: T('El submarino que volvió del fondo', 'The submarine that came back'),
    ctx: T('El HMS Thunderbolt patrulla frente a Burdeos, base de los submarinos italianos del Atlántico. Una vela asoma entre las olas: el Capitano Tarantini regresa a puerto escoltado por pequeños buques antisubmarinos.',
      'HMS Thunderbolt patrols off Bordeaux, base of the Italian Atlantic submarines. A conning tower shows among the waves: the Capitano Tarantini is returning to port, escorted by small anti-submarine vessels.'),
    obj: T('Tu primer submarino. Hunde al Tarantini antes de que entre en el estuario. Navega en SUPERFICIE para ir rápido, pasa a PERISCOPIO para acercarte y disparar, baja a PROFUNDO para escapar. Parado y en silencio, cuesta mucho oírte.',
      'Your first submarine. Sink the Tarantini before it enters the estuary. Run on the SURFACE for speed, go to PERISCOPE depth to close in and fire, dive DEEP to escape. Stopped and silent, you are very hard to hear.'),
    out: T('El Thunderbolt lanzó una salva de torpedos y hundió al Tarantini; solo sobrevivieron cinco de sus tripulantes. Las escoltas respondieron con cargas de profundidad sin alcanzarlo.',
      'Thunderbolt fired a spread of torpedoes and sank the Tarantini; only five of her crew survived. The escorts answered with depth charges without hitting her.'),
    fact: T('El Thunderbolt era el antiguo HMS Thetis, hundido en pruebas en junio de 1939 con 99 muertos. Fue reflotado, reparado y rebautizado.', 'Thunderbolt was the former HMS Thetis, lost on trials in June 1939 with 99 dead. She was raised, repaired and renamed.'),
    notes: [[5, T('Hélices al oeste. Las escoltas salen a recibirlo.', 'Propellers to the west. The escorts are coming out to meet it.')]],
    view: [45.3, -2.6, 5], wx: 'clear', nw: [T('Submarinos: profundidad, batería y torpedos', 'Submarines: depth, battery and torpedoes')], goal: { t: 'sink', x: 'Cap. Tarantini' }, cr: 0, inc: 1, def: 0, sites: [], unit: 'tclass',
    sea: { T: 170, buy: [], own: [['sub', 'HMS Thunderbolt', 480, 130, { depth: 1 }]],
      foes: [['uboat', 'Cap. Tarantini', 60, -170, 1, { ai: 'transit', spd: 5, torp: 0, path: [[420, -110], [735, -70]] }], ['escort', 'V 401', 90, -120, 1, { guard: 'Cap. Tarantini', off: [48, 34], hp: 60 }], ['escort', 'V 409', 90, -210, 1, { guard: 'Cap. Tarantini', off: [-30, -46], hp: 60 }]] } });

  /* ---- II ---- */
  add({ ch: 1, date: [1941, 3, 16], place: T('Sur de Islandia', 'South of Iceland'), name: T('La caída de los ases', 'Fall of the aces'),
    ctx: T('El convoy HX 112 lo protege el 5.º Grupo de Escolta del comandante Macintyre. Dentro de la formación acechan Kretschmer y Schepke, los dos comandantes más célebres de Alemania. A bordo del HMS Vanoc hay un aparato nuevo: un radar.',
      'Convoy HX 112 is guarded by Commander Macintyre\'s 5th Escort Group. Lurking among the columns are Kretschmer and Schepke, Germany\'s two most famous commanders. HMS Vanoc carries a new device: a radar.'),
    obj: T('Protege el convoy y caza a los ases. El RADAR ve de noche a los submarinos en superficie. El sonar ACTIVO llega lejos, pero los pone en guardia; en ESCUCHA oyes menos y los sorprendes.',
      'Protect the convoy and hunt the aces. RADAR sees surfaced U-boats at night. ACTIVE sonar reaches far but alerts them; PASSIVE hears less but lets you surprise them.'),
    out: T('El Vanoc detectó al U-100 con el radar a unos mil metros y lo embistió; Schepke murió. Media hora después, el Walker obligó a emerger al U-99 y Kretschmer cayó prisionero. El convoy perdió cinco o seis barcos, según la fuente.',
      'Vanoc picked up U-100 on radar at about a thousand meters and rammed her; Schepke was killed. Half an hour later Walker forced U-99 to the surface and Kretschmer was captured. The convoy lost five or six ships, depending on the source.'),
    fact: T('En diez días Alemania perdió a sus tres grandes ases: Günther Prien, del U-47, había desaparecido a principios de aquel mismo mes.', 'Within ten days Germany lost its three great aces: Günther Prien of U-47 had vanished earlier that same month.'),
    view: [60.8, -13, 9], wx: 'night', nw: [T('Destructores', 'Destroyers'), T('Radar embarcado', 'Shipborne radar')], goal: { t: 'subs', n: 4 }, cr: 260, inc: 1.4, def: 0, sites: [], unit: 'vw',
    sea: { T: 215, radar: true, hfdf: true, dcMul: .7, buy: ['esc', 'dd'], names: { esc: ['HMS Bluebell', 'HMS Hydrangea'], dd: ['HMS Volunteer', 'HMS Sardonyx', 'HMS Scimitar'] },
      conv: { path: [[170, 80], [790, -40]], ships: conv(9, ['Ferm', 'Beduin', 'Franche Comté', 'Venetia', 'J. B. White', 'Korshamn']) },
      own: [['dd', 'HMS Walker', 290, 50], ['dd', 'HMS Vanoc', 170, -40], ['esc', 'HMS Bluebell', 180, 200]],
      foes: [['uboat', 'U-110', 420, 260, 5], ['uboat', 'U-99', 480, -190, 24], ['uboat', 'U-37', 620, 220, 60], ['uboat', 'U-100', 300, -240, 85], ['uboat', 'U-74', 760, -230, 105]] } });

  add({ ch: 1, date: [1941, 5, 26], place: T('Oeste de Brest', 'West of Brest'), name: T('¡Hundid al Bismarck!', 'Sink the Bismarck!'),
    ctx: T('Dos días después de volar el HMS Hood, el Bismarck corre hacia Brest. Los acorazados británicos van por detrás y escasos de combustible. Solo los biplanos Swordfish del Ark Royal pueden frenarlo antes de que entre bajo el paraguas de la Luftwaffe.',
      'Two days after blowing up HMS Hood, the Bismarck runs for Brest. The British battleships trail behind, short of fuel. Only the Ark Royal\'s Swordfish biplanes can slow her before she reaches Luftwaffe cover.'),
    obj: T('Hunde al Bismarck antes de que escape por el este. Lanza los Swordfish (toca al Bismarck o arrastra sus fichas): cada torpedo puede frenarlo. Entonces ordena atacar a los acorazados.',
      'Sink the Bismarck before she escapes to the east. Launch the Swordfish (tap the Bismarck or drag their chips): each torpedo can slow her. Then order the battleships to attack.'),
    out: T('Al anochecer del 26 un torpedo trabó los timones del Bismarck. A la mañana siguiente, el King George V y el Rodney lo machacaron, y se hundió hacia las 10:40. De más de 2200 hombres se salvaron unos 115.',
      'At dusk on the 26th a torpedo jammed the Bismarck\'s rudders. Next morning King George V and Rodney pounded her, and she sank at about 10:40. Of more than 2,200 men, about 115 were saved.'),
    fact: T('Un primer ataque de los Swordfish se dirigió por error al crucero británico Sheffield. Los torpedos fallaron, y el fiasco reveló un defecto en sus espoletas que se corrigió para el segundo ataque.', 'A first Swordfish strike went by mistake for the British cruiser Sheffield. The torpedoes failed, and the fiasco revealed a fault in their detonators that was fixed for the second strike.'),
    view: [48.4, -15, 12], wx: 'storm', nw: [T('Acorazados', 'Battleships'), T('Torpederos Swordfish', 'Swordfish torpedo bombers')], goal: { t: 'sink', x: 'Bismarck' }, cr: 140, inc: 1, def: 0, fleet: { ah64: 6 }, sites: [], unit: 'swordfish',
    sea: { T: 215, radar: true, buy: [], conv: { path: [[560, 330], [800, 250]], ships: [['HMS Ark Royal', 'airbase', [0, 0]]] },
      own: [['bb', 'HMS King George V', 130, -330, { spdK: .5 }], ['bb', 'HMS Rodney', 90, -230, { spdK: .47 }], ['ca', 'HMS Dorsetshire', 200, 250, { spdK: .8 }], ['ca', 'HMS Sheffield', 420, 200, { spdK: .8 }]],
      foes: [['raider', 'Bismarck', 190, -120, 1, { hp: 1500, spd: 4.4, path: [[600, -20], [1010, 60]] }]] } });

  add({ ch: 1, date: [1941, 12, 19], place: T('Oeste de Portugal', 'West of Portugal'), name: T('El grupo de Walker', 'Walker\'s group'),
    ctx: T('El convoy HG 76 sube de Gibraltar vigilado por espías, submarinos y cuatrimotores Condor. Lo escolta el 36.º Grupo de Johnnie Walker, que por primera vez dispone de un portaaviones de escolta: el pequeño HMS Audacity.',
      'Convoy HG 76 heads north from Gibraltar, watched by spies, U-boats and four-engined Condors. It is escorted by Johnnie Walker\'s 36th Group, which for the first time has an escort carrier: the little HMS Audacity.'),
    obj: T('Combate en tres capas: cazas contra los Condor, escoltas contra los submarinos y ojo con el Audacity, su blanco favorito. Mantén a salvo al menos {n} mercantes.'.replace('{n}', '6'),
      'Fight in three layers: fighters against the Condors, escorts against the U-boats, and watch over Audacity, their favorite target. Bring at least 6 merchant ships through.'),
    out: T('Solo se perdieron dos de los 32 mercantes, además del Audacity y del destructor Stanley. A cambio fueron hundidos cuatro o cinco submarinos, según el recuento. Fue la primera gran derrota de una manada.',
      'Only two of the 32 merchant ships were lost, along with Audacity and the destroyer Stanley. In exchange four or five U-boats were sunk, depending on the count. It was the first major defeat of a wolf pack.'),
    fact: T('El Audacity era el mercante alemán Hannover, capturado en 1940. No tenía hangar: sus cazas dormían a la intemperie en la cubierta.', 'Audacity was the German merchant ship Hannover, captured in 1940. She had no hangar: her fighters slept in the open on deck.'),
    view: [44.5, -19, 11], wx: 'clear', nw: [T('Portaaviones de escolta y cazas Martlet', 'Escort carrier and Martlet fighters')], goal: { t: 'convoy', n: 6 }, cr: 300, inc: 1.8, def: 0, fleet: { f16: 4 }, sites: [['BORDEAUX', 44.83, -.7, true]], unit: 'audacity', w: { n: 5, pts: 7, mix: [.25, 0, .75, 0], ramp: [.6, 1.2], last: 165 },
    sea: { T: 220, radar: true, hfdf: true, dcMul: 1.05, buy: ['esc', 'dd'], names: { esc: ['HMS Samphire', 'HMS Rhododendron', 'HMS Marigold'], dd: ['HMS Exmoor', 'HMS Blankney'] },
      conv: { path: [[430, 270], [590, -270]], ships: conv(9, ['Ruckinge', 'Annavore']).concat([['HMS Audacity', 'airbase', [95, 20]]]) },
      own: [['esc', 'HMS Stork', 400, 150], ['dd', 'HMS Stanley', 540, 170], ['esc', 'HMS Deptford', 300, 260], ['esc', 'HMS Samphire', 420, 390]],
      foes: [['uboat', 'U-131', 640, 60, 8], ['uboat', 'U-434', 260, 60, 34], ['uboat', 'U-574', 720, -120, 70], ['uboat', 'U-751', 740, -20, 105], ['uboat', 'U-567', 330, -230, 125]] } });

  /* ---- III ---- */
  add({ ch: 2, date: [1942, 2, 23], place: T('Frente a Trondheim', 'Off Trondheim'), name: T('Emboscada en Noruega', 'Ambush off Norway'),
    ctx: T('El crucero pesado Prinz Eugen, compañero de fuga del Bismarck, navega con el Admiral Scheer y varios destructores hacia Trondheim, desde donde amenazarán a los convoyes árticos. El HMS Trident espera ante la costa.',
      'The heavy cruiser Prinz Eugen, the Bismarck\'s former companion, sails with the Admiral Scheer and several destroyers for Trondheim, from where they will threaten the Arctic convoys. HMS Trident waits off the coast.'),
    obj: T('Deja fuera de combate al Prinz Eugen (casco al 60 % o menos) antes de que alcance el fiordo. Sus destructores te oirán si corres: adelántate, detente y espera a tenerlo a tiro.',
      'Cripple the Prinz Eugen (hull at 60% or less) before she reaches the fjord. Her destroyers will hear you if you run: get ahead, stop and wait until she is in range.'),
    out: T('Un torpedo del Trident arrancó buena parte de la popa del Prinz Eugen, que llegó a Trondheim a duras penas y tardó meses en volver a navegar. El Trident escapó.',
      'A torpedo from Trident tore off much of the Prinz Eugen\'s stern. She barely reached Trondheim and took months to return to service. Trident escaped.'),
    fact: T('Meses antes, el Trident había llevado a bordo un reno vivo, regalo de los soviéticos. Pollyanna vivió semanas en el submarino y acabó en un zoo de Londres.', 'Months earlier Trident had carried a live reindeer, a gift from the Soviets. Pollyanna lived in the submarine for weeks and ended up in a London zoo.'),
    view: [63.7, 6.9, 6], wx: 'fog', goal: { t: 'cripple', x: 'Prinz Eugen' }, cr: 0, inc: 1, def: 0, sites: [], unit: 'eugen',
    sea: { T: 175, buy: [], own: [['sub', 'HMS Trident', 430, -290, { depth: 1 }]],
      foes: [['raider', 'Prinz Eugen', 90, 330, 1, { hp: 330, spd: 4.6, path: [[330, 110], [660, -70]] }], ['raider', 'Admiral Scheer', 40, 400, 1, { hp: 700, spd: 4.4, path: [[290, 150], [650, -60]] }], ['escort', 'Z 25', 130, 280, 1, { guard: 'Prinz Eugen', off: [48, -36] }], ['escort', 'Friedrich Ihn', 60, 290, 1, { guard: 'Prinz Eugen', off: [-30, -52] }]] } });

  add({ ch: 2, date: [1942, 9, 13], place: T('Mar de Barents', 'Barents Sea approaches'), name: T('El peine dorado', 'The Golden Comb'),
    ctx: T('Tras el desastre del PQ 17, el PQ 18 zarpa hacia Arcángel con la mayor escolta vista en el Ártico: el portaaviones Avenger, una pantalla de destructores y dos submarinos, el P614 y el P615. En Noruega aguardan los torpederos de la KG 26.',
      'After the PQ 17 disaster, PQ 18 sails for Archangel with the largest escort yet seen in the Arctic: the carrier Avenger, a destroyer screen and two submarines, P614 and P615. In Norway the torpedo bombers of KG 26 are waiting.'),
    obj: T('Aguanta los ataques en masa de torpederos y cierra el paso a los submarinos. Los destructores son tu mejor antiaérea: ponlos en el lado del ataque (sureste). Cuidado con el radar: ahora los submarinos lo detectan.',
      'Hold off the massed torpedo-bomber attacks and shut out the U-boats. Destroyers are your best AA: put them on the threatened side (south-east). Mind your radar: U-boats can now detect it.'),
    out: T('El 13 de septiembre, unos cuarenta torpederos en línea hundieron ocho barcos en minutos. El PQ 18 perdió 13 de unos 40 mercantes, pero la Luftwaffe perdió unos 40 aviones y no volvió a reunir una fuerza así en el Ártico. También cayeron tres submarinos.',
      'On 13 September some forty torpedo bombers in line abreast sank eight ships within minutes. PQ 18 lost 13 of about 40 merchant ships, but the Luftwaffe lost some 40 aircraft and never massed such a force in the Arctic again. Three U-boats were lost too.'),
    fact: T('Los pilotos alemanes llamaban «peine dorado» a su ataque: decenas de aviones en una sola línea que lanzaban todos los torpedos a la vez.', 'German pilots called their attack the "Golden Comb": dozens of aircraft in a single line, all dropping their torpedoes at once.'),
    view: [74.7, 14, 20], wx: 'clear', nw: [T('Submarinos en la escolta del convoy', 'Submarines in the convoy escort')], goal: { t: 'convoy', n: 6 }, cr: 420, inc: 2.6, def: 0, fleet: { f16: 4, ah64: 2 }, sites: [['BANAK', 70.07, 24.97, true], ['BARDUFOSS', 69.06, 18.54, true]], unit: 'he111', w: { n: 7, pts: 38, mix: [.3, .05, .65, 0], ramp: [.6, 1.3], last: 170 },
    sea: { T: 225, radar: true, hfdf: true, esm: true, dcMul: 1.1, buy: ['esc', 'dd'], names: { esc: ['HMS Bergamot', 'HMS Bluebell', 'HMS Bryony'], dd: ['HMS Onslow', 'HMS Impulsive', 'HMS Ashanti'] },
      conv: { path: [[170, 40], [830, 0]], ships: conv(9, ['Empire Stevenson', 'Wacosta', 'Oregonian', 'Mary Luckenbach', 'Stalingrad', 'Atheltemplar', 'John Penn', 'Macbeth', 'Afrikander']).concat([['HMS Avenger', 'airbase', [-105, 0]]]) },
      own: [['dd', 'HMS Malcolm', 290, 40], ['dd', 'HMS Faulknor', 230, 180], ['dd', 'HMS Onslow', 330, 130], ['esc', 'HMS Bergamot', 140, -120], ['sub', 'P614', 260, -110], ['sub', 'P615', 60, 130]],
      foes: [['uboat', 'U-88', 470, -190, 10], ['uboat', 'U-589', 580, 220, 50], ['uboat', 'U-408', 700, -170, 90], ['uboat', 'U-457', 480, 260, 125]] } });

  /* ---- IV ---- */
  add({ ch: 3, date: [1943, 5, 5], place: T('Sur de Groenlandia', 'South of Greenland'), name: T('Mayo negro', 'Black May'),
    ctx: T('Dispersado por los temporales, el convoy ONS 5 choca con más de cuarenta submarinos. El grupo B7 está mermado, y su jefe, Gretton, ha tenido que retirarse a repostar: manda ahora Sherwood, desde la fragata Tay. Entonces cae la niebla.',
      'Scattered by gales, convoy ONS 5 runs into more than forty U-boats. Group B7 is depleted and its leader, Gretton, has had to leave to refuel: Sherwood now commands from the frigate Tay. Then the fog comes down.'),
    obj: T('Hunde al menos 7 submarinos. En la niebla ellos están ciegos y tu radar no. Tus escoltas llevan ahora HEDGEHOG: ataca por la proa, a más distancia y sin perder el contacto.',
      'Sink at least 7 U-boats. In the fog they are blind and your radar is not. Your escorts now carry HEDGEHOG: it attacks ahead, from farther away and without losing contact.'),
    out: T('Se perdieron unos 13 mercantes, pero en la niebla las escoltas destruyeron seis o siete submarinos. En todo el mes Alemania perdió más de 40, y el 24 de mayo Dönitz ordenó retirarse del Atlántico Norte.',
      'About 13 merchant ships were lost, but in the fog the escorts destroyed six or seven U-boats. Over the month Germany lost more than 40, and on 24 May Dönitz ordered a withdrawal from the North Atlantic.'),
    fact: T('Muchas corbetas de la clase Flower llevaban nombres de flores: Sunflower, Snowflake, Loosestrife, Pink. Más de un submarino fue hundido por una flor.', 'Flower-class corvettes were named after flowers: Sunflower, Snowflake, Loosestrife, Pink. More than one U-boat was sunk by a flower.'),
    view: [54.9, -42.5, 9], wx: 'fog', nw: [T('Hedgehog (erizo)', 'Hedgehog')], goal: { t: 'subs', n: 7 }, cr: 320, inc: 2, def: 0, sites: [], unit: 'hedgehog',
    sea: { T: 225, radar: true, hfdf: true, hedgehog: true, dcMul: .55, buy: ['esc', 'dd'], names: { esc: ['HMS Sunflower', 'HMS Pink', 'HMS Pelican'], dd: ['HMS Oribi', 'HMS Offa'] },
      conv: { path: [[700, -240], [340, 240]], ships: conv(9, ['McKeesport', 'Lorient', 'Harbury', 'North Britain', 'Harperley', 'Bristol City', 'Wentworth', 'Dolius', 'Selvistan']) },
      own: [['esc', 'HMS Tay', 640, -120], ['dd', 'HMS Vidette', 540, -200], ['esc', 'HMS Snowflake', 800, -170], ['esc', 'HMS Loosestrife', 700, -360]],
      foes: [['uboat', 'U-630', 420, -170, 5], ['uboat', 'U-192', 780, -40, 22], ['uboat', 'U-638', 360, 20, 45], ['uboat', 'U-531', 680, 120, 70], ['uboat', 'U-125', 230, 110, 95], ['uboat', 'U-438', 560, 320, 110], ['uboat', 'U-264', 200, -60, 60], ['uboat', 'U-266', 820, 200, 85]] } });

  add({ ch: 3, date: [1943, 12, 26], place: T('Cabo Norte', 'North Cape'), name: T('El último crucero de batalla', 'The last battlecruiser'),
    ctx: T('Noche polar y temporal. El Scharnhorst ha salido a por el convoy JW 55B; tres cruceros lo han rechazado y vuelve a su fiordo sin saber que el almirante Fraser, con el Duke of York, le corta la retirada.',
      'Polar night and a gale. The Scharnhorst has sailed against convoy JW 55B; three cruisers have driven her off and she is heading back to her fjord, unaware that Admiral Fraser and Duke of York are cutting off her retreat.'),
    obj: T('Hunde al Scharnhorst antes de que alcance la costa. Es más rápido que tu acorazado: frénalo con los torpedos de los destructores y remátalo con el Duke of York.',
      'Sink the Scharnhorst before she reaches the coast. She is faster than your battleship: slow her with destroyer torpedoes and finish her with Duke of York.'),
    out: T('Un proyectil del Duke of York le quitó velocidad, y los destructores Savage, Saumarez, Scorpion y el noruego Stord la remataron con torpedos junto a los cruceros. Se hundió hacia las 19:45. De 1968 hombres sobrevivieron 36.',
      'A shell from Duke of York cost her speed, and the destroyers Savage, Saumarez, Scorpion and the Norwegian Stord, along with the cruisers, hit her with torpedoes. She sank at about 19:45. Of 1,968 men, 36 survived.'),
    fact: T('Uno de aquellos cruceros, el HMS Belfast, sigue a flote: es un museo en el Támesis, en el centro de Londres.', 'One of those cruisers, HMS Belfast, is still afloat: she is a museum on the Thames in central London.'),
    view: [72.4, 26, 16], wx: 'night', goal: { t: 'sink', x: 'Scharnhorst' }, cr: 0, inc: 1, def: 0, sites: [], unit: 'belfast',
    sea: { T: 210, radar: true, buy: [], own: [['bb', 'HMS Duke of York', 70, -60, { spdK: .72 }], ['ca', 'HMS Jamaica', 60, 0, { spdK: .8 }], ['dd', 'HMS Savage', 120, -40], ['dd', 'HMS Saumarez', 130, -10], ['dd', 'HMS Scorpion', 125, 20], ['dd', 'HNoMS Stord', 110, 50], ['ca', 'HMS Belfast', 890, -270, { spdK: .75 }], ['ca', 'HMS Norfolk', 930, -220, { spdK: .75 }], ['ca', 'HMS Sheffield', 940, -310, { spdK: .7 }]],
      foes: [['raider', 'Scharnhorst', 700, -170, 1, { hp: 2100, spd: 8, path: [[600, 90], [330, 190], [250, 235]] }]] } });

  add({ ch: 3, date: [1945, 2, 9], place: T('Isla de Fedje', 'Fedje Island'), name: T('Duelo bajo el agua', 'Duel beneath the sea'),
    ctx: T('El U-864 zarpó hacia Japón con piezas de reactores y 65 toneladas de mercurio. Una avería ruidosa lo obliga a volver a Bergen, sumergido y en zigzag. El HMS Venturer, avisado por los descifradores, escucha.',
      'U-864 sailed for Japan with jet engine parts and 65 tonnes of mercury. A noisy engine forces her back to Bergen, submerged and zigzagging. HMS Venturer, alerted by the codebreakers, is listening.'),
    obj: T('Hunde al U-864 sin salir a la superficie. Oyes sus hélices, pero no lo ves: estudia su zigzag, detente cerca de su ruta y dispara. No tienes escoltas ni segunda oportunidad.',
      'Sink U-864 without surfacing. You hear her propellers but cannot see her: study her zigzag, stop near her track and fire. You have no escorts and no second chance.'),
    out: T('El teniente Launders calculó a mano el rumbo y la profundidad del U-864 y lanzó cuatro torpedos escalonados. El alemán esquivó tres y se cruzó con el cuarto. Murieron sus 73 ocupantes. Es el único hundimiento conocido entre dos submarinos sumergidos.',
      'Lieutenant Launders worked out U-864\'s course and depth by hand and fired four staggered torpedoes. The German dodged three and steered into the fourth. All 73 aboard died. It is the only known sinking of one submerged submarine by another.'),
    fact: T('El pecio sigue a unos 150 metros de profundidad frente a Fedje con su mercurio dentro, y Noruega lleva años estudiando cómo hacerlo seguro.', 'The wreck still lies some 150 meters down off Fedje with its mercury inside, and Norway has spent years studying how to make it safe.'),
    view: [60.75, 4.1, 3], wx: 'clear', goal: { t: 'sink', x: 'U-864' }, cr: 0, inc: 1, def: 0, sites: [], unit: 'vclass',
    sea: { T: 185, buy: [], own: [['sub', 'HMS Venturer', 300, 60, { depth: 1 }]],
      foes: [['uboat', 'U-864', 420, -420, 1, { ai: 'dived', depth: 1, torp: 0, hp: 60, path: [[350, -280], [470, -140], [380, 0], [500, 140], [420, 270], [520, 400]] }], ['escort', 'V 5302', 560, 420, 95, { path: [[430, 120], [520, 420]] }]] } });

  /* ---- mensajes de radio [segundo, texto] que se suman a los de cada misión ---- */
  const radio = (n, ...L) => { const m = M[n - 1]; m.notes = (m.notes || []).concat(L).sort((a, b) => a[0] - b[0]); };
  radio(2, [60, T('Los mercantes sueltan botes de humo y se alejan del Scheer. Cada minuto cuenta: anochece.', 'The merchant ships are dropping smoke floats and turning away from the Scheer. Every minute counts: night is falling.')]);
  radio(3, [45, T('Es la primera patrulla de guerra del Thunderbolt desde que lo reflotaron.', 'This is Thunderbolt\'s first war patrol since she was raised from the seabed.')]);
  radio(4, [12, T('El petrolero Erodona fue torpedeado anoche. Nos siguen, y vendrán más.', 'The tanker Erodona was torpedoed last night. We are being shadowed, and more will come.')],
    [70, T('Vanoc: su nuevo radar ve en la oscuridad lo que los serviolas no ven.', 'Vanoc: her new radar sees in the dark what the lookouts cannot.')]);
  radio(5, [8, T('Un hidroavión Catalina encontró al Bismarck esta mañana, tras más de un día perdido.', 'A Catalina flying boat found the Bismarck this morning, after she had been lost for more than a day.')],
    [40, T('Los acorazados andan escasos de combustible. Si nadie frena al Bismarck, tendrán que dar la vuelta.', 'The battleships are short of fuel. If nobody slows the Bismarck, they will have to turn back.')]);
  radio(6, [12, T('Condor en el horizonte: transmite nuestra posición a los submarinos.', 'Condor on the horizon: it is radioing our position to the U-boats.')],
    [100, T('Orden de Walker, «Buttercup»: si torpedean un barco, bengalas y cargas de profundidad a su alrededor.', 'Walker\'s order "Buttercup": if a ship is torpedoed, star shell and depth charges all around her.')]);
  radio(7, [8, T('El Prinz Eugen y el Scheer hicieron escala cerca de Bergen y siguen hacia el norte.', 'The Prinz Eugen and the Scheer stopped near Bergen and are heading on north.')],
    [35, T('Los aviones no han logrado detenerlos. Quedan los submarinos apostados ante la costa.', 'Aircraft have failed to stop them. That leaves the submarines posted off the coast.')]);
  radio(8, [6, T('Aviones de reconocimiento dan vueltas al convoy, justo fuera de alcance.', 'Reconnaissance aircraft are circling the convoy, just out of range.')],
    [60, T('Avenger: no gastéis los cazas en los merodeadores; guardadlos para el gran ataque.', 'Avenger: do not waste the fighters on the shadowers; keep them for the big attack.')]);
  radio(9, [8, T('El Almirantazgo avisa: una manada numerosa se despliega ante el convoy. Su nombre en clave es Fink.', 'Admiralty warning: a large pack is deploying across the convoy\'s path. Its code name is Fink.')],
    [90, T('La niebla se cierra. Los submarinos nos pierden de vista; el radar no los pierde a ellos.', 'The fog is closing in. The U-boats have lost sight of us; our radar has not lost them.')]);
  radio(10, [6, T('Belfast mantiene el contacto por radar y guía al Duke of York hacia el enemigo.', 'Belfast is holding radar contact and guiding Duke of York toward the enemy.')],
    [35, T('Bengalas sobre el Scharnhorst: tiene los cañones en crujía. ¡Lo hemos sorprendido!', 'Star shell over the Scharnhorst: her guns are trained fore and aft. We have surprised her!')]);
  radio(11, [6, T('Hidrófonos: un ruido extraño, como un motor diésel, donde no se ve ningún barco.', 'Hydrophones: a strange noise, like a diesel engine, where no ship can be seen.')],
    [40, T('Un mástil asoma un instante sobre el agua. Es un submarino, y navega en zigzag.', 'A mast shows above the water for a moment. It is a submarine, and it is zigzagging.')]);

  /* ---- fotos de época de los briefings: hist/img/atlantic_mNN.jpg; licencia y ficha de origen en hist/img/SOURCES.md. Sin foto verificada, la misión no muestra ninguna. ---- */
  const photo = (n, c, cr) => { M[n - 1].photo = { c, cr }; };
  photo(1, T('La corbeta HMS Bluebell, escolta del SC 7, en el río Tyne en junio de 1942. Tras la batalla llegó al Clyde abarrotada de náufragos.', 'The corvette HMS Bluebell, one of SC 7\'s escorts, on the River Tyne in June 1942. After the battle she reached the Clyde crammed with survivors.'), 'Royal Navy · Imperial War Museums FL 2384');
  photo(4, T('El destructor HMS Walker, buque del comandante Macintyre, con un convoy al fondo. Foto tomada durante la guerra.', 'The destroyer HMS Walker, Commander Macintyre\'s ship, with a convoy in the background. Wartime photograph.'), 'Lt H. W. Tomlin, Royal Navy · Imperial War Museums A 4593');
  photo(5, T('Un Swordfish regresa al HMS Ark Royal a ras del agua tras lanzar su torpedo contra el Bismarck, mayo de 1941.', 'A Swordfish returns to HMS Ark Royal low over the water after its torpedo attack on the Bismarck, May 1941.'), 'Lt S. J. Beadell, Royal Navy · Imperial War Museums A 4100');
  photo(6, T('Johnnie Walker, jefe de la escolta del HG 76, en el puente de su buque posterior, el HMS Starling.', 'Johnnie Walker, who led HG 76\'s escort, on the bridge of his later ship, HMS Starling.'), 'Lt C. H. Parnall, Royal Navy · Imperial War Museums A 21313');
  photo(7, T('Reconocimiento de la RAF, hacia marzo de 1942: el Admiral Scheer, en primer término, y el Prinz Eugen, en medio del fiordo, en reparación tras perder unos 9 metros de popa por el torpedo del Trident.', 'RAF reconnaissance, about March 1942: the Admiral Scheer, nearest the camera, and the Prinz Eugen, in the middle of the fjord, under repair with some 9 meters of her stern cut away after Trident\'s torpedo.'), 'RAF, No. 1 PRU · Imperial War Museums C 5627');
  photo(8, T('El Mary Luckenbach, cargado de munición, estalla durante el ataque al PQ 18, visto desde la cubierta del HMS Avenger. No hubo supervivientes a bordo.', 'The Mary Luckenbach, loaded with ammunition, explodes during the attack on PQ 18, seen from the deck of HMS Avenger. No one aboard survived.'), 'S. W. Roskill, British Newsreel Pictures · Imperial War Museums A 12017');
  photo(10, T('Artilleros del HMS Duke of York bajo sus cañones de 356 mm en Scapa Flow, días después de hundir al Scharnhorst.', 'Gun crews of HMS Duke of York beneath her 14-inch guns at Scapa Flow, days after sinking the Scharnhorst.'), 'F. A. Davies, Royal Navy · Imperial War Museums A 21168');

  /* ---- escena de la lección naval (TUTORIAL_STEPS.naval en game.js); los blancos T-1 y T-2 los crea cada paso ---- */
  K.training = { n: 0, name: T('Adiestramiento naval', 'Naval training'), view: [51.5, -28, 9], wx: 'clear', cr: 0, inc: 0, def: 0, sites: [],
    sea: { T: 1200, buy: [], conv: { path: [[215, -70], [320, -70]], ships: conv(4, []) }, own: [['esc', 'HMS Bluebell', 330, -130], ['sub', 'HMS Trident', 690, -90]], foes: [] } };

  /* ---- archivo ---- */
  const u = (k, name, sp, es, en) => { K.units[k] = { name: T(name, name), sp, d: T(es, en) }; };
  u('flower', 'Flower-class corvette', '16 kn · 1 × 102 mm · ~40–70 DC', 'Diseñada a partir de un ballenero para construirse deprisa en astilleros civiles. Se balanceaba «sobre hierba mojada», decían sus tripulantes, pero sostuvo los convoyes en los peores años.', 'Designed from a whaler so civilian yards could build it quickly. Crews said it would "roll on wet grass", but it kept the convoys going through the worst years.');
  u('scheer', 'Admiral Scheer', '28 kn · 6 × 280 mm', 'Uno de los tres «acorazados de bolsillo» alemanes: más armado que cualquier crucero y más rápido que casi todos los acorazados. En el crucero de 1940-41 hundió 16 mercantes y el Jervis Bay.', 'One of three German "pocket battleships": better armed than any cruiser and faster than almost every battleship. On her 1940–41 cruise she sank 16 merchant ships and the Jervis Bay.');
  u('tclass', 'T-class submarine', '15 kn / 9 kn · 10 × 533 mm', 'Submarino oceánico británico con una enorme salva de proa. Emergido corría con diésel; sumergido dependía de baterías que debía recargar en superficie.', 'British ocean-going submarine with a huge bow salvo. Surfaced it ran on diesels; submerged it relied on batteries that had to be recharged on the surface.');
  u('vw', 'V & W-class destroyer', '34 kn · ASDIC · Type 286', 'Destructores de la Primera Guerra Mundial, veteranos cuando estalló la Segunda. Viejos, húmedos e incómodos, fueron la columna vertebral de los primeros grupos de escolta.', 'First World War destroyers, already veterans when the Second began. Old, wet and uncomfortable, they were the backbone of the first escort groups.');
  u('swordfish', 'Fairey Swordfish', '220 km/h · 1 × 730 kg', 'Biplano de tela apodado «Stringbag». Parecía un fósil en 1939, pero despegaba con cualquier mar y dejó sin timón al Bismarck.', 'Fabric biplane nicknamed the "Stringbag". It looked like a fossil in 1939, but it could take off in any sea and it crippled the Bismarck\'s steering.');
  u('audacity', 'HMS Audacity', '15 kn · 6–8 Martlet', 'Primer portaaviones de escolta británico. Sirvió apenas tres meses, los suficientes para demostrar que un convoy con cazas propios podía ahuyentar a los Condor.', 'The first British escort carrier. She served barely three months, long enough to prove that a convoy with its own fighters could drive off the Condors.');
  u('eugen', 'Prinz Eugen', '32 kn · 8 × 203 mm', 'Crucero pesado que sobrevivió a la guerra. Entregado a EE. UU., acabó como blanco en las pruebas nucleares de Bikini en 1946; su casco volcado aún asoma en el atolón de Kwajalein.', 'Heavy cruiser that survived the war. Handed to the US, she ended up a target in the 1946 Bikini nuclear tests; her capsized hull still shows at Kwajalein Atoll.');
  u('he111', 'Heinkel He 111 H-6', '435 km/h · 2 × LT F5b', 'Bombardero medio convertido en torpedero por la KG 26. Atacaba en masa y a ras de agua contra los convoyes del Ártico.', 'Medium bomber turned torpedo aircraft by KG 26. It attacked the Arctic convoys in mass formations just above the water.');
  u('hedgehog', 'Hedgehog', '24 × 178 mm · ~230 m', 'Mortero que lanzaba 24 proyectiles por delante de la proa. Solo estallaban al tocar algo, así que un fallo no cegaba el ASDIC, y acertaba mucho más que las cargas de profundidad.', 'Mortar that threw 24 projectiles ahead of the ship. They exploded only on contact, so a miss did not blind the ASDIC, and it scored far more often than depth charges.');
  u('belfast', 'HMS Belfast', '32 kn · 12 × 152 mm', 'Crucero ligero que localizó al Scharnhorst con su radar y no lo soltó. Después disparó en Normandía y en Corea.', 'Light cruiser that found the Scharnhorst on radar and never let go. She later fired at Normandy and in Korea.');
  u('vclass', 'V-class submarine', '11 kn / 10 kn · 4 × 533 mm', 'Pequeño, sencillo y muy maniobrable. Con solo cuatro tubos, Launders tuvo que apostarlo todo a una salva.', 'Small, simple and very agile. With only four tubes, Launders had to stake everything on one salvo.');
  K.gloss = [
    [T('ASDIC / sonar', 'ASDIC / sonar'), T('Emite un pulso y escucha el eco: da distancia y demora de un submarino sumergido, pero el submarino también lo oye.', 'Sends a pulse and listens for the echo: it gives range and bearing to a submerged boat, but the boat hears it too.')],
    [T('Escucha pasiva', 'Passive listening'), T('Hidrófonos que captan ruido de hélices sin delatarse.', 'Hydrophones that pick up propeller noise without giving you away.')],
    [T('HF/DF («Huff-Duff»)', 'HF/DF ("Huff-Duff")'), T('Radiogoniometría: sitúa un submarino por la dirección de sus transmisiones.', 'Radio direction finding: it locates a U-boat from the bearing of its transmissions.')],
    [T('Manada de lobos', 'Wolf pack'), T('Grupo de submarinos dirigido por radio para atacar juntos un convoy.', 'Group of U-boats directed by radio to attack a convoy together.')],
    [T('Carga de profundidad', 'Depth charge'), T('Explosivo que estalla a una profundidad fijada. Su explosión deja sordo al ASDIC durante un rato.', 'Explosive set to go off at a chosen depth. The blast deafens the ASDIC for a while.')],
    [T('Metox', 'Metox'), T('Receptor alemán que avisaba de los radares aliados de onda métrica; no detectaba los centimétricos.', 'German receiver that warned of Allied metric-wave radar; it could not detect centimetric sets.')]
  ];
})();
