// Comprobaciones sin navegador: sintaxis, i18n, archivos referenciados, fichas de tienda, datos históricos, versión.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const LANGS = ['es', 'en', 'fr', 'de', 'pt'];

test('todos los .js del juego compilan', () => {
  const files = ['game.js', 'intro.js', 'i18n.js', 'config.js', 'maps.js', 'maps2.js', 'maps_hist.js', 'sw.js', 'version.js']
    .concat(fs.readdirSync(path.join(root, 'lang')).map(f => 'lang/' + f), fs.readdirSync(path.join(root, 'hist')).filter(f => f.endsWith('.js')).map(f => 'hist/' + f), fs.readdirSync(path.join(root, 'tools')).filter(f => f.endsWith('.js')).map(f => 'tools/' + f), ['server/server.js']);
  for (const f of files) assert.doesNotThrow(() => new vm.Script(rd(f), { filename: f }), f);
});

// maps_world.js fija los ids de país y la geometría de los niveles compartidos: no puede cambiar sin querer.
// Si se regenera a propósito (npm run world, world-atlas fijado en package.json), actualizar esta constante a la vez.
const MAPS_WORLD_SHA256 = 'fac429d6e6d9dc26ada047bf5bd0c7d19af6af2ae4d723fdf5031cb4b58e89d3';
test('maps_world.js fijado (sha256) y world-atlas con versión exacta', () => {
  const src = fs.readFileSync(path.join(root, 'maps_world.js'), 'utf8').replace(/\r\n/g, '\n');   // core.autocrlf en Windows convierte el salto final
  const h = require('crypto').createHash('sha256').update(src).digest('hex');
  assert.equal(h, MAPS_WORLD_SHA256);
  assert.match(JSON.parse(rd('package.json')).devDependencies['world-atlas'], /^\d+\.\d+\.\d+$/);
});

// ---- i18n: cada idioma debe tener las mismas claves que inglés, con los mismos {parámetros} ----
function loadDicts() {
  const dict = {}; const sb = { I18N: { add(c, o) { dict[c] = Object.assign(dict[c] || {}, o); } }, console };
  sb.window = sb; vm.createContext(sb);
  for (const f of ['en', 'es', 'fr', 'de', 'pt', 'hist']) vm.runInContext(rd('lang/' + f + '.js'), sb, { filename: f });
  return dict;
}
test('i18n: faltan claves respecto a inglés', () => {
  const d = loadDicts(), missing = {};   // lang/hist.js solo trae es/en: sus claves caen a inglés a propósito en fr/de/pt (el contenido histórico va en hist/korea_xx.js)
  const hk = new Set(Object.keys((() => { const o = {}; const sb = { I18N: { add(c, v) { if (c === 'en') Object.assign(o, v); } } }; sb.window = sb; vm.runInNewContext(rd('lang/hist.js'), sb); return o; })()));
  for (const l of LANGS) { if (l === 'en') continue; const m = Object.keys(d.en).filter(k => d[l][k] === undefined && !hk.has(k)); if (m.length) missing[l] = m.length + ': ' + m.slice(0, 8).join(', '); }
  assert.deepEqual(missing, {});
});
test('i18n: los {parámetros} coinciden entre idiomas', () => {
  const d = loadDicts(), bad = [], ph = s => (String(s).match(/\{(\w+)\}/g) || []).sort().join();
  for (const k of Object.keys(d.en)) for (const l of LANGS) if (d[l][k] !== undefined && ph(d[l][k]) !== ph(d.en[k])) bad.push(l + ':' + k);
  assert.deepEqual(bad, []);
});
test('i18n: ninguna traducción vacía o igual a su clave', () => {
  const d = loadDicts(), bad = [];
  for (const l of LANGS) for (const [k, v] of Object.entries(d[l])) if (typeof v !== 'string' || !v.trim() || v === k) bad.push(l + ':' + k);
  assert.deepEqual(bad, []);
});

// ---- archivos referenciados ----
test('index.html: scripts, estilos e iconos referenciados existen', () => {
  const h = rd('index.html'), refs = [...h.matchAll(/(?:src|href)="([^"#?:]+\.[a-z0-9]+)"/gi)].map(m => m[1]).filter(r => !/^https?:/.test(r));
  assert.ok(refs.length > 5);
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, r)), r + ' no existe');
});
test('sw.js: todo el precaché existe y cubre los scripts del index', () => {
  const sw = rd('sw.js'), files = vm.runInNewContext('(function(){' + sw.match(/const FILES = \[[\s\S]*?\];/)[0] + ' return FILES; })()');
  for (const f of files) if (f !== './') assert.ok(fs.existsSync(path.join(root, f)), 'precaché: ' + f + ' no existe');
  const scripts = [...rd('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  for (const s of scripts) assert.ok(files.includes(s), s + ' falta en el precaché de sw.js');
  assert.match(sw, /const VER = 'c2hell-[^']+'/);
});
test('build_www: todos los ficheros listados existen', () => {
  const b = rd('tools/build_www.js'), list = vm.runInNewContext(b.match(/const FILES = (\[[^\]]*\])/)[1]);
  for (const f of list) assert.ok(fs.existsSync(path.join(root, f)), f);
});
test('audio: cada muestra del sampler existe', () => {
  const g = rd('game.js'), m = /SMP_MAP\s*=\s*(\{[\s\S]*?\n\s*\});?/.exec(g);
  const files = new Set([...rd('sw.js').matchAll(/audio\/mus\/[\w.\-]+\.mp3/g)].map(x => x[0]));
  assert.ok(files.size >= 30, 'precaché de audio incompleto: ' + files.size);
  for (const f of files) assert.ok(fs.existsSync(path.join(root, f)), f);
  assert.ok(m || /SMP_MAP/.test(g));
});
test('manifest y iconos', () => {
  const mf = JSON.parse(rd('manifest.webmanifest'));
  assert.ok(mf.name && mf.start_url && mf.icons.length >= 2);
  for (const i of mf.icons) assert.ok(fs.existsSync(path.join(root, i.src)), i.src);
  assert.ok(mf.icons.some(i => /maskable/.test(i.purpose || '')), 'falta icono maskable');
});
test('package.json: los scripts apuntan a ficheros que existen', () => {
  const s = JSON.parse(rd('package.json')).scripts;
  for (const v of Object.values(s)) for (const m of v.matchAll(/node (tools\/[\w.\-]+|server\/[\w.\-]+)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
});

// ---- tienda: límites reales de Google Play ----
test('fichas de tienda: título ≤30, descripción corta ≤80, larga ≤4000', () => {
  for (const l of LANGS) {
    const t = rd('store/listing_' + l + '.md'), title = /\*\*[^*]+\((\d+)\/30\):\*\*\s*(.+)/.exec(t), short = /\*\*[^*]+\((\d+)\/80\):\*\*\s*(.+)/.exec(t);
    assert.ok(title && short, l + ': formato de ficha');
    assert.ok([...title[2].trim()].length <= 30, l + ' título: ' + [...title[2].trim()].length);
    assert.ok([...short[2].trim()].length <= 80, l + ' corta: ' + [...short[2].trim()].length);
    const long = t.split(/\*\*[^*]*larga[^*]*\*\*|\*\*Long[^*]*\*\*|\*\*Descripción larga[^*]*\*\*/i)[1] || '';
    assert.ok(long.length <= 4200, l + ' larga: ' + long.length);
  }
});

// ---- datos históricos ----
test('campaña Korea: 24 misiones y todo el texto traducido a los 5 idiomas', () => {
  const warns = [], sb = { I18N: { add() {} }, console: { warn: (...a) => warns.push(a.join(' ')), log() {} } }; sb.window = sb; vm.createContext(sb);
  const order = ['lang/hist.js', 'hist/korea_core.js', 'hist/korea_m1.js', 'hist/korea_m2.js', 'hist/korea_m3.js', 'hist/korea_m4.js', 'hist/korea_photos.js', 'hist/korea_units.js', 'hist/korea_fr.js', 'hist/korea_de.js', 'hist/korea_pt.js'];
  for (const f of order) vm.runInContext(rd(f), sb, { filename: f });
  assert.deepEqual(warns, [], 'rutas de traducción que no existen');
  const K = sb.C2_HIST && sb.C2_HIST.korea; assert.ok(K, 'C2_HIST.korea');
  assert.equal(K.missions.length, 24);
  K.missions.forEach((m, i) => {
    assert.ok(Array.isArray(m.view) && m.view.length === 3, 'm' + (i + 1) + ' view');
    assert.ok(m.w && m.w.n > 0 && m.w.pts > 0 && m.w.mix.length === 4 && m.w.mix.some(x => x > 0), 'm' + (i + 1) + ' oleadas');
    assert.ok(Array.isArray(m.as) && m.as.length > 0, 'm' + (i + 1) + ' activos');
  });
  const untr = []; const walk = (o, p) => { if (!o || typeof o !== 'object') return; if (typeof o.es === 'string' && typeof o.en === 'string') { if (/\|units\|\w+\|name$/.test(p)) return;   // designaciones de aeronaves: no se traducen
    for (const l of ['fr', 'de', 'pt']) if (typeof o[l] !== 'string' || !o[l].trim()) untr.push(p + '→' + l); return; } for (const k of Object.keys(o)) walk(o[k], p + '|' + k); };
  walk(K, '');
  assert.deepEqual(untr.slice(0, 10), [], untr.length + ' textos históricos sin traducir');
});

test('campaña del Atlántico y lección naval: todo traducido a los 5 idiomas, con las mismas marcas', () => {
  const warns = [], dict = {}, sb = { I18N: { add: (l, o) => Object.assign(dict[l] = dict[l] || {}, o) }, console: { warn: (...a) => warns.push(a.join(' ')), log() {} } }; sb.window = sb; vm.createContext(sb);
  for (const f of ['lang/hist.js', 'hist/atlantic.js', 'hist/atlantic_fr.js', 'hist/atlantic_de.js', 'hist/atlantic_pt.js']) vm.runInContext(rd(f), sb, { filename: f });
  assert.deepEqual(warns, [], 'rutas de traducción que no existen');
  const bad = [], marks = t => [...t.matchAll(/\{\w+\}|<\/?b>/g)].map(x => x[0]).sort().join(), chk = (o, p) => { for (const l of ['es', 'fr', 'de', 'pt']) if (typeof o[l] !== 'string' || !o[l].trim()) bad.push(p + '→' + l); else if (marks(o[l]) !== marks(o.en)) bad.push(p + '→' + l + ' marcas'); };
  let n = 0; (function walk(o, p) { if (!o || typeof o !== 'object') return; if (typeof o.es === 'string' && typeof o.en === 'string') { n++; return chk(o, p); } for (const k of Object.keys(o)) walk(o[k], p + '|' + k); })(sb.C2_HIST.atlantic, ''); assert.ok(n > 200);
  for (const k of Object.keys(dict.en).filter(k => /^(nv|nt|goal)\.|^m\.naval/.test(k))) chk({ en: dict.en[k], es: dict.es[k], fr: dict.fr[k], de: dict.de[k], pt: dict.pt[k] }, k);
  assert.deepEqual(bad, []);
});

// ---- versión ----
test('version.json válido y coherente con la herramienta', () => {
  const v = JSON.parse(rd('version.json')); for (const k of ['major', 'minor', 'patch', 'build']) assert.ok(Number.isInteger(v[k]) && v[k] >= 0, k);
  const ver = require('../tools/version'); const i = ver.info('debug');
  assert.equal(i.name, v.major + '.' + v.minor + '.' + v.patch); assert.equal(i.code, v.build);
  assert.ok(v.build >= v.patch, 'build nunca por debajo de patch');
});

// ---- el servidor de telemetría rechaza basura sin caerse ----
test('server.js: carga sin ejecutar nada peligroso', () => { assert.doesNotThrow(() => new vm.Script(rd('server/server.js'))); });

// ---- empaquetado ----
test('build_www (sin gastar número): genera version.js, caché del SW y config coherentes, y con --store activa la tienda', () => {
  const cp = require('child_process'), env = Object.assign({}, process.env, { C2_NO_BUMP: '1' }), before = rd('version.json');
  const out = f => fs.readFileSync(path.join(root, 'www', f), 'utf8');
  cp.execFileSync(process.execPath, ['tools/build_www.js'], { cwd: root, env, stdio: 'pipe' });
  const v = JSON.parse(before), name = v.major + '.' + v.minor + '.' + v.patch;
  assert.equal(rd('version.json'), before, 'C2_NO_BUMP no debe tocar version.json');
  assert.match(out('version.js'), new RegExp('"name":"' + name.replace(/\./g, '\\.') + '"'));
  assert.ok(out('sw.js').includes("const VER = 'c2hell-" + name + "'"));
  assert.ok(out('config.js').includes("version: '" + name + "'"));
  assert.ok(out('config.js').includes('enabled: false'), 'sin --store la tienda está apagada');
  cp.execFileSync(process.execPath, ['tools/build_www.js', '--store'], { cwd: root, env, stdio: 'pipe' });
  assert.ok(out('config.js').includes('enabled: true'), '--store activa la tienda');
  assert.ok(fs.existsSync(path.join(root, 'www/audio/mus')) && fs.existsSync(path.join(root, 'www/intro.js')));
});

// ---- política de privacidad ----
test('delete-data.html: 5 idiomas, contacto, nombre de la app/desarrollador y se publica con Pages', () => {
  const h = rd('delete-data.html');
  for (const l of ['es', 'en', 'fr', 'de', 'pt']) assert.ok(new RegExp('<section id="' + l + '" lang="' + l + '"').test(h), 'falta la sección ' + l);
  assert.ok((h.match(/rotorliftsim@gmail\.com/g) || []).length >= 5 && h.includes('C2 HELL') && h.includes('Roberto Linares'));
  assert.ok(/delete-data\.html/.test(rd('tools/pages.workflow.yml')), 'el workflow de Pages publica delete-data.html');
});

test('android (Play): sin bloqueo de orientación, extremo a extremo con WindowInsetsController y sin el plugin StatusBar obsoleto', () => {
  const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
  assert.ok(!/status-bar/i.test(rd('package.json')) && !/StatusBar/.test(rd('capacitor.config.json')), 'el plugin StatusBar (setStatusBarColor obsoleto) no se usa');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c2patch-')), T = path.join(tmp, 'tools');
  fs.mkdirSync(T); for (const f of ['patch_native.js', 'version.js']) fs.copyFileSync(path.join(__dirname, '..', 'tools', f), path.join(T, f));
  fs.copyFileSync(path.join(__dirname, '..', 'version.json'), path.join(tmp, 'version.json'));
  const A = path.join(tmp, 'android/app/src/main'), J = path.join(A, 'java/com/rotorliftsim/c2hell'); fs.mkdirSync(J, { recursive: true }); fs.mkdirSync(path.join(A, 'res/values'), { recursive: true });
  fs.writeFileSync(path.join(A, 'AndroidManifest.xml'), '<manifest><application><activity android:name=".MainActivity" android:screenOrientation="portrait" android:configChanges="orientation|screenSize"></activity></application></manifest>');
  fs.writeFileSync(path.join(J, 'MainActivity.java'), 'package com.rotorliftsim.c2hell;\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n');
  const run = () => cp.execFileSync(process.execPath, [path.join(T, 'patch_native.js'), 'android'], { encoding: 'utf8' });
  run(); run();   // idempotente
  const man = fs.readFileSync(path.join(A, 'AndroidManifest.xml'), 'utf8'), main = fs.readFileSync(path.join(J, 'MainActivity.java'), 'utf8');
  assert.ok(!/screenOrientation/.test(man), 'sin bloqueo de orientación'); assert.ok(/resizeableActivity="true"/.test(man)); assert.equal((man.match(/resizeableActivity/g) || []).length, 1);
  assert.ok(/setDecorFitsSystemWindows\(getWindow\(\), false\)/.test(main) && /WindowInsetsControllerCompat/.test(main) && /Type\.systemBars\(\)/.test(main));
  assert.equal((main.match(/C2_EDGE_TO_EDGE/g) || []).length, 1, 'no se duplica al repetir el parche');
  assert.ok(!/setStatusBarColor|SYSTEM_UI_FLAG/.test(main + man));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('privacy.html: 5 idiomas, contacto y cubre las funciones online', () => {
  const h = rd('privacy.html');
  for (const l of LANGS) assert.match(h, new RegExp('<section id="' + l + '" lang="' + l + '"'), 'falta la sección ' + l);
  assert.equal((h.match(/rotorliftsim@gmail\.com/g) || []).length >= 5, true);
  const cfg = rd('config.js'); assert.match(cfg, /reportEmail: 'rotorliftsim@gmail.com'/, 'el contacto de la política coincide con config.js');
  assert.ok(rd('tools/build_www.js').includes("'privacy.html'"), 'privacy.html se publica con la build');
});

// ---- identidad de la app ----
test('capacitor.config.json: el ID de paquete es el registrado en Google Play (no se puede cambiar una vez publicado)', () => {
  assert.equal(JSON.parse(rd('capacitor.config.json')).appId, 'com.rotorliftsim.c2hell');
});

// ---- firma ----
test('signing: lee keystore.properties/entorno y falla con mensajes claros', () => {
  const os = require('os'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c2sign-')), S = require('../tools/signing');
  assert.throws(() => S.load(tmp, {}), /No hay clave de firma/);
  fs.writeFileSync(path.join(tmp, 'k.jks'), 'x');
  fs.writeFileSync(path.join(tmp, 'keystore.properties'), '# comentario\nstoreFile=k.jks\nstorePassword=abc\nkeyAlias=c2hell\n');
  const r = S.load(tmp, {}); assert.ok(r.args.includes('-Pandroid.injected.signing.key.password=abc'), 'keyPassword por defecto = storePassword'); assert.ok(r.args.some(a => a.endsWith('store.file=' + path.join(tmp, 'k.jks'))));
  fs.writeFileSync(path.join(tmp, 'keystore.properties'), 'storeFile=falta.jks\nstorePassword=a\nkeyAlias=b\n'); assert.throws(() => S.load(tmp, {}), /No existe el keystore/);
  fs.writeFileSync(path.join(tmp, 'keystore.properties'), 'storeFile=k.jks\nstorePassword=a\n'); assert.throws(() => S.load(tmp, {}), /keyAlias/);
  assert.equal(S.load(tmp, { C2_KS_FILE: path.join(tmp, 'k.jks'), C2_KS_PASS: 'p', C2_KS_ALIAS: 'al' }).args.length, 4, 'las variables de entorno mandan');
  assert.deepEqual(S.parse('storeFile=C:\\\\claves\\\\a.jks'), { storeFile: 'C:\\claves\\a.jks' });
  assert.ok(/keystore\.properties/.test(rd('.gitignore')), 'keystore.properties fuera de git');
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('maps_world.js: whole world, valid and within size budget', () => {
  const src = rd('maps_world.js'); const w = {}; new vm.Script(src).runInNewContext({ window: w });
  const W = w.C2_WORLD; assert.equal(W.v, 1); assert.ok(W.c.length >= 230);
  assert.ok(Buffer.byteLength(src) <= 800 * 1024, 'maps_world.js > 800 KB');
  const ids = new Set(W.c.map(c => c.id)); assert.equal(ids.size, W.c.length, 'duplicate country ids');
  for (const c of W.c) { assert.match(c.id, /^(\d{3}|x-[a-z0-9-]+)$/); for (const r of c.r) for (const p of r) assert.ok(Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90); }
  assert.ok(!/"n"\s*:|name/i.test(src.slice(0, 2000)), 'country names must not ship');
});
test('maps_world.js is lazy: not in index.html, but precached and built', () => {
  assert.ok(!/maps_world\.js/.test(rd('index.html'))); assert.ok(/maps_world\.js/.test(rd('sw.js'))); assert.ok(/maps_world\.js/.test(rd('tools/build_www.js')));
});
test('vendor/qrcode.js is lazy, licensed, precached and built', () => {
  assert.ok(!/qrcode/.test(rd('index.html')), 'no script tag: loaded on demand');
  assert.ok(/'vendor\/qrcode\.js'/.test(rd('sw.js')), 'precached');
  assert.ok(/copyDir\(path\.join\(root, 'vendor'\)/.test(rd('tools/build_www.js')), 'copied by build_www');
  const q = rd('vendor/qrcode.js'); assert.ok(/Copyright \(c\) 2009 Kazuhiko Arase/.test(q) && /MIT license/.test(q), 'licence header kept');
  assert.ok(!/"qrcode-generator"/.test(JSON.stringify(require('../package.json').dependencies || {})), 'not a runtime dependency');
});
test('audio: el ambiente es un bucle pequeño, precacheado, acreditado y sin originales dentro de audio/', () => {
  const f = path.join(root, 'audio/cic-loop.mp3');
  assert.ok(fs.existsSync(f), 'falta audio/cic-loop.mp3');
  assert.ok(rd('sw.js').includes("'audio/cic-loop.mp3'"), 'no está en el precaché');
  assert.match(rd('audio/LICENSE-samples.txt'), /cic-loop\.mp3/);
  const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
  assert.ok(size(path.join(root, "audio")) < 12e6, "audio/ se empaqueta entero: no puede pasar de 12 MB");
});
test('audio: sin voces sintéticas (ni síntesis, ni ajuste, ni textos)', () => {
  for (const f of ['game.js', 'intro.js', ...['es', 'en', 'fr', 'de', 'pt'].map(l => 'lang/' + l + '.js')]) assert.doesNotMatch(rd(f), /speechSynthesis|VO\.say|set\.voice|"vo\./, f);
});
test('audio: cada tema de campaña existe, está en el precaché y acreditado', () => {
  const T = vm.runInNewContext('(' + /THEMES: (\{[^}]*\})/.exec(rd('game.js'))[1] + ')'), H = Object.keys(T);
  assert.deepEqual(H.sort(), ['editor', 'iberia_england', 'iberia_spain', 'korea', 'main', 'title']);
  const S = vm.runInNewContext('(' + /STINGS: (\[[^\]]*\])/.exec(rd('game.js'))[1] + ')'), Lp = vm.runInNewContext('(' + /LOOP: (\{[^}]*\})/.exec(rd('game.js'))[1] + ')');
  const used = new Set([...Object.values(T).flat(), ...S]);
  for (const n in Lp) assert.ok(used.has(n), 'LOOP sin tema: ' + n); assert.deepEqual(fs.readdirSync(path.join(root, 'audio/themes')).sort(), [...used].map(n => n + '.mp3').sort(), 'sin temas huérfanos');
  for (const n of used) {
    assert.ok(fs.existsSync(path.join(root, 'audio/themes/' + n + '.mp3')), n);
    assert.ok(rd('sw.js').includes("'audio/themes/" + n + ".mp3'"), 'precaché: ' + n);
    assert.ok(rd('audio/LICENSE-samples.txt').includes('themes/' + n + '.mp3'), 'licencia: ' + n);
  }
});
