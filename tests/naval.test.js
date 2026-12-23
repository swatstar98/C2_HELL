// Motor naval (naval_core.js) y campaña del Atlántico: reglas en Node, contenido es/en y partidas completas en Chromium.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const NV = require('../naval_core.js'), { root, serve, browser, open } = require('./lib');

function world(sea, o) {   // partida mínima sin game.js; mar abierto salvo que se indique land
  o = o || {}; let s = 1; const rnd = o.rnd || (() => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), logs = [];
  const G = { id: 0, units: [], assets: [], air: [], credits: 0, stats: {}, lv: { weather: 'clear' }, goal: o.goal || null };
  const N = NV.create(G, { sea: Object.assign({ T: 100, foes: [] }, sea) }, { W: 1000, H: 1200, land: o.land || (() => false), rnd, radarMul: () => 1, pkMod: p => p, armor: () => 1, cb: { log: (k, p) => logs.push([k, p]), fx() {}, sunk() {}, hit() {}, contact() {} } });
  return { G, N, logs, ship: (id, x, y) => { const u = NV.mkShip(G, NV.CLASSES[id], x, y, id + G.units.length); G.units.push(u); return u; }, run: t => { for (let i = 0; i < t * 20; i++) NV.step(G, .05); } };
}
const CONV = { path: [[200, 0], [800, 0]], ships: [['A'], ['B'], ['C'], ['D']] };

test('naval: un buque va al punto ordenado y se detiene; la ruta encadena puntos; en tierra se rechaza', () => {
  const w = world({}, { land: (x, y) => x > 900 && y < 200 }), u = w.ship('dd', 300, 600);
  assert.equal(NV.move(w.N, u, 360, 600), null); u.add = true; assert.equal(NV.move(w.N, u, 360, 660), null); assert.equal(u.path.length, 2);
  w.run(25); assert.ok(Math.hypot(u.x - 360, u.y - 660) < 5, u.x + ',' + u.y); assert.equal(u.order, 'hold');
  assert.equal(NV.move(w.N, u, 950, 100), 'nv.noLand');
});
test('naval: el convoy avanza y la escolta mantiene su puesto', () => {
  const w = world({ conv: CONV }), u = w.ship('esc', 260, 520); assert.equal(u.order, 'escort'); w.run(50);
  assert.ok(Math.abs(w.N.c.x - 500) < 2); assert.ok(Math.hypot(u.x - w.N.c.x - 60, u.y - w.N.c.y + 80) < 8);
});
test('naval: submarino — profundidad por escalones, batería y emersión forzosa', () => {
  const w = world({}), u = w.ship('sub', 500, 600); assert.ok(NV.setDepth(u, 2)); w.run(3.2); assert.equal(u.depth, 1); w.run(3.2); assert.equal(u.depth, 2);
  u.batt = 1; w.run(20); assert.equal(u.depth, 0); assert.ok(w.logs.some(l => l[0] === 'nv.battOut')); assert.equal(NV.setDepth(w.ship('dd', 100, 600), 1), false);
});
test('naval: el sonar activo oye más lejos que la escucha; en superficie el sonar no detecta', () => {
  const w = world({ foes: [['uboat', 'U-1', 500, 0, 0, { ai: 'dived', depth: 1, path: [[500, 1]] }]] }), u = w.ship('esc', 420, 600);
  assert.ok(NV.sonarR(w.N, w.G, u) > 80); u.sonar = 'pas'; assert.ok(NV.sonarR(w.N, w.G, u) < 80);
});
test('naval: alto el fuego impide disparar; un submarino con blanco asignado no gasta torpedos en la escolta', () => {
  const foes = [['raider', 'R', 500, 0, 0, { path: [[501, 0], [900, 0]], spd: 1 }], ['escort', 'E', 400, 60, 0, { guard: 'R', off: [-90, 50] }]];
  const w = world({ foes }), u = w.ship('sub', 400, 540); u.depth = u.dWant = 1; u.roe = 'hold'; w.run(1); NV.attack(u, w.N.foes.find(f => f.name === 'R')); w.run(4); assert.equal(u.torp, 8);
  u.roe = 'free'; let deep = false; for (let i = 0; i < 400 && !w.N.torps.length; i++) { NV.step(w.G, .05); deep = deep || u.depth === 2; }
  const p = w.N.torps[0], r = w.N.foes.find(f => f.name === 'R'); if (p && r) assert.ok(Math.abs(Math.atan2(r.y - u.y, r.x - u.x) - Math.atan2(p.vy, p.vx)) < .35, 'torpedo hacia el crucero'); assert.equal(deep, false);
});
test('naval: dispersar el convoy solo funciona una vez y deja libres a las escoltas', () => {
  const w = world({ conv: CONV }), u = w.ship('esc', 260, 520); assert.equal(NV.scatter(w.N, w.G), true); assert.equal(NV.scatter(w.N, w.G), false); assert.equal(u.order, 'hold');
  const d0 = Math.hypot(w.G.assets[0].x - w.G.assets[3].x, w.G.assets[0].y - w.G.assets[3].y); w.run(20); assert.ok(Math.hypot(w.G.assets[0].x - w.G.assets[3].x, w.G.assets[0].y - w.G.assets[3].y) > d0 + 30);
});
test('naval: veredictos — convoy, hundir, inutilizar, huida y flota perdida', () => {
  let w = world({ conv: CONV }, { goal: { t: 'convoy', n: 3 } }); w.ship('esc', 260, 520); assert.equal(NV.verdict(w.G, false), null); for (const a of w.G.assets.slice(0, 2)) NV.hurtOwn(w.N, w.G, a, 999); assert.deepEqual(NV.verdict(w.G, false), { win: false, why: 'convoy' });
  const foe = [['raider', 'X', 500, 0, 0, { path: [[900, 0]] }]];
  w = world({ foes: foe }, { goal: { t: 'cripple', x: 'X' } }); w.ship('sub', 100, 100); w.run(.1); NV.hurtFoe(w.N, w.G, w.N.foes[0], w.N.foes[0].maxhp * .45); assert.deepEqual(NV.verdict(w.G, true), { win: true });
  w = world({ foes: foe }, { goal: { t: 'sink', x: 'X' } }); const u = w.ship('sub', 100, 100); w.run(.1); w.N.escaped = true; assert.equal(NV.verdict(w.G, true).why, 'escaped'); w.N.escaped = false; NV.hurtOwn(w.N, w.G, u, 999); assert.equal(NV.verdict(w.G, true).why, 'fleet');
});

// ---- contenido ----
global.window = global.window || {}; require('../hist/atlantic.js'); const K = window.C2_HIST.atlantic;
test('atlántico: textos en es y en, objetivos alcanzables, nombres únicos y claves nv.* definidas en ambos idiomas', () => {
  const bad = []; (function walk(o, p) { if (!o || typeof o !== 'object') return; if ('es' in o || 'en' in o) { for (const l of ['es', 'en']) if (typeof o[l] !== 'string' || !o[l].trim()) bad.push(p + '.' + l); return; } for (const k of Object.keys(o)) walk(o[k], p + '.' + k); })(K, 'K'); assert.deepEqual(bad, []);
  assert.equal(K.missions.length, 11);
  for (const m of K.missions) {
    const s = m.sea, names = s.own.map(o => o[1]).concat(s.foes.map(f => f[1]), s.conv ? s.conv.ships.map(q => q[0]) : []); assert.equal(new Set(names).size, names.length, 'nombres repetidos en ' + m.n);
    if (m.goal.x) assert.ok(s.foes.some(f => f[1] === m.goal.x), 'objetivo inexistente en ' + m.n); if (m.goal.t === 'convoy') assert.ok(m.goal.n < s.conv.ships.filter(q => q[1] !== 'airbase').length); if (m.goal.t === 'subs') assert.ok(m.goal.n <= s.foes.filter(f => f[0] === 'uboat').length);
    assert.ok(K.units[m.unit], 'ficha ' + m.unit); assert.ok(m.wx && m.view.length === 3 && Array.isArray(m.sites));
  }
  const dict = { es: {}, en: {} }; new Function('I18N', fs.readFileSync(path.join(root, 'lang/hist.js'), 'utf8'))({ add: (l, o) => Object.assign(dict[l] = dict[l] || {}, o) });
  const src = fs.readFileSync(path.join(root, 'game.js'), 'utf8') + fs.readFileSync(path.join(root, 'naval_core.js'), 'utf8'), used = new Set([...src.matchAll(/'(nv\.[a-zA-Z0-9.]*[a-zA-Z0-9])'/g)].map(x => x[1]));
  assert.ok(used.size > 60); for (const l of ['es', 'en']) assert.deepEqual([...used].filter(k => !(k in dict[l]) && !Object.keys(dict[l]).some(q => q.startsWith(k))), [], l);
});

test('atlántico: cada foto tiene archivo, crédito, ficha de origen y copia sin conexión; cada misión, al menos dos mensajes de radio en orden', () => {
  const src = fs.readFileSync(path.join(root, 'hist/img/SOURCES.md'), 'utf8'), sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), files = fs.readdirSync(path.join(root, 'hist/img')).filter(f => /^atlantic_m/.test(f)), used = [];
  for (const m of K.missions) {
    assert.ok((m.notes || []).length >= 2, 'radio en ' + m.n); m.notes.forEach((x, i) => assert.ok(x[0] < m.sea.T && (!i || x[0] >= m.notes[i - 1][0])));
    if (!m.photo) continue; const f = 'atlantic_m' + String(m.n).padStart(2, '0') + '.jpg'; used.push(f); assert.ok(m.photo.cr); assert.ok(src.includes('| ' + f + ' |'), 'SOURCES ' + f); assert.ok(sw.includes("'hist/img/" + f + "'"), 'sw ' + f);
  }
  assert.deepEqual(files.sort(), used.sort());
});

// ---- navegador ----
let srv, br;
test.before(async () => { srv = await serve(); br = await browser(); });
test.after(async () => { await br.close(); srv.close(); });

test('atlántico: las 11 misiones se juegan hasta el final sin errores ni NaN', async () => {
  const pg = await open(br, srv.url, 'lang=es&unlock&nointro');
  for (let m = 1; m <= 11; m++) {
    const r = await pg.evaluate(m => { const A = __C2; A.newGame(1, { mode: 'hist', camp: 'atlantic', m }); const G = A.G, bad = [], land = [...G.units, ...G.assets].filter(e => A.seaLand(e.x, e.y)).map(e => e.name); A.startOps(1); let i = 0; while (!G.over && i++ < 6000) { A.step(.05); if (i % 100 === 0) for (const e of [...G.units, ...G.assets, ...G.sea.foes, ...G.sea.torps]) if (!isFinite(e.x + e.y) || (e.hp !== undefined && !isFinite(e.hp))) bad.push(e.name); } return { over: G.over, t: G.sea.t, T: G.sea.T, bad, land }; }, m);
    assert.ok(r.over && r.t <= r.T + 1, 'misión ' + m + ' ' + JSON.stringify(r)); assert.deepEqual(r.bad, []); assert.deepEqual(r.land, [], 'barcos en tierra en ' + m);
  }
  assert.deepEqual(pg.errs, []); await pg.context().close();
});
for (const [w, h] of [[360, 640], [402, 874]]) test('atlántico: mando táctil — seleccionar, mover, panel, profundidad · ' + w + 'x' + h, async () => {
  const pg = await open(br, srv.url, 'lang=en&unlock&nointro', { w, h });
  await pg.evaluate(() => { __C2.newGame(1, { mode: 'hist', camp: 'atlantic', m: 3 }); document.querySelector('#overlay').classList.add('hidden'); __C2.startOps(1); __C2.setSpeed(0); });
  const at = (dx, dy) => pg.evaluate(([dx, dy]) => { const A = __C2, u = A.G.units[0], r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + (u.x + dx) * A.view.s + A.view.ox, r.top + (u.y + dy) * A.view.s + A.view.oy]; }, [dx, dy]);
  let p = await at(0, 0); await pg.touchscreen.tap(p[0], p[1]); await pg.waitForTimeout(120);
  const pn = await pg.evaluate(() => { const e = document.querySelector('#panel'), r = e.getBoundingClientRect(), u = __C2.G.units[0], c = document.querySelector('canvas').getBoundingClientRect(), y = c.top + u.y * __C2.view.s + __C2.view.oy; return { cls: e.className, over: y > r.top && y < r.bottom, right: r.right, small: [...e.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent), n: e.querySelectorAll('button').length, sel: __C2.G.sel && __C2.G.sel.kind }; });
  assert.equal(pn.sel, 'unit'); assert.ok(/\bsea\b/.test(pn.cls) && !/hidden/.test(pn.cls), pn.cls); assert.equal(pn.over, false, 'el panel tapa el submarino'); assert.ok(pn.right <= w + 1); assert.deepEqual(pn.small, []); assert.ok(pn.n >= 5);
  const hid = await pg.evaluate(() => { const A = __C2, u = A.G.units[0], y0 = u.y, bad = [], c = document.querySelector('canvas').getBoundingClientRect(), p = document.querySelector('#panel'); for (let k = .05; k < .96; k += .05) { u.y = (A.view.h * k - A.view.oy) / A.view.s; p.classList.add('hidden'); A.select({ kind: 'unit', ref: u }); const r = p.getBoundingClientRect(), y = c.top + A.view.h * k; if (y > r.top && y < r.bottom) bad.push(k.toFixed(2)); } u.y = y0; p.classList.add('hidden'); A.select({ kind: 'unit', ref: u }); return bad; }); assert.deepEqual(hid, [], 'alturas a las que el panel tapa el buque');
  p = await at(-70, -10); await pg.touchscreen.tap(p[0], p[1]); await pg.waitForTimeout(80);
  const o = await pg.evaluate(() => { const u = __C2.G.units[0]; return { order: u.order, d: u.path[0] && Math.hypot(u.path[0][0] - u.x + 70, u.path[0][1] - u.y + 10) }; }); assert.equal(o.order, 'path'); assert.ok(o.d < 3, 'destino a ' + o.d);
  await pg.evaluate(() => { [...document.querySelectorAll('#panel button')].find(b => /Deep/.test(b.textContent)).click(); }); assert.equal(await pg.evaluate(() => __C2.G.units[0].dWant), 2);
  assert.deepEqual(pg.errs, []); await pg.context().close();
});
test('atlántico: menús, briefing y final sin claves a la vista en los 5 idiomas', async () => {
  for (const l of ['es', 'en', 'fr', 'de', 'pt']) {
    const pg = await open(br, srv.url, 'lang=' + l + '&unlock&nointro');
    const bad = await pg.evaluate(() => { const A = __C2, out = [], look = t => { for (const m of document.body.innerText.matchAll(/\b(?:nv|goal|hist|sam|air|thr|kind|tab|m)\.[a-z][\w.]*|\bundefined\b|\{[a-z]\}/g)) out.push(t + ': ' + m[0]); };
      A.showCampaigns(); look('menu'); A.showCamp('atlantic'); look('camp'); A.showArchive('atlantic'); look('arch'); for (let m = 1; m <= 11; m++) { A.showHistBrief('atlantic', m); look('brief' + m); }
      for (const m of [2, 6, 8]) { A.newGame(1, { mode: 'hist', camp: 'atlantic', m }); document.querySelector('#overlay').classList.add('hidden'); A.select({ kind: 'unit', ref: A.G.units[0] }); look('prep' + m); A.startOps(1); for (let i = 0; i < 6000 && !A.G.over; i++) { A.step(.05); if (i % 600 === 0) look('ops' + m); } A.showEnd && look('end' + m); } return [...new Set(out)]; });
    assert.deepEqual(bad, [], l); assert.deepEqual(pg.errs, [], l); await pg.context().close();
  }
});

test('atlántico: en los 5 idiomas las etiquetas del panel caben y nada tapa el nombre del buque (360x640)', async () => {
  await Promise.all(['es', 'en', 'fr', 'de', 'pt'].map(async l => {
    const pg = await open(br, srv.url, 'lang=' + l + '&unlock&nointro', { w: 360, h: 640 });
    const bad = await pg.evaluate(async () => { const A = __C2, out = [];
      for (const [m, kind] of [[2, 'asset'], [3, 'unit'], [4, 'unit'], [6, 'unit']]) { A.newGame(1, { mode: 'hist', camp: 'atlantic', m }); document.querySelector('#overlay').classList.add('hidden'); A.startOps(1); A.setSpeed(0); A.select({ kind, ref: kind === 'asset' ? A.G.assets[0] : A.G.units[0] }); await new Promise(r => setTimeout(r, 150));
        for (const b of document.querySelectorAll('#panel button')) if (b.scrollWidth > b.clientWidth + 1) out.push(m + ' no cabe: ' + b.textContent);
        const h = document.querySelector('#panel h3').getBoundingClientRect(), e = document.elementFromPoint(h.left + 8, h.top + h.height / 2); if (!e || !e.closest('#panel')) out.push(m + ' nombre tapado por ' + (e && (e.id || e.tagName))); }
      return out; });
    assert.deepEqual(bad, [], l); assert.deepEqual(pg.errs, [], l); await pg.context().close();
  }));
});

// ---- lección naval ----
for (const [w, h, l] of [[360, 640, 'en'], [402, 874, 'es'], [360, 640, 'fr'], [360, 640, 'de'], [360, 640, 'pt']]) test('lección naval: se completa tocando solo lo que señala · ' + w + 'x' + h + ' · ' + l, async () => {
  const pg = await open(br, srv.url, 'lang=' + l + '&unlock&nointro', { w, h });
  await pg.evaluate(() => { __C2.showCampaigns(); document.querySelector('[data-a=naval]').click(); }); await pg.locator('[data-a=lesson]').click();   // primera visita: la ofrece
  const seen = [], cover = []; let last = '', taps = 0; const t0 = Date.now();
  while (Date.now() - t0 < 75000) {
    const s = await pg.evaluate(() => { const A = __C2, st = A.coachStep(); if (!st) return null; const c = document.querySelector('#coach-card').getBoundingClientRect(), txt = document.querySelector('#coach-card').innerText; if (st.wait && A.G.speed === 1) A.setSpeed(4);
      const r = st.r, x = r && r.x + r.w / 2, y = r && r.y + r.h / 2, e = r && document.elementFromPoint(x, y); return { id: st.id, info: st.info, act: st.act, x, y, key: /\b(?:nt|tt|nv)\.\w/.test(txt), out: c.top < 0 || c.bottom > innerHeight + 1 || c.left < 0 || c.right > innerWidth + 1, hit: e ? (e.closest('canvas,button,.card') ? 'ok' : e.id || e.className || e.tagName) : 'nada', under: r && x > c.left && x < c.right && y > c.top && y < c.bottom }; });
    if (!s) break;
    if (s.id !== last) { seen.push(s.id); last = s.id; taps = 0; assert.equal(s.key, false, 'clave a la vista en ' + s.id); assert.equal(s.out, false, 'tarjeta fuera de la pantalla en ' + s.id); }
    if (s.info) await pg.locator('[data-a=cnext]').click();
    else if (s.act) { await pg.waitForTimeout(90); const q = await pg.evaluate(() => { const st = __C2.coachStep(), r = st && st.r; return r && { id: st.id, x: r.x + r.w / 2, y: r.y + r.h / 2 }; }); if (!q || q.id !== s.id) continue; if (s.hit !== 'ok' || s.under) cover.push(s.id + ':' + s.hit + (s.under ? ':tarjeta' : '')); await pg.touchscreen.tap(q.x, q.y); await pg.waitForTimeout(120); assert.ok(++taps < 5, 'atascada en ' + s.id + ' ' + JSON.stringify([s, cover])); }
    else await pg.waitForTimeout(120);
  }
  assert.equal(seen.at(-1), 'nend', 'pasos: ' + seen + ' · ' + await pg.evaluate(() => JSON.stringify({ u: __C2.G.units.map(u => [u.name, u.order, u.x | 0, u.y | 0, u.depth, u.torp, u.dc]), f: __C2.G.sea.foes.map(f => [f.name, f.tracked, f.x | 0, f.y | 0, f.hp]) }))); assert.deepEqual(cover, []); assert.equal(seen.length, 23);
  await pg.waitForTimeout(900); const e = await pg.evaluate(() => ({ again: !!document.querySelector('[data-a=again]'), done: JSON.parse(JSON.stringify(__C2.SET ? __C2.SET.tutorialProgress : { naval: true })).naval })); assert.deepEqual(e, { again: true, done: true });
  await pg.evaluate(() => document.querySelector('[data-a=camp]').click()); assert.ok(await pg.locator('[data-m="1"]').count(), 'vuelve a la campaña'); assert.ok(await pg.locator('[data-a=lesson]').count(), 'se puede repetir desde la campaña');
  await pg.evaluate(() => { __C2.showCampaigns(); document.querySelector('[data-a=naval]').click(); }); assert.ok(await pg.locator('[data-m="1"]').count(), 'la oferta sale una sola vez');
  assert.deepEqual(pg.errs, []); await pg.context().close();
});
test('lección naval: se puede saltar y vuelve a la campaña; está en el menú de lecciones sin completar las demás', async () => {
  const pg = await open(br, srv.url, 'lang=en&unlock&nointro');
  await pg.evaluate(() => __C2.showTutorials()); assert.equal(await pg.locator('[data-lesson=naval]').isEnabled(), true); await pg.locator('[data-lesson=naval]').click();
  await pg.locator('[data-a=cskip]').click(); assert.ok(await pg.locator('[data-m="1"]').count()); assert.equal(await pg.locator('#coach').isVisible(), false);
  assert.deepEqual(pg.errs, []); await pg.context().close();
});
