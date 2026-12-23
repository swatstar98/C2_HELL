// Pruebas de comportamiento en Chromium real (Playwright): arranque, i18n visible, simulación, tienda, guardado, offline, rendimiento.
// Variables: C2_CHROMIUM=/ruta/chromium (opcional) · C2_PERF_MS=8 (presupuesto de paso de simulación, ms) · C2_FULL=1 (todas las misiones y niveles; por defecto una muestra)
const test = require('node:test'), assert = require('node:assert/strict');
const { serve, browser, open } = require('./lib');
const FULL = process.env.C2_FULL === '1', LANGS = ['es', 'en', 'fr', 'de', 'pt'];
let srv, br;
test.before(async () => { srv = await serve(); br = await browser(); });
test.after(async () => { await br.close(); srv.close(); });
const page = (q, o) => open(br, srv.url, q, o);
const noErrs = pg => assert.deepEqual(pg.errs, [], 'errores en la página');

// Recorre el estado buscando NaN/Infinity (la clase de bug que más silenciosamente rompe una sim)
const BAD = () => {
  const bad = [], seen = new Set();
  const walk = (o, p, d) => { if (d > 4 || !o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'number' && !isFinite(v)) bad.push(p + '.' + k); else if (typeof v === 'object') walk(v, p + '.' + k, d + 1); } };
  const G = window.__C2.G; for (const k of ['assets', 'units', 'sites', 'threats', 'pending', 'missiles', 'air', 'stats']) walk(G[k], k, 0);
  if (!isFinite(G.credits) || G.credits < -1e-6) bad.push('credits=' + G.credits);
  return bad.slice(0, 10);
};

for (const l of LANGS) test('arranque limpio y sin claves de traducción a la vista · ' + l, async () => {
  const miss = new Set();
  const pg = await page('lang=' + l + '&unlock&nointro', { init: () => { let v; Object.defineProperty(window, 'I18N', { configurable: true, get: () => v, set: o => { const t = o.t; o.t = (k, p, d) => { const r = t(k, p, d); if (r === k && d === undefined && /\./.test(k)) (window.__missing = window.__missing || new Set()).add(k); return r; }; v = o; } }); } });
  await pg.evaluate(() => { const A = __C2; A.showLevels(); A.showAch(); A.showCosmetics(); A.showModes(); A.showSettings(); document.querySelector('[data-a=access]').click(); A.showSaveTools(); A.showStore(); A.showHist && A.showCamp('korea'); A.showHistBrief('korea', 1); A.showArchive('korea'); A.showUpgrades(() => {}); });
  await pg.evaluate(() => { const A = __C2, L = Object.assign(window.C2_LEVEL.blankLevel(), { name: 'x', as: [['capital', 40, -3]] }); A.LVLS.put({ key: 'ki', origin: 'mine', level: L, wonHash: null, best: { win: false, score: 10, t: 5 } }); A.LVLS.put({ key: 'kj', origin: 'recv', level: L, wonHash: null, best: null }); A.showUserLevels(); A.showUserLevels('recv'); document.querySelector('#overlay .ue-row [data-r=del]').click(); for (let s = 1; s <= 4; s++) A.showEditor('ki', s); A.showEditor(); A.ED.level.name = ''; A.showEditor(A.ED.key, 1); });
  await pg.evaluate(async () => { const A = __C2; await A.showShareLevel('kj'); A.showImportLevel(); });
  await pg.evaluate(() => { const A = __C2; A.newGame(3); A.startOps(1); for (let i = 0; i < 400; i++) A.step(1 / 20); A.showPause(); });
  const m = await pg.evaluate(() => [...(window.__missing || [])]);
  assert.deepEqual(m, [], 'claves sin traducir en ' + l);
  noErrs(pg); await pg.context().close();
});

test('generador de niveles: oleadas coherentes (niveles 1-30 × 3 dificultades)', async () => {
  const pg = await page('lang=en&unlock&nointro');
  const r = await pg.evaluate(() => { const A = __C2, bad = []; for (const diff of ['normal', 'veteran', 'expert']) for (let n = 1; n <= 30; n++) { const L = A.makeLevel(n, { diff }); if (!L.waves.length) bad.push(n + ' sin oleadas'); let pt = -1; for (const w of L.waves) { if (!(w.t >= pt) || !isFinite(w.t)) bad.push(n + diff + ' t'); pt = w.t; if (!w.items.length || w.items.some(i => !(i.count > 0) || !Number.isInteger(i.count))) bad.push(n + diff + ' items'); } if (!(L.credits > 0)) bad.push(n + ' credits'); } return bad; });
  assert.deepEqual(r, []); noErrs(pg); await pg.context().close();
});

// Simulación sin intervención hasta que termina la partida: no debe lanzar, ni producir NaN, ni colgarse
async function play(pg, spec) {
  return pg.evaluate(async ({ spec, BAD }) => {
    const A = __C2; const bad = new Function('return (' + BAD + ')()');
    if (spec.user) await A.startUserLevel(spec.user, {}); else if (spec.hist) A.newGame(1, { mode: 'hist', camp: 'korea', m: spec.hist }); else if (spec.mode === 'daily') A.newGame(1, A.dailyConfig('2026-10-12')); else if (spec.mode === 'endless') A.newGame(1, { mode: 'endless', seed: 12345, L: 7, theater: 0, weather: 'clear' }); else A.newGame(spec.n);
    const G = A.G; G.demo = false;
    if (spec.defend) { let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const keys = ['mrad', 'shorad', 'gun', 'radar', 'mrad', 'bmd']; for (let i = 0; i < 400 && G.credits > 40; i++) { const D = A.SAM[keys[i % keys.length]]; if (D) A.placeUnit(D, 40 + rnd() * 920, 40 + rnd() * (1000 * A.view.h / A.view.w - 80)); } }
    A.startOps(1); let i = 0, errs = []; const max = spec.max || 12000;
    while (!G.over && i++ < max) { A.step(1 / 20); if (i % 200 === 0) { const b = bad(); if (b.length) errs.push(b); } }
    return { over: G.over, steps: i, t: Math.round(G.t), bad: errs.slice(0, 3), kills: G.stats.kills, leaked: G.stats.leaked, units: G.units.length, threats: G.stats.kills + G.stats.leaked + G.threats.length };
  }, { spec, BAD: BAD.toString() });
}
const levels = FULL ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20] : [1, 4, 8, 12, 20];
for (const n of levels) test('simulación completa · nivel ' + n + ' (sin defensas y con defensas aleatorias)', async () => {
  const pg = await page('lang=en&unlock&nointro');
  for (const defend of [false, true]) { const r = await play(pg, { n, defend }); assert.deepEqual(r.bad, [], 'NaN/Infinity en el estado'); assert.ok(r.steps < 12000 || r.over, 'la partida no termina (n=' + n + ' defend=' + defend + ')'); assert.ok(r.t > 20 && r.threats > 0, 'la simulación no hizo nada: ' + JSON.stringify(r)); if (defend) assert.ok(r.units > 0, 'no se colocó ninguna defensa'); }
  noErrs(pg); await pg.context().close();
});
const missions = FULL ? Array.from({ length: 24 }, (_, i) => i + 1) : [1, 5, 9, 14, 19, 24];
for (const m of missions) test('simulación completa · misión Corea ' + m, async () => {
  const pg = await page('lang=es&unlock&nointro');
  const r = await play(pg, { hist: m, defend: true, max: 9000 }); assert.deepEqual(r.bad, []); assert.ok(r.over || r.steps >= 9000); assert.ok(r.threats > 0 && r.units > 0, JSON.stringify(r));
  noErrs(pg); await pg.context().close();
});
// ---- niveles de jugador (modo 'user') ----
// Iberia con España propia y Marruecos hostil: dos rampas, cinco oleadas (la 1.ª sale de la rampa 0, la 3.ª es furtiva)
const ULVL = { v: 1, name: 'Test <b>&</b>', brief: '', author: '', basedOn: '', view: [40, -3.7, 10], wx: 'clear', sides: { 724: 'f', 504: 'h' },
  as: [['capital', 40.42, -3.7], ['airbase', 37.4, -5.9], ['airbase', 41.6, -0.9], ['port', 39.47, -0.38]], sites: [[34.6, -4.5], [35.0, -2.5]], goal: { t: 'survive' },
  waves: [{ t: 5, d: 6, x: 2, c: 0, b: 0, s: 0, st: 0 }, { t: 30, d: 6, x: 0, c: 2, b: 0, s: -1, st: 0 }, { t: 60, d: 4, x: 0, c: 2, b: 1, s: 1, st: 1 }, { t: 90, d: 8, x: 0, c: 2, b: 1, s: -1, st: 0 }, { t: 120, d: 8, x: 2, c: 3, b: 2, s: -1, st: 0 }],
  cr: 900, inc: 5, def: ['gun', 'shorad', 'mrad', 'radar'], fleet: { f16: 2, f15e: 0, e2: 1, ah64: 0, tanker: 0, mq9: 0 } };
const ulvl = o => Object.assign(JSON.parse(JSON.stringify(ULVL)), o || {});
test('user level plays to the end with no NaN', async () => {
  const pg = await page('lang=en&nointro');
  const r = await play(pg, { user: ulvl(), defend: true, max: 9000 });
  assert.deepEqual(r.bad, []); assert.ok(r.over || r.steps >= 9000); assert.ok(r.threats > 0, JSON.stringify(r));
  noErrs(pg); await pg.context().close();
});
test('user level is free (no store gate)', async () => {
  const pg = await page('lang=en&nointro', { store: true });
  const r = await pg.evaluate(async L => { const A = __C2; const free = A.Store.modes(); await A.startUserLevel(L, {}); const d = document.createElement('div'); d.innerHTML = A.G.lv.name; return { free, mode: A.G.mode, ov: document.getElementById('overlay').classList.contains('hidden'), name: d.textContent === L.name && !d.children.length }; }, ulvl());
  assert.deepEqual(r, { free: false, mode: 'user', ov: true, name: true }, 'gratis, sin tienda, y el nombre ajeno escapado');
  noErrs(pg); await pg.context().close();
});
test('user level: only allowed units in dock', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(async L => {
    const A = __C2, ids = () => [...document.querySelectorAll('#cards .card[data-id]')].map(e => e.dataset.id);
    await A.startUserLevel(L, {}); A.UI.tab = 'def'; A.buildDock(); const def = ids(); A.UI.tab = 'air'; A.buildDock(); const air = ids(); A.UI.tab = 'def'; A.buildDock();
    return { def, air, n: A.G.n };
  }, ulvl({ def: ['gun', 'radar'], fleet: { f16: 0, f15e: 0, e2: 1, ah64: 0, tanker: 0, mq9: 0 } }));
  assert.deepEqual(r, { def: ['gun', 'radar'], air: ['e2'], n: 99 });
  noErrs(pg); await pg.context().close();
});
test('user level: no rewards, local best only', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(async L => {
    const A = __C2, st = window.C2_LEVEL.makeStore(), snap = () => { const p = A.progress(); return { cp: p.cp, played: p.life.played || 0, ach: Object.keys(p.ach).length }; };
    st.put({ key: 'k1', origin: 'mine', level: L, wonHash: null, best: null });
    const before = snap(); await A.startUserLevel(L, { key: 'k1' }); A.G.stats.kills = 400; A.G.stats.cleanWaves = 5; A.endMode(true);
    const after = snap(), rec = st.get('k1');
    return { same: JSON.stringify(before) === JSON.stringify(after), best: rec.best && rec.best.win, score: rec.best && rec.best.score > 0, share: st.canShare(rec) };
  }, ulvl());
  assert.deepEqual(r, { same: true, best: true, score: true, share: true });
  noErrs(pg); await pg.context().close();
});
test('user level: end screen offers Retry and Back', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(async L => { await __C2.startUserLevel(L, {}); __C2.G.demo = false; __C2.endMode(false); }, ulvl());
  await pg.waitForSelector('#overlay [data-a=retry]', { timeout: 5000 });
  assert.ok(await pg.evaluate(() => !!document.querySelector('#overlay [data-a=back]')));
  await pg.click('#overlay [data-a=retry]');
  assert.equal(await pg.evaluate(() => __C2.G.mode + ':' + __C2.G.over), 'user:false', 'Retry vuelve a jugar el mismo nivel');
  noErrs(pg); await pg.context().close();
});
test('user level: upgrades ignored', async () => {
  const pg = await page('lang=en&nointro', seed({ up: { budget: 5, fleet: 3, income: 5 }, cp: 0 }));
  const r = await pg.evaluate(async L => { const A = __C2; await A.startUserLevel(L, {}); return { cr: A.G.credits, f16: A.G.air.filter(a => a.type === 'f16').length, inc: A.G.lv.income, diff: A.G.lv.diff }; }, ulvl());
  assert.deepEqual(r, { cr: 900, f16: 2, inc: 5, diff: 'normal' });
  noErrs(pg); await pg.context().close();
});
test('user level: wave with dead source site falls back', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(async L => {
    const A = __C2; await A.startUserLevel(L, {}); const G = A.G; G.demo = false; A.setSpeed(0);
    A.spawnWave(G.lv.waves[0], 0); const fixed = G.pending.every(p => p.site === G.sites[0]); G.pending.length = 0;
    A.spawnWave(G.lv.waves[2], 2); const stealth = G.pending.every(p => p.detectionMultiplier === .45 && p.site === G.sites[1]); G.pending.length = 0;
    G.sites[0].alive = false; A.spawnWave(G.lv.waves[0], 0); const fb = G.pending.length > 0 && G.pending.every(p => p.site === G.sites[1]); G.pending.length = 0;
    G.sites[1].alive = false; let threw = false; try { A.spawnWave(G.lv.waves[0], 0); } catch (e) { threw = true; }
    A.setEventLogOpen && A.setEventLogOpen(true);
    const supp = A.tr('log.waveSupp', { i: 1 }), logged = document.getElementById('log').textContent.includes(supp);
    return { fixed, stealth, fb, threw, logged, pend: G.pending.length };
  }, ulvl());
  assert.deepEqual(r, { fixed: true, stealth: true, fb: true, threw: false, logged: true, pend: 0 });
  noErrs(pg); await pg.context().close();
});
test('user level: no real names on map', async () => {
  const pg = await page('lang=es&nointro', { init: () => { const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (window.__txt) window.__txt.push(String(t)); return f.call(this, t, ...a); }; } });
  const r = await pg.evaluate(async L => {
    const A = __C2; await A.startUserLevel(L, {}); window.__txt = []; A.resize(); const txt = window.__txt; window.__txt = null;
    return { es: A.MAP.countries.every(c => c.es === ''), labels: [...new Set(txt.filter(t => !/°/.test(t)))].sort(), hostile: A.tr('map.hostile'), own: A.tr('map.own'), assets: A.G.assets.map(a => a.name) };
  }, ulvl());
  assert.ok(r.es); assert.deepEqual(r.labels, [r.hostile, r.own].sort());
  assert.deepEqual(r.assets, ['Capital 1', 'Base aérea 1', 'Base aérea 2', 'Puerto 1']);
  noErrs(pg); await pg.context().close();
});
test('user level: world map lazy', async () => {
  const pg = await page('lang=en&nointro');
  assert.equal(await pg.evaluate(() => typeof window.C2_WORLD), 'undefined');
  assert.equal(await pg.evaluate(async L => { await __C2.startUserLevel(L, {}); return typeof window.C2_WORLD; }, ulvl()), 'object');
  noErrs(pg); await pg.context().close();
});
test('user level: pause hides medals and Quit goes back the user way', async () => {
  const pg = await page('lang=en&nointro');
  for (const back of ['editor', undefined]) {
    const r = await pg.evaluate(async ({ L, back }) => { const A = __C2; A.LVLS.put({ key: 'kp', origin: 'mine', level: L, wonHash: null, best: null }); await A.startUserLevel(L, { key: 'kp', back }); A.G.demo = false; A.showPause(); return { mdl: !!document.querySelector('#overlay .mdl') }; }, { L: ulvl(), back });
    assert.equal(r.mdl, false, 'sin medallas en la pausa de un nivel de jugador');
    await pg.click('#overlay [data-a=quit]'); await pg.click('#overlay [data-a=quit]');
    const where = await pg.evaluate(() => document.querySelector('#overlay #ue-name') ? 'editor' : document.querySelector('#overlay [data-a=new]') ? 'list' : 'other');
    assert.equal(where, back === 'editor' ? 'editor' : 'list');
  }
  noErrs(pg); await pg.context().close();
});
test('user level: briefing shows escaped at game start', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(async L => { await __C2.startUserLevel(L, {}); const h = document.getElementById('hint'); return { shown: !h.classList.contains('hidden'), txt: h.textContent.includes(L.brief), tags: h.querySelectorAll('img').length, xss: window.__xss }; }, ulvl({ brief: 'Hold <img src=x onerror="window.__xss=1"> the line' }));
  assert.deepEqual(r, { shown: true, txt: true, tags: 0, xss: undefined });
  noErrs(pg); await pg.context().close();
});
// ---- lista de niveles de jugador y editor ----
const ueRecs = pg => pg.evaluate(() => { const o = JSON.parse(localStorage.getItem('c2hell.levels') || 'null'); return o ? o.recs : []; });
test('editor tile in menu, free', async () => {
  const pg = await page('lang=en&nointro', { store: true });
  await pg.evaluate(() => __C2.showMenu());
  assert.equal(await pg.evaluate(() => __C2.Store.modes()), false, 'nada comprado');
  await pg.click('#overlay [data-a=editor]');
  const r = await pg.evaluate(() => ({ list: !!document.querySelector('#overlay [data-a=new]'), store: !!document.querySelector('#overlay .prod, #overlay [data-a=store]'), lock: /🔒/.test(document.getElementById('overlay').textContent) }));
  assert.deepEqual(r, { list: true, store: false, lock: false });
  noErrs(pg); await pg.context().close();
});
test('name required', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(() => __C2.showUserLevels());
  await pg.click('#overlay [data-a=new]');
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay [data-a=next]').disabled), false, 'un nivel nuevo tiene nombre');
  await pg.fill('#ue-name', '');
  const r = await pg.evaluate(() => ({ next: document.querySelector('#overlay [data-a=next]').disabled, test: document.querySelector('#overlay [data-a=test]').disabled, hint: document.getElementById('ue-hint').textContent, need: __C2.tr('ue.name.need'), max: document.getElementById('ue-name').maxLength }));
  const { need, ...got } = r; assert.deepEqual(got, { next: true, test: true, hint: need, max: 40 });
  await pg.click('#overlay [data-a=brief]');
  assert.equal(await pg.evaluate(() => document.getElementById('ue-brief').maxLength), 280);
  noErrs(pg); await pg.context().close();
});
test('new → saved draft', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(() => __C2.showUserLevels());
  await pg.click('#overlay [data-a=new]');
  await pg.fill('#ue-name', 'My <i>level</i>');
  await pg.click('#overlay [data-a=back]');
  const r = await pg.evaluate(() => ({ rows: document.querySelectorAll('#overlay .ue-row').length, tab: document.querySelector('#overlay [data-tab=mine]').classList.contains('sel'), name: document.querySelector('#overlay .ue-row b').textContent }));
  assert.deepEqual(r, { rows: 1, tab: true, name: 'My <i>level</i>' });
  const recs = await ueRecs(pg);
  assert.equal(recs.length, 1); assert.equal(recs[0].origin, 'mine'); assert.equal(recs[0].level.name, 'My <i>level</i>');
  noErrs(pg); await pg.context().close();
});
test('delete asks first', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(L => { __C2.LVLS.put({ key: 'kd', origin: 'mine', level: L, wonHash: null, best: null }); __C2.showUserLevels(); }, ulvl());
  await pg.click('#overlay .ue-row [data-r=del]');
  assert.ok(await pg.evaluate(() => !!document.querySelector('#overlay [data-a=yes]') && !!document.querySelector('#overlay [data-a=no]')), 'pide confirmación');
  assert.equal((await ueRecs(pg)).length, 1, 'aún no borra');
  await pg.click('#overlay [data-a=no]');
  assert.equal(await pg.evaluate(() => document.querySelectorAll('#overlay .ue-row').length), 1);
  await pg.click('#overlay .ue-row [data-r=del]'); await pg.click('#overlay [data-a=yes]');
  assert.equal(await pg.evaluate(() => document.querySelectorAll('#overlay .ue-row').length), 0);
  assert.equal((await ueRecs(pg)).length, 0);
  noErrs(pg); await pg.context().close();
});
test('user levels list: received rows, share lock, edit copy', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(L => {
    const A = __C2; A.SET.nick = 'Me';
    A.LVLS.put({ key: 'km', origin: 'mine', level: L, wonHash: null, best: { win: true, score: 1234, t: 90 } });
    A.LVLS.put({ key: 'kr', origin: 'recv', level: Object.assign({}, L, { name: '<img src=x onerror="window.__xss=1">', author: 'Ann' }), wonHash: null, best: null });
    A.showUserLevels();
    const row = document.querySelector('#overlay .ue-row'), mine = { share: row.querySelector('[data-r=share]').disabled, lock: row.textContent.includes(A.tr('ue.share.locked')), best: row.textContent.includes('1234'), waves: row.textContent.includes('5') };
    document.querySelector('#overlay [data-tab=recv]').click();
    const rr = document.querySelector('#overlay .ue-row'), recv = { share: rr.querySelector('[data-r=share]').disabled, name: rr.querySelector('b').textContent, author: rr.textContent.includes('Ann') };
    rr.querySelector('[data-r=edit]').click();
    const recs = A.LVLS.list();
    return { mine, recv, xss: window.__xss, editor: !!document.getElementById('ue-name'), nMine: recs.mine.length, nRecv: recs.recv.length, copy: recs.mine.some(x => x.level.basedOn === 'Ann' && x.level.author === 'Me') };
  }, ulvl());
  assert.deepEqual(r, { mine: { share: true, lock: true, best: true, waves: true }, recv: { share: false, name: '<img src=x onerror="window.__xss=1">', author: true }, xss: undefined, editor: true, nMine: 2, nRecv: 1, copy: true });
  noErrs(pg); await pg.context().close();
});
test('editor: steps save, Test play goes back to the editor', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(L => { const A = __C2; A.LVLS.put({ key: 'ke', origin: 'mine', level: L, wonHash: null, best: null }); A.showEditor('ke'); return document.querySelector('#overlay .ue-step').textContent; }, ulvl({ view: [40, -3.7, 13] }));   // todo dentro del encuadre (Probar lo exige)
  assert.match(r, /1 \/ 4/);
  await pg.fill('#ue-name', 'Renamed'); await pg.click('#overlay [data-a=next]');
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /2 \/ 4/);
  assert.equal((await ueRecs(pg))[0].level.name, 'Renamed', 'guarda al cambiar de paso');
  await pg.click('#overlay [data-a=test]');
  await pg.waitForFunction(() => __C2.G && __C2.G.mode === 'user');
  assert.deepEqual(await pg.evaluate(() => ({ key: __C2.G.cfg.key, back: __C2.G.cfg.back })), { key: 'ke', back: 'editor' });
  await pg.evaluate(() => { __C2.G.demo = false; __C2.showPause(); }); await pg.click('#overlay [data-a=quit]'); await pg.click('#overlay [data-a=quit]');
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /2 \/ 4/, 'vuelve al paso desde el que se probó');
  noErrs(pg); await pg.context().close();
});
// ---- editor, paso 1: área ----
const edArea = async pg => { await pg.evaluate(() => __C2.showEditor()); await pg.waitForFunction(() => window.C2_WORLD && document.querySelector('#overlay #ue-cv')); };
test('tap cycles side', async () => {
  const pg = await page('lang=en&nointro'); await edArea(pg);
  const r = await pg.evaluate(() => { const A = __C2, s = []; for (let i = 0; i < 3; i++) { A.edTapLatLon(40, -3.7); s.push(A.ED.level.sides['724'] || null); } return { s, dirty: A.ED.dirty }; });
  assert.deepEqual(r, { s: ['f', 'h', null], dirty: true });
  const box = await pg.locator('#ue-cv').boundingBox();   // un toque real en el centro del encuadre (la vista nueva está centrada en España)
  await pg.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.equal(await pg.evaluate(() => __C2.ED.level.sides['724']), 'f');
  const wx = await pg.evaluate(() => [...document.querySelectorAll('#overlay [data-wx]')].map(b => b.dataset.wx));
  assert.deepEqual(wx, ['clear', 'night', 'fog', 'storm']);
  await pg.click('#overlay [data-wx=fog]');
  assert.equal(await pg.evaluate(() => __C2.ED.level.wx), 'fog');
  noErrs(pg); await pg.context().close();
});
test('frame clamps', async () => {
  const pg = await page('lang=en&nointro'); await edArea(pg);
  const r = await pg.evaluate(() => { __C2.edSetView([85, 179, 30]); return { got: __C2.ED.level.view, want: window.C2_LEVEL.clampView([85, 179, 30]) }; });
  assert.deepEqual(r.got, r.want);
  const before = await pg.evaluate(() => __C2.ED.level.view.slice());
  const box = await pg.locator('#ue-cv').boundingBox();
  await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await pg.mouse.wheel(0, -400);
  const after = await pg.evaluate(() => __C2.ED.level.view);
  assert.ok(after[2] < before[2], 'la rueda acerca: ' + before + ' → ' + after);
  noErrs(pg); await pg.context().close();
});
test('next needs both sides', async () => {
  const pg = await page('lang=en&nointro'); await edArea(pg);
  await pg.evaluate(() => __C2.edTapLatLon(40, -3.7));
  await pg.click('#overlay [data-a=next]');
  const r = await pg.evaluate(() => ({ step: document.querySelector('#overlay .ue-step').textContent, hint: document.getElementById('ue-hint').textContent, need: __C2.tr('ue.area.needSides') }));
  assert.match(r.step, /1 \/ 4/); assert.equal(r.hint, r.need);
  assert.equal(await pg.evaluate(() => __C2.edTapLatLon(32, -6)), null, 'fuera del encuadre no se toca');
  await pg.evaluate(() => { __C2.edSetView([37, -4, 10]); __C2.edTapLatLon(34, -5); __C2.edTapLatLon(34, -5); });   // Marruecos → hostil
  await pg.click('#overlay [data-a=next]');
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /2 \/ 4/);
  noErrs(pg); await pg.context().close();
});
// ---- editor, paso 2: bases y objetivo (vista nueva: España centrada, [40, -3.7, 10]) ----
const edBases = async (pg, sides) => {
  await pg.evaluate(s => { __C2.showEditor(); Object.assign(__C2.ED.level.sides, s || {}); __C2.showEditor(__C2.ED.key, 2); }, sides);
  await pg.waitForFunction(() => window.C2_WORLD && document.querySelector('#overlay #ue-cv2'));
};
const toasts = pg => pg.evaluate(() => [...document.querySelectorAll('#toasts div')].map(d => d.textContent));
test('port must be coastal', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  // Puntos comprobados con isCoast sobre el mundo real: Valencia (orilla) sí, Madrid (interior) no
  const chk = await pg.evaluate(() => { const L = window.C2_LEVEL, T = L.worldTheater(__C2.ED.level, window.C2_WORLD, 1500); return [L.isCoast(T, 39.46, -0.32), L.isCoast(T, 40, -3.7)]; });
  assert.deepEqual(chk, [true, false]);
  const r = await pg.evaluate(() => { const A = __C2, ok = A.edPlace('port', 40, -3.7); return { ok, as: A.ED.level.as.slice() }; });
  assert.deepEqual(r, { ok: false, as: [] });
  assert.ok((await toasts(pg)).includes(await pg.evaluate(() => __C2.tr('ue.err.coast'))), 'avisa con ue.err.coast');
  const r2 = await pg.evaluate(() => { const A = __C2, ok = A.edPlace('port', 39.46, -0.32); return { ok, as: A.ED.level.as.slice(), dirty: A.ED.dirty }; });
  assert.deepEqual(r2, { ok: true, as: [['port', 39.46, -0.32]], dirty: true });
  assert.equal(await pg.evaluate(() => __C2.edPlace('capital', 39.6, 1.2)), false, 'el agua no admite bases');
  assert.equal(await pg.evaluate(() => __C2.edPlace('capital', 30, -3.7)), false, 'fuera del encuadre no se coloca');
  noErrs(pg); await pg.context().close();
});
test('site on own land warns but places', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg, { 724: 'f', 620: 'h' });
  const warn = await pg.evaluate(() => __C2.tr('ue.warn.side'));
  assert.equal(await pg.evaluate(() => __C2.edPlace('site', 39.6, 1.2)), true, 'un sitio puede ir en el agua');
  assert.ok(!(await toasts(pg)).includes(warn), 'en el agua no avisa');
  assert.equal(await pg.evaluate(() => __C2.edPlace('site', 40, -3.7)), true);
  assert.ok((await toasts(pg)).includes(warn), 'sitio en tierra propia: avisa');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.sites), [[39.6, 1.2], [40, -3.7]]);
  await pg.evaluate(() => document.querySelectorAll('#toasts div').forEach(d => d.remove()));
  assert.equal(await pg.evaluate(() => __C2.edPlace('airbase', 40.5, -3.5)), true);
  assert.ok(!(await toasts(pg)).includes(warn), 'base en tierra propia: sin aviso');
  assert.equal(await pg.evaluate(() => __C2.edPlace('capital', 39.6, -8)), true, 'en tierra hostil (Portugal) se coloca');
  assert.ok((await toasts(pg)).includes(warn), 'base propia en tierra hostil: avisa');
  const vis = await pg.evaluate(() => {   // #toasts no recibe punteros: se habilitan un momento para que elementFromPoint lo encuentre
    const box = document.getElementById('toasts'), d = box.querySelector('div'); box.style.pointerEvents = d.style.pointerEvents = 'auto';
    const r = d.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); box.style.pointerEvents = d.style.pointerEvents = '';
    return r.width > 0 && (d.contains(e) || e === d);
  });
  assert.ok(vis, 'el aviso se ve por encima del editor');
  noErrs(pg); await pg.context().close();
});
test('limits', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  const r = await pg.evaluate(() => {
    const A = __C2, pts = [[40, -3.7], [41, -4], [39, -4], [40, -5], [41, -2], [38.5, -3], [42, -5], [40, -2], [39.5, -6]];
    const ok = pts.map(p => A.edPlace('airbase', p[0], p[1]));
    const s = [0, 1, 2, 3, 4, 5, 6].map(i => A.edPlace('site', 37 + i * 0.5, -1));
    return { ok, n: A.ED.level.as.length, s, ns: A.ED.level.sites.length, max: [window.C2_LEVEL.LIMITS.maxAssets, window.C2_LEVEL.LIMITS.maxSites] };
  });
  assert.deepEqual(r, { ok: [true, true, true, true, true, true, true, true, false], n: 8, s: [true, true, true, true, true, true, false], ns: 6, max: [8, 6] });
  noErrs(pg); await pg.context().close();
});
test('goal keep index follows deletes', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  await pg.evaluate(() => { const A = __C2; A.edPlace('capital', 40, -3.7); A.edPlace('airbase', 41, -4); A.edPlace('airbase', 38.5, -3); A.showEditor(A.ED.key, 2); });
  await pg.click('#overlay [data-goal=keep]');
  await pg.selectOption('#overlay #ue-goal-a', '2');
  await pg.fill('#overlay #ue-goal-min', '70');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.goal), { t: 'keep', a: 2, min: 70 });
  const r = await pg.evaluate(() => { const A = __C2, ok = A.edPlace('erase', 41, -4); return { ok, as: A.ED.level.as.slice(), goal: Object.assign({}, A.ED.level.goal), sel: document.getElementById('ue-goal-a').value }; });
  assert.deepEqual(r, { ok: true, as: [['capital', 40, -3.7], ['airbase', 38.5, -3]], goal: { t: 'keep', a: 1, min: 70 }, sel: '1' });
  await pg.evaluate(() => __C2.edPlace('erase', 38.5, -3));
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.goal), { t: 'survive' }, 'su base se borró: vuelve a sobrevivir');
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay [data-goal=survive]').classList.contains('sel')), true);
  noErrs(pg); await pg.context().close();
});
test('site deletes fix waves and strike', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  const r = await pg.evaluate(() => {
    const A = __C2, L = A.ED.level; [0, 1, 2].forEach(i => A.edPlace('site', 38 + i, -1));
    L.waves.forEach((w, i) => { w.s = i; });
    L.goal = { t: 'strike', n: 3 };
    const ok = A.edPlace('erase', 39, -1), s1 = L.waves.map(w => w.s), g1 = Object.assign({}, L.goal);
    A.edPlace('erase', 38, -1); const s2 = L.waves.map(w => w.s), g2 = Object.assign({}, L.goal);
    A.edPlace('erase', 40, -1); const g3 = Object.assign({}, L.goal);
    return { ok, s1, g1, s2, g2, g3, n: L.sites.length };
  });
  assert.deepEqual(r, { ok: true, s1: [0, -1, 1], g1: { t: 'strike', n: 2 }, s2: [-1, -1, 0], g2: { t: 'strike', n: 1 }, g3: { t: 'survive' }, n: 0 });
  assert.equal(await pg.evaluate(() => __C2.edPlace('erase', 39, -1)), false, 'nada que borrar');
  noErrs(pg); await pg.context().close();
});
test('goal params are bounded', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  await pg.evaluate(() => { const A = __C2; A.edPlace('capital', 40, -3.7); A.edPlace('site', 38, -1); A.edPlace('site', 39, -1); A.showEditor(A.ED.key, 2); });
  const dis = await pg.evaluate(() => ['survive', 'keep', 'evac', 'strike', 'ace'].map(g => document.querySelector('#overlay [data-goal=' + g + ']').disabled));
  assert.deepEqual(dis, [false, false, false, false, false]);
  await pg.click('#overlay [data-goal=strike]');
  assert.equal(await pg.evaluate(() => document.getElementById('ue-goal-n').max), '2', 'strike ≤ sitios');
  await pg.fill('#overlay #ue-goal-n', '2');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.goal), { t: 'strike', n: 2 });
  await pg.click('#overlay [data-goal=ace]');
  const ace = await pg.evaluate(() => { const i = document.getElementById('ue-goal-n'); return [i.min, i.max, __C2.ED.level.goal]; });
  assert.deepEqual(ace, ['1', '40', { t: 'ace', n: 5 }]);
  await pg.click('#overlay [data-goal=evac]');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.goal), { t: 'evac', a: 0 });
  await pg.click('#overlay [data-goal=survive]');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.goal), { t: 'survive' });
  assert.deepEqual(await pg.evaluate(() => window.C2_LEVEL.validateLevel(__C2.ED.level).goal), { t: 'survive' });
  noErrs(pg); await pg.context().close();
});
test('bases: tap places at the projected point, Next needs HQ and site', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  await pg.click('#overlay [data-a=next]');
  const h = await pg.evaluate(() => ({ step: document.querySelector('#overlay .ue-step').textContent, hint: document.getElementById('ue-hint').textContent, need: __C2.tr('ue.bases.need') }));
  assert.match(h.step, /2 \/ 4/); assert.equal(h.hint, h.need);
  const tools = await pg.evaluate(() => [...document.querySelectorAll('#overlay [data-tool]')].map(b => b.dataset.tool));
  assert.deepEqual(tools, ['capital', 'airbase', 'port', 'site', 'erase']);
  await pg.click('#overlay [data-tool=capital]');
  let box = await pg.locator('#ue-cv2').boundingBox();   // tras pulsar la herramienta: el overlay puede haberse desplazado
  await pg.mouse.click(box.x + box.width / 2, box.y + box.height / 2);   // el centro del mapa es el centro de la vista
  const a = await pg.evaluate(() => __C2.ED.level.as);
  assert.equal(a.length, 1); assert.equal(a[0][0], 'capital');
  assert.ok(Math.abs(a[0][1] - 40) < 0.15 && Math.abs(a[0][2] + 3.7) < 0.15, 'proyección inversa: ' + a[0]);
  await pg.click('#overlay [data-tool=site]');
  box = await pg.locator('#ue-cv2').boundingBox();
  await pg.mouse.click(box.x + box.width / 2, box.y + box.height * 0.2);   // dentro del mapa (ocupa todo el alto del lienzo)
  assert.equal(await pg.evaluate(() => __C2.ED.level.sites.length), 1);
  await pg.click('#overlay [data-a=next]');
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /3 \/ 4/);
  noErrs(pg); await pg.context().close();
});
for (const mode of ['daily', 'endless']) test('simulación · modo ' + mode, async () => {
  const pg = await page('lang=en&unlock&nointro'); const r = await play(pg, { mode, defend: true, max: 6000 }); assert.deepEqual(r.bad, []); noErrs(pg); await pg.context().close();
});

test('rendimiento: lógica de simulación en una oleada pesada dentro de presupuesto (el dibujado solo se mide en dispositivo)', async () => {
  const pg = await page('lang=en&unlock&nointro');
  const r = await pg.evaluate(() => { const A = __C2; A.newGame(1, { mode: 'endless', seed: 99, L: 7, theater: 0, weather: 'clear' }); const G = A.G; G.demo = false; G.credits = 1e6; let seed = 3; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 150; i++) A.placeUnit(A.SAM[['mrad', 'shorad', 'gun', 'radar'][i % 4]], 40 + rnd() * 920, 40 + rnd() * (1000 * A.view.h / A.view.w - 80)); A.startOps(1); for (let i = 0; i < 6000; i++) { G.credits = 1e5; A.step(1 / 20); if (G.over) { G.over = false; } } const ts = []; for (let i = 0; i < 300; i++) { const t0 = performance.now(); A.step(1 / 20); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { med: ts[150], p95: ts[285], threats: G.threats.length, units: G.units.length }; });
  const lim = +process.env.C2_PERF_MS || 8; console.log('   paso de sim: mediana ' + r.med.toFixed(2) + ' ms · p95 ' + r.p95.toFixed(2) + ' ms · ' + r.threats + ' amenazas · ' + r.units + ' unidades');
  assert.ok(r.med < lim, 'mediana ' + r.med.toFixed(2) + ' ms ≥ presupuesto ' + lim + ' ms'); noErrs(pg); await pg.context().close();
});

// ---- editor, paso 3: oleadas ----
const edWaves = async pg => { await pg.evaluate(() => { __C2.showEditor(); __C2.showEditor(__C2.ED.key, 3); }); };
test('default waves', async () => {
  const pg = await page('lang=en&nointro'); await edWaves(pg);
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.waves.map(w => [w.t, w.d])), [[10, 4], [60, 6], [110, 8]]);
  assert.equal(await pg.evaluate(() => document.querySelectorAll('#overlay .ue-bar').length), 3);
  noErrs(pg); await pg.context().close();
});
test('retime re-sorts and keeps selection', async () => {
  const pg = await page('lang=en&nointro'); await edWaves(pg);
  await pg.click('#overlay .ue-bar[data-i="0"]');
  await pg.evaluate(() => __C2.edWave(0, { t: 80 }));
  let r = await pg.evaluate(() => ({ t: __C2.ED.level.waves.map(w => w.t), wi: __C2.ED.wi, sel: [...document.querySelectorAll('#overlay .ue-bar')].findIndex(b => b.classList.contains('sel')) }));
  assert.deepEqual(r, { t: [60, 80, 110], wi: 1, sel: 1 });
  await pg.click('#overlay [data-st=t][data-d="1"]');   // paso de 10 s sobre la oleada seleccionada
  r = await pg.evaluate(() => ({ t: __C2.ED.level.waves.map(w => w.t), wi: __C2.ED.wi }));
  assert.deepEqual(r, { t: [60, 90, 110], wi: 1 });
  await pg.click('#overlay [data-st=t][data-d="1"]'); await pg.click('#overlay [data-st=t][data-d="1"]');
  assert.deepEqual(await pg.evaluate(() => [__C2.ED.level.waves.map(w => w.t), __C2.ED.wi]), [[60, 110, 110], 1]);
  await pg.click('#overlay [data-st=d][data-d="1"]');
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves[1].d), 5, 'el stepper edita las unidades de la oleada seleccionada');
  assert.equal(await pg.evaluate(() => __C2.ED.dirty), true);
  noErrs(pg); await pg.context().close();
});
test('wave buttons add duplicate delete', async () => {
  const pg = await page('lang=en&nointro'); await edWaves(pg);
  await pg.click('#overlay [data-w=add]');
  assert.deepEqual(await pg.evaluate(() => [__C2.ED.level.waves.length, __C2.ED.level.waves[3].t, __C2.ED.level.waves[3].d, __C2.ED.wi]), [4, 140, 8, 3]);
  await pg.click('#overlay [data-w=dup]');
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves.length), 5);
  await pg.click('#overlay [data-w=del]'); await pg.click('#overlay [data-w=del]'); await pg.click('#overlay [data-w=del]'); await pg.click('#overlay [data-w=del]');
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves.length), 1);
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay [data-w=del]').disabled), true, 'la última no se borra');
  noErrs(pg); await pg.context().close();
});
test('cap 30 waves', async () => {
  const pg = await page('lang=en&nointro'); await edWaves(pg);
  const max = await pg.evaluate(() => window.C2_LEVEL.LIMITS.maxWaves);
  for (let i = 3; i < max; i++) await pg.click('#overlay [data-w=add]');
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves.length), max);
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay [data-w=add]').disabled), true);
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay [data-w=dup]').disabled), true);
  assert.ok(await pg.evaluate(() => __C2.ED.level.waves.every(w => w.t <= 600)));
  noErrs(pg); await pg.context().close();
});
test('empty wave blocks next', async () => {
  const pg = await page('lang=en&nointro'); await edWaves(pg);
  await pg.evaluate(() => __C2.edWave(0, { d: 0, x: 0, c: 0, b: 0 }));
  await pg.click('#overlay [data-a=next]');
  const r = await pg.evaluate(() => ({ step: document.querySelector('#overlay .ue-step').textContent, hint: document.getElementById('ue-hint').textContent, need: __C2.tr('ue.wave.empty') }));
  assert.match(r.step, /3 \/ 4/); assert.equal(r.hint, r.need);
  await pg.evaluate(() => __C2.edWave(0, { c: 1 }));
  await pg.click('#overlay [data-a=next]');
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /4 \/ 4/);
  noErrs(pg); await pg.context().close();
});
test('source picker lists sites', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg);
  await pg.evaluate(() => { const A = __C2; [0, 1, 2].forEach(i => A.edPlace('site', 38 + i, -1)); A.showEditor(A.ED.key, 3); });
  assert.deepEqual(await pg.evaluate(() => [...document.querySelectorAll('#ue-w-s option')].map(o => o.value)), ['-1', '0', '1', '2']);
  await pg.selectOption('#overlay #ue-w-s', '2');
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves[0].s), 2);
  await pg.evaluate(() => { const A = __C2; A.edPlace('erase', 39, -1); A.showEditor(A.ED.key, 3); });
  assert.deepEqual(await pg.evaluate(() => [__C2.ED.level.waves[0].s, [...document.querySelectorAll('#ue-w-s option')].map(o => o.value)]), [1, ['-1', '0', '1']]);
  await pg.evaluate(() => { const A = __C2; A.edPlace('erase', 38, -1); A.showEditor(A.ED.key, 3); });
  assert.deepEqual(await pg.evaluate(() => [__C2.ED.level.waves[0].s, document.getElementById('ue-w-s').value]), [0, '0'], 'se desplaza al borrar uno anterior');
  await pg.evaluate(() => { const A = __C2; A.edPlace('erase', 40, -1); A.showEditor(A.ED.key, 3); });
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves[0].s), -1, 'su sitio se borró: vuelve a Cualquiera');
  await pg.click('#overlay #ue-w-st');
  assert.equal(await pg.evaluate(() => __C2.ED.level.waves[0].st), 1);
  noErrs(pg); await pg.context().close();
});
// ---- editor, paso 4: arsenal y bucle de prueba ----
// ULVL con un encuadre algo mayor (span 13): todos sus activos, rampas y ambos bandos caben en el encuadre seguro (alto MIN_H)
const ulvlEd = o => ulvl(Object.assign({ view: [40, -3.7, 13] }, o));
const edHint = pg => pg.evaluate(() => document.getElementById('ue-hint').textContent);
const edOpen = async (pg, L, step, key = 'kw') => {
  await pg.evaluate(({ L, step, key }) => { __C2.LVLS.put({ key, origin: 'mine', level: L, wonHash: null, best: null }); __C2.showEditor(key, step); }, { L, step, key });
  await pg.evaluate(() => __C2.loadWorld());
};
const testPlay = async pg => { await pg.click('#overlay [data-a=test]'); await pg.waitForFunction(() => __C2.G && __C2.G.mode === 'user'); await pg.evaluate(() => { __C2.G.demo = false; }); };
const rowShare = pg => pg.evaluate(() => { __C2.showUserLevels(); return document.querySelector('#overlay .ue-row[data-key=kw] [data-r=share]').disabled; });
test('ddg needs water and port', async () => {
  const pg = await page('lang=en&nointro');
  const inland = [50, 15, 3];   // Chequia: sin mar en el encuadre
  assert.equal(await pg.evaluate(async v => { await __C2.loadWorld(); const L = window.C2_LEVEL; return L.hasWater(L.worldTheater({ view: v, sides: {} }, window.C2_WORLD, 1500)); }, inland), false);
  await edOpen(pg, ulvlEd({ view: inland }), 4);
  const r = await pg.evaluate(() => ({ chip: document.querySelector('#overlay [data-def=ship]').disabled, hint: document.getElementById('ue-nowater').textContent, want: __C2.tr('ue.ddg.noWater') }));
  assert.deepEqual([r.chip, r.hint], [true, r.want]);
  await edOpen(pg, ulvlEd({ as: [['capital', 40.42, -3.7], ['airbase', 37.4, -5.9]] }), 4, 'kn');   // costa, pero sin puerto
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay [data-def=ship]').disabled), true, 'sin puerto: DDG desactivado');
  await edOpen(pg, ulvlEd(), 4, 'kp');   // con mar y puerto
  const ok = await pg.evaluate(() => ({ chip: document.querySelector('#overlay [data-def=ship]').disabled, hint: !!document.getElementById('ue-nowater') }));
  assert.deepEqual(ok, { chip: false, hint: false });
  await pg.click('#overlay [data-def=ship]');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.def), ['gun', 'shorad', 'mrad', 'ship', 'radar'], 'orden canónico de defensas');
  await pg.click('#overlay [data-def=ship]');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.def), ['gun', 'shorad', 'mrad', 'radar']);
  // un nivel guardado con DDG sin puerto: la partida no lo ofrece
  const sam = await pg.evaluate(L => [...__C2.userLevel({ level: L }).allow.sam], ulvlEd({ as: [['capital', 40.42, -3.7]], def: ['gun', 'ship'] }));
  assert.deepEqual(sam, ['gun']);
  noErrs(pg); await pg.context().close();
});
test('arsenal steppers and aircraft need an airbase', async () => {
  const pg = await page('lang=en&nointro');
  await edOpen(pg, ulvlEd(), 4);
  await pg.click('#overlay [data-ar=cr][data-d="1"]'); await pg.click('#overlay [data-ar=inc][data-d="1"]');
  await pg.click('#overlay [data-fl=f15e][data-d="1"]'); await pg.click('#overlay [data-fl=f16][data-d="-1"]');
  assert.deepEqual(await pg.evaluate(() => { const L = __C2.ED.level; return [L.cr, L.inc, L.fleet.f15e, L.fleet.f16, __C2.ED.dirty]; }), [920, 5.2, 1, 1, true]);
  await pg.click('#overlay [data-def=gun]'); await pg.click('#overlay [data-def=shorad]'); await pg.click('#overlay [data-def=mrad]'); await pg.click('#overlay [data-def=radar]');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.def), []);
  await pg.click('#overlay [data-a=next]');
  assert.equal(await edHint(pg), await pg.evaluate(() => __C2.tr('ue.def.need')), 'al menos una defensa');
  await edOpen(pg, ulvlEd({ as: [['capital', 40.42, -3.7], ['port', 39.47, -0.38]] }), 4, 'kb');   // sin base aérea
  const r = await pg.evaluate(() => ({ dis: [...document.querySelectorAll('#overlay [data-fl]')].every(b => b.disabled), hint: document.getElementById('ue-nobase').textContent, want: __C2.tr('ue.air.noBase'), n: document.querySelectorAll('#overlay [data-fl]').length }));
  assert.deepEqual([r.dis, r.hint, r.n], [true, r.want, 12]);
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.fleet.f16), 2, 'el valor guardado se conserva (la partida lo ignora)');
  noErrs(pg); await pg.context().close();
});
test('test play gating explains the first missing item', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(() => { __C2.showEditor(); __C2.showEditor(__C2.ED.key, 3); });
  await pg.evaluate(() => __C2.loadWorld());
  const why = async key => { await pg.click('#overlay [data-a=test]', { force: true });   // aria-disabled: se puede pulsar y explica qué falta
    await pg.waitForTimeout(50); return { hint: await edHint(pg), want: await pg.evaluate(k => __C2.tr(k), key), user: await pg.evaluate(() => !!(__C2.G && __C2.G.mode === 'user')) }; };
  const chk = async key => { const r = await why(key); assert.deepEqual([r.hint, r.user], [r.want, false], key); };
  await pg.waitForFunction(() => document.querySelector('#overlay [data-a=test]').getAttribute('aria-disabled') === 'true');
  await chk('ue.area.needSides');
  await pg.evaluate(() => { const A = __C2; A.edSetView([38, -4, 10]); A.edTapLatLon(40, -3.7); A.edTapLatLon(35.2, -5.5); A.edTapLatLon(35.2, -5.5); });   // España propia, Marruecos hostil
  await chk('ue.bases.need');
  await pg.evaluate(() => { const A = __C2; A.edPlace('capital', 40.42, -3.7); A.edPlace('site', 36, -4); });
  await pg.evaluate(() => __C2.edWave(0, { d: 0 }));
  await chk('ue.wave.empty');
  await pg.evaluate(() => { __C2.edWave(0, { d: 2 }); __C2.ED.level.def = []; });
  await chk('ue.def.need');
  await pg.evaluate(() => { __C2.ED.level.def = ['gun']; __C2.edSetView([37, -9, 6]); });   // España y Marruecos siguen dentro; el cuartel general y la rampa quedan fuera
  await chk('ue.bases.outside');
  await pg.evaluate(() => __C2.edSetView([38, -4, 10]));
  await pg.waitForFunction(() => document.querySelector('#overlay [data-a=test]').getAttribute('aria-disabled') === 'false');
  await testPlay(pg);
  noErrs(pg); await pg.context().close();
});
test('out-of-frame symbols: erase reaches them, Next and Test play wait', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg, { 724: 'f', 504: 'h' });
  await pg.evaluate(() => { const A = __C2; A.edPlace('capital', 40.42, -3.7); A.edPlace('site', 36, -4); A.edPlace('airbase', 41.6, 0.6); A.edSetView([39, -4.5, 8]); A.showEditor(A.ED.key, 2); });
  await pg.waitForFunction(() => window.C2_WORLD && document.querySelector('#overlay #ue-cv2'));
  assert.equal(await pg.evaluate(() => { const f = window.C2_LEVEL.frameBox(__C2.ED.level.view, 1100); return 0.6 > f[2]; }), true, 'la base aérea quedó fuera');
  await pg.click('#overlay [data-a=next]');
  assert.equal(await edHint(pg), await pg.evaluate(() => __C2.tr('ue.bases.outside')));
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /2 \/ 4/);
  await pg.click('#overlay [data-a=test]', { force: true }); await pg.waitForTimeout(50);
  assert.equal(await edHint(pg), await pg.evaluate(() => __C2.tr('ue.bases.outside')));
  assert.equal(await pg.evaluate(() => __C2.edPlace('capital', 41.6, 0.6)), false, 'fuera del encuadre no se coloca');
  assert.equal(await pg.evaluate(() => __C2.edPlace('erase', 41.6, 0.6)), true, 'Borrar alcanza un símbolo fuera del encuadre');
  assert.deepEqual(await pg.evaluate(() => __C2.ED.level.as.map(a => a[0])), ['capital']);
  await pg.click('#overlay [data-a=next]');
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /3 \/ 4/);
  noErrs(pg); await pg.context().close();
});
test('in-frame check is portable: inside at this screen height but outside the MIN_H frame is outside', async () => {
  const pg = await page('lang=en&nointro'); await edBases(pg, { 724: 'f', 504: 'h' });
  await pg.evaluate(() => { const A = __C2; A.edPlace('capital', 40.42, -3.7); A.edPlace('site', 36, -4); });
  const r = await pg.evaluate(() => { const L = window.C2_LEVEL, v = __C2.ED.level.view, w = document.getElementById('mapwrap'), H = Math.min(1800, Math.max(1100, Math.round(1000 * w.clientHeight / w.clientWidth))), here = L.frameBox(v, H), safe = L.frameBox(v, L.MIN_H); return { here: 35.4 >= here[1], safe: 35.4 < safe[1], H }; });
  assert.ok(r.here && r.safe, 'el punto de prueba está dentro aquí y fuera del encuadre seguro: ' + JSON.stringify(r));
  assert.equal(await pg.evaluate(() => __C2.edPlace('site', 35.4, -3)), false, 'fuera de la banda segura no se coloca');
  await pg.evaluate(() => { __C2.ED.level.sites.push([35.4, -3]); });   // como si se hubiera colocado en un móvil más alto
  await pg.click('#overlay [data-a=next]');
  assert.equal(await edHint(pg), await pg.evaluate(() => __C2.tr('ue.bases.outside')));
  assert.match(await pg.evaluate(() => document.querySelector('#overlay .ue-step').textContent), /2 \/ 4/);
  noErrs(pg); await pg.context().close();
});
test('test play then win unlocks share', async () => {
  const pg = await page('lang=en&nointro');
  await edOpen(pg, ulvlEd(), 4);
  await pg.evaluate(() => { __C2.ED.level.view = [40, -3.7, 13.000001]; __C2.ED.dirty = true; });   // sin sanear: Probar guarda y juega la versión canónica
  await testPlay(pg);
  const canon = await pg.evaluate(() => { const L = window.C2_LEVEL, A = __C2, rec = A.LVLS.get('kw'); return { ed: L.hashLevel(A.ED.level) === L.hashLevel(rec.level), game: L.hashLevel(A.G.cfg.level) === L.hashLevel(rec.level), view: rec.level.view[2] }; });
  assert.deepEqual(canon, { ed: true, game: true, view: 13 });
  await pg.evaluate(() => __C2.endLevel(true));   // el camino real: endLevel marca el final y llama a endMode
  await pg.waitForSelector('#overlay [data-a=share]', { timeout: 15000 });
  assert.equal(await rowShare(pg), false, 'ganada: se puede compartir');
  await pg.evaluate(() => __C2.showEditor('kw', 3));
  await pg.click('#overlay [data-st=d][data-d="1"]');
  await pg.click('#overlay [data-a=next]'); await pg.click('#overlay [data-a=next]');   // guarda al cambiar de paso; Hecho vuelve a la lista
  assert.equal(await rowShare(pg), true, 'editada: vuelve a bloquearse');
  noErrs(pg); await pg.context().close();
});
test('loss keeps share locked', async () => {
  const pg = await page('lang=en&nointro');
  await edOpen(pg, ulvlEd(), 2);
  await testPlay(pg);
  await pg.evaluate(() => __C2.endLevel(false));
  await pg.waitForSelector('#overlay [data-a=retry]', { timeout: 5000 });
  assert.equal(await pg.evaluate(() => !!document.querySelector('#overlay [data-a=share]')), false);
  assert.equal(await rowShare(pg), true);
  assert.equal(await pg.evaluate(() => __C2.LVLS.get('kw').wonHash), null);
  noErrs(pg); await pg.context().close();
});
// ---- compartir e importar (sin red) ----
const impRead = async (pg, text) => { await pg.fill('#overlay #ue-in', text); await pg.click('#overlay [data-a=read]'); };
test('share → import round trip in a second context', async () => {
  const pa = await page('lang=en&nointro');
  await edOpen(pa, ulvlEd(), 4);
  await testPlay(pa);
  await pa.evaluate(() => __C2.endLevel(true));
  await pa.waitForSelector('#overlay [data-a=share]', { timeout: 15000 });
  await pa.click('#overlay [data-a=share]');
  await pa.waitForSelector('#overlay #ue-code');
  const code = await pa.$eval('#overlay #ue-code', t => t.value);
  assert.match(code, /^C2L1\.[A-Za-z0-9_-]+$/);
  assert.ok(await pa.$eval('#overlay #ue-code', t => t.readOnly), 'solo lectura');
  noErrs(pa); await pa.context().close();
  // Contexto B: otro «dispositivo» sin el mapa mundial cargado; se instala el service worker y se corta la red
  const pb = await page('lang=en&nointro');
  await pb.evaluate(() => navigator.serviceWorker.ready); await pb.waitForTimeout(500);
  await pb.reload(); await pb.waitForFunction(() => window.__C2 && __C2.SET && !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  const failed = []; pb.on('requestfailed', q => failed.push(new URL(q.url()).pathname));
  await pb.context().setOffline(true);
  assert.equal(await pb.evaluate(() => !!window.C2_WORLD || navigator.onLine), false, 'sin mundo cargado y sin red');
  await pb.evaluate(() => __C2.showUserLevels()); await pb.click('#overlay [data-a=imp]');
  await impRead(pb, 'Try my level!\n' + code + '\n');
  await pb.waitForFunction(() => { const c = document.querySelector('#overlay .ue-card canvas.ue-mini'); return !!(window.C2_WORLD && c && c.style.height); }, null, { timeout: 15000 });   // mini-mapa dibujado con el mundo del precaché
  assert.equal((await ueRecs(pb)).length, 0, 'nada se guarda antes de Guardar');
  await pb.click('#overlay [data-a=save]');
  const recs = await ueRecs(pb);
  assert.deepEqual(recs.map(r => r.origin), ['recv']);
  await pb.click('#overlay [data-a=play]');
  await pb.waitForFunction(() => __C2.G && __C2.G.mode === 'user', null, { timeout: 15000 });
  assert.deepEqual(await pb.evaluate(() => ({ waves: __C2.G.lv.waves.length, key: __C2.G.cfg.key, world: !!window.C2_WORLD })), { waves: ULVL.waves.length, key: recs[0].key, world: true });
  assert.deepEqual([...new Set(failed)], [], 'nada pide red');
  noErrs(pb); await pb.context().close();
});
test('import renders hostile text literally', async () => {
  const pg = await page('lang=en&nointro');
  const X = '<img src=x onerror="window.__xss=1">', B = '<svg onload="window.__xss=2">';
  const code = await pg.evaluate(L => window.C2_LEVEL.encodeLevel(L), ulvlEd({ name: X, brief: X + ' brief', author: '<b>a</b>', basedOn: B }));
  await pg.evaluate(() => __C2.showImportLevel());
  await impRead(pg, code);
  await pg.waitForSelector('#overlay .ue-card');
  const prev = await pg.evaluate(() => { const c = document.querySelector('#overlay .ue-card'); return { name: c.querySelector('.ue-pname').textContent, tags: c.querySelectorAll('img,svg,b b').length, txt: c.textContent }; });
  assert.equal(prev.name, X); assert.equal(prev.tags, 0);
  assert.ok(prev.txt.includes('<b>a</b>') && prev.txt.includes(B), 'autor y «basado en» literales');
  await pg.click('#overlay [data-a=save]');
  await pg.evaluate(() => __C2.showUserLevels('recv'));
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay .ue-row b').textContent), X);
  await pg.click('#overlay .ue-row [data-r=play]');
  await pg.waitForFunction(() => __C2.G && __C2.G.mode === 'user'); await pg.evaluate(() => { __C2.G.demo = false; });
  assert.deepEqual(await pg.evaluate(t => { const h = document.getElementById('hint'); return [h.textContent.includes(t), h.querySelectorAll('img,svg').length]; }, X + ' brief'), [true, 0], 'briefing literal');
  await pg.evaluate(() => __C2.endLevel(true));
  await pg.waitForSelector('#overlay [data-a=retry]', { timeout: 15000 });
  assert.equal(await pg.evaluate(() => document.querySelector('#overlay .sub').textContent), X);
  await pg.waitForTimeout(300);
  assert.equal(await pg.evaluate(() => window.__xss), undefined);
  noErrs(pg); await pg.context().close();
});
test('bad code message', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(L => { __C2.LVLS.put({ key: 'kb', origin: 'mine', level: L, wonHash: null, best: null }); __C2.showImportLevel(); }, ulvl());
  const before = JSON.stringify(await ueRecs(pg));
  const imsg = () => pg.evaluate(() => document.getElementById('ue-imsg').textContent);
  await impRead(pg, 'hello');
  await pg.waitForFunction(() => document.getElementById('ue-imsg').textContent);
  assert.equal(await imsg(), await pg.evaluate(() => __C2.tr('ue.err.bad')));
  const newer = await pg.evaluate(() => window.C2_LEVEL.encodeLevel(Object.assign(window.C2_LEVEL.blankLevel(), { v: 2, name: 'x' })));
  await impRead(pg, newer);
  await pg.waitForFunction(t => document.getElementById('ue-imsg').textContent === t, await pg.evaluate(() => __C2.tr('ue.err.newer')));
  assert.equal(await pg.evaluate(() => !!document.querySelector('#overlay .ue-card')), false, 'sin vista previa');
  assert.equal(JSON.stringify(await ueRecs(pg)), before, 'almacén intacto');
  noErrs(pg); await pg.context().close();
});
test('qr renders', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(L => { __C2.LVLS.put({ key: 'kq', origin: 'recv', level: L, wonHash: null, best: null }); __C2.showUserLevels('recv'); }, ulvl());
  assert.equal(await pg.evaluate(() => typeof window.qrcode), 'undefined', 'la librería QR no se carga al arrancar');
  await pg.click('#overlay .ue-row [data-r=share]');
  await pg.waitForFunction(() => { const c = document.querySelector('#overlay canvas#ue-qr'); return !!(c && c.width > 0 && window.qrcode); }, null, { timeout: 15000 });
  const px = await pg.evaluate(() => { const c = document.querySelector('#overlay canvas#ue-qr'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0, w = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60) k++; else if (d[i] > 200) w++; return { k: k > 0, w: w > 0 }; });
  assert.deepEqual(px, { k: true, w: true }, 'módulos negros sobre blanco');
  noErrs(pg); await pg.context().close();
});
// ---- revisión final ----
test('editor saves the canonical level: Back → play from list → win unlocks share', async () => {
  const pg = await page('lang=en&nointro');
  await edOpen(pg, ulvlEd(), 1);
  await pg.fill('#overlay #ue-name', 'Spaced name ');
  await pg.click('#overlay [data-a=brief]');
  await pg.fill('#overlay #ue-brief', 'line1\nline2');
  await pg.click('#overlay [data-a=back]');   // paso 1: Atrás vuelve a la lista guardando
  await pg.waitForSelector('#overlay .ue-row[data-key=kw]');
  const saved = (await ueRecs(pg)).find(r => r.key === 'kw').level;
  assert.deepEqual([saved.name, saved.brief], ['Spaced name', 'line1 line2'], 'se guarda la versión canónica');
  await pg.click('#overlay .ue-row[data-key=kw] [data-r=play]');
  await pg.waitForFunction(() => __C2.G && __C2.G.mode === 'user');
  await pg.evaluate(() => { __C2.G.demo = false; __C2.endLevel(true); });
  await pg.waitForSelector('#overlay [data-a=share]', { timeout: 15000 });
  assert.equal(await rowShare(pg), false, 'ganada desde la lista: se puede compartir');
  assert.equal(await pg.evaluate(() => __C2.LVLS.canShare(__C2.LVLS.get('kw'))), true);
  noErrs(pg); await pg.context().close();
});
test('Share uses the native @capacitor/share plugin in the app (level code and save export)', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(L => { __C2.LVLS.put({ key: 'ks', origin: 'recv', level: L, wonHash: null, best: null }); __C2.showUserLevels('recv'); }, ulvl());
  await pg.click('#overlay .ue-row [data-r=share]');
  await pg.waitForSelector('#overlay #ue-code');
  const code = await pg.$eval('#overlay #ue-code', t => t.value);
  await pg.evaluate(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { Share: { share: async o => (window.__shared = o) } } }; });
  await pg.click('#overlay [data-a=share]');
  await pg.waitForFunction(() => window.__shared);
  const s = await pg.evaluate(() => window.__shared);
  assert.equal(s.title, 'C2 HELL'); assert.ok(s.text.includes(code), 'el texto lleva el código');
  await pg.evaluate(() => { window.__shared = null; __C2.showSaveTools(() => {}); });
  await pg.click('#overlay [data-a=share]');
  await pg.waitForFunction(() => window.__shared);
  assert.match(await pg.evaluate(() => window.__shared.text), /^C2H1\./);
  noErrs(pg); await pg.context().close();
});
test('user level: Evacuate is winnable in a short level (T follows the last wave)', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(async L => {
    const A = __C2; A.LVLS.put({ key: 'kv', origin: 'mine', level: L, wonHash: null, best: null });
    await A.startUserLevel(L, { key: 'kv' }); const G = A.G; G.demo = false; A.startOps(1);
    let i = 0, pAtEnd = null;
    while (!G.over && i++ < 20000) { A.step(1 / 20); G.threats.forEach(t => { t.alive = false; }); if (G.over) pAtEnd = G.goal.p; }   // sin impactos: la partida acaba lo antes posible
    return { T: G.goal.T, last: L.waves[L.waves.length - 1].t, over: G.over, fail: G.goalFail, pAtEnd, t: Math.round(G.t), win: A.LVLS.get('kv').best.win };
  }, ulvl({ goal: { t: 'evac', a: 0 }, waves: [10, 60, 110].map((t, i) => ({ t, d: 4 + 2 * i, x: 0, c: 0, b: 0, s: -1, st: 0 })) }));   // las 3 oleadas por defecto del editor
  assert.ok(r.T <= r.last + 40 && r.T >= 60, JSON.stringify(r));
  assert.deepEqual([r.over, r.fail, r.pAtEnd >= 100, r.win], [true, null, true, true], JSON.stringify(r));
  noErrs(pg); await pg.context().close();
});
test('user level: evac end hold advances at full rate once threats are gone (low hp still wins; hp 0 fails)', async () => {
  const pg = await page('lang=en&nointro');
  const run = async hp => pg.evaluate(async ({ L, hp }) => {
    const A = __C2; await A.startUserLevel(L, {}); const G = A.G; G.demo = false; A.startOps(1);
    let i = 0, t0 = null;
    while (!G.over && i++ < 20000) {
      A.step(1 / 20); G.threats.forEach(t => { t.alive = false; });
      if (G.waveIdx >= L.waves.length && !G.pending.length) { if (t0 === null) t0 = G.t; G.assets[1].hp = hp; }   // tras la última oleada, el activo queda tocado
    }
    return { T: G.goal.T, over: G.over, fail: G.goalFail, win: G.over && !G.goalFail, dt: t0 === null ? null : G.t - t0, p: G.goal.p };
  }, { L: ulvl({ goal: { t: 'evac', a: 1 }, waves: [10, 60, 110].map((t, i) => ({ t, d: 4 + 2 * i, x: 0, c: 0, b: 0, s: -1, st: 0 })) }), hp });
  const lo = await run(2);
  assert.ok(lo.over && lo.win && lo.dt !== null && lo.dt <= lo.T + 30, 'hp bajo: gana a ritmo completo ' + JSON.stringify(lo));
  const z = await run(0);
  assert.deepEqual([z.over, z.fail], [true, 'evac'], 'hp 0 sigue fallando ' + JSON.stringify(z));
  noErrs(pg); await pg.context().close();
});
test('editor: Strike / Ace without an airbase warns that they need aircraft', async () => {
  const pg = await page('lang=en&nointro');
  await edOpen(pg, ulvlEd({ as: [['capital', 40.42, -3.7]], goal: { t: 'strike', n: 1 } }), 2);
  await pg.waitForFunction(() => document.querySelector('#overlay #ue-cv2') && !document.querySelector('#overlay .ue-map-msg'));
  const need = await pg.evaluate(() => __C2.tr('ue.goal.needAir'));
  assert.equal(await pg.evaluate(() => { const e = document.getElementById('ue-needair'); return e && e.textContent; }), need);
  await pg.click('#overlay [data-goal=ace]');
  assert.equal(await pg.evaluate(() => !!document.getElementById('ue-needair')), true, 'As también');
  assert.equal(await pg.evaluate(() => __C2.edPlace('airbase', 41.6, -0.9)), true);
  assert.equal(await pg.evaluate(() => !!document.getElementById('ue-needair')), false, 'con base aérea desaparece');
  await pg.click('#overlay [data-goal=survive]');
  await pg.evaluate(() => __C2.edPlace('erase', 41.6, -0.9));
  assert.equal(await pg.evaluate(() => !!document.getElementById('ue-needair')), false, 'Sobrevivir no lo necesita');
  noErrs(pg); await pg.context().close();
});
test('user level: HUD level shows a dash, not 99', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(async L => { const A = __C2; await A.startUserLevel(L, {}); A.G.demo = false; A.startOps(1); A.step(1 / 20); return document.getElementById('s-level').textContent; }, ulvl());
  assert.equal(r, '—');
  noErrs(pg); await pg.context().close();
});
test('list and import preview render hostile author / basedOn literally', async () => {
  const pg = await page('lang=en&nointro');
  const X = '<img src onerror=x>', B = '<svg onload="window.__xss=2">';   // el autor cabe en 20 caracteres (LIMITS.author)
  const H = ulvl({ author: X, basedOn: B });
  await pg.evaluate(L => { __C2.LVLS.put({ key: 'kx', origin: 'mine', level: L, wonHash: null, best: null }); __C2.LVLS.put({ key: 'ky', origin: 'recv', level: L, wonHash: null, best: null }); }, H);
  for (const tab of ['mine', 'recv']) {
    const r = await pg.evaluate(t => { __C2.showUserLevels(t); const row = document.querySelector('#overlay .ue-row'); return { tags: row.querySelectorAll('img,svg').length, txt: row.textContent }; }, tab);
    assert.equal(r.tags, 0, tab); assert.ok(r.txt.includes(X) && r.txt.includes(B), tab + ': autor y «basado en» literales');
  }
  const code = await pg.evaluate(L => window.C2_LEVEL.encodeLevel(L), H);
  await pg.evaluate(() => __C2.showImportLevel());
  await impRead(pg, code);
  await pg.waitForSelector('#overlay .ue-card');
  const prev = await pg.evaluate(() => { const c = document.querySelector('#overlay .ue-card'); return { tags: c.querySelectorAll('img,svg').length, meta: c.querySelector('.ue-pmeta').textContent, based: c.querySelector('.ue-pbased').textContent }; });
  assert.equal(prev.tags, 0); assert.ok(prev.meta.includes(X) && prev.based.includes(B));
  await pg.waitForTimeout(300);
  assert.equal(await pg.evaluate(() => window.__xss), undefined);
  noErrs(pg); await pg.context().close();
});
test('without deflate-raw, share and import say the browser is unsupported', async () => {
  const pg = await page('lang=en&nointro', { init: () => { delete window.CompressionStream; delete window.DecompressionStream; } });
  const msg = await pg.evaluate(() => __C2.tr('ue.err.unsupported'));
  await pg.evaluate(L => { __C2.LVLS.put({ key: 'ku', origin: 'recv', level: L, wonHash: null, best: null }); __C2.showUserLevels('recv'); }, ulvl());
  await pg.click('#overlay .ue-row [data-r=share]');
  await pg.waitForFunction(t => { const m = document.getElementById('ue-smsg'); return m && m.textContent === t; }, msg);
  await pg.click('#overlay [data-a=back]');
  await pg.click('#overlay [data-a=imp]');
  await impRead(pg, 'C2L1.AAAA');
  await pg.waitForFunction(t => document.getElementById('ue-imsg').textContent === t, msg);
  noErrs(pg); await pg.context().close();
});

// ---- tienda ----
test('alerta ARM: si el misil cae con el panel abierto, el panel se cierra y la partida sigue', async () => {
  const pg = await page('lang=en&unlock&nointro');
  const r = await pg.evaluate(() => {
    const A = __C2; A.SET.tutDone = true; A.newGame(21); const G = A.G; G.demo = false;
    let seed = 3; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 300 && G.credits > 40; i++) { const D = A.SAM[['radar', 'mrad', 'shorad', 'gun'][i % 4]]; if (D) A.placeUnit(D, 40 + rnd() * 920, 40 + rnd() * 900); }
    A.startOps(1); let i = 0;
    while (!G.armResponse && !G.over && i++ < 20000) A.step(1 / 20);
    if (!G.armResponse) return { opened: false, steps: i };
    const t = G.armResponse.threat, shown = !!document.querySelector('#overlay:not(.hidden) .arm-minigame');
    t.alive = false; A.step(1 / 20);
    const stale = G.armResponse && G.armResponse.threat === t, panel = !!document.querySelector('#overlay:not(.hidden) .arm-minigame');
    return { opened: true, shown, stale: !!stale, panelOk: !panel || !!G.armResponse };
  });
  assert.ok(r.opened, 'no se abrió ninguna alerta ARM: ' + JSON.stringify(r));
  assert.deepEqual(r, { opened: true, shown: true, stale: false, panelOk: true }, 'el panel debe cerrarse (o pasar a la siguiente alerta) al caer el misil');
  noErrs(pg); await pg.context().close();
});

test('tienda: apagada (todo abierto), simulada (bloqueos y compras) y real con facturación falsa', async () => {
  let pg = await page('lang=en&nointro');
  assert.equal(await pg.evaluate(() => __C2.Store.mode()), 'off');
  assert.ok(await pg.evaluate(() => __C2.Store.modes() && __C2.Store.theater(6))); await pg.context().close();
  pg = await page('store=sim&lang=en&nointro');
  assert.equal(await pg.evaluate(() => __C2.Store.mode()), 'sim');
  assert.ok(await pg.evaluate(() => __C2.Store.theater(2) && !__C2.Store.theater(3) && !__C2.Store.modes()));
  await pg.evaluate(() => __C2.newGame(13)); assert.match(await pg.innerText('#overlay'), /STORE/i, 'nivel de pago abre la tienda');
  await pg.evaluate(() => __C2.Store.grant('c2hell_pack_taiwan'));
  assert.ok(await pg.evaluate(() => __C2.Store.theater(5) && !__C2.Store.theater(3)), 'un pack abre solo su teatro');
  const kor = await pg.evaluate(() => { __C2.showCamp('korea'); const o = document.getElementById('overlay'); const buy = !!o.querySelector('[data-a=buy]'), priced = /€/.test(o.innerText); __C2.showStore(); return { buy, priced, store: /korea/i.test(document.getElementById('overlay').innerText) }; });
  assert.deepEqual(kor, { buy: false, priced: false, store: false }, 'Corea es gratis entera: sin botón de compra, sin precios en la lista y fuera de la tienda');
  await pg.reload(); await pg.waitForFunction(() => window.__C2);
  assert.ok(await pg.evaluate(() => __C2.Store.theater(5)), 'la compra persiste tras recargar'); noErrs(pg); await pg.context().close();
  pg = await page('lang=en&nointro', { store: true, init: () => { window.C2_BILLING = { purchase: id => Promise.resolve(id === 'c2hell_full'), restore: () => Promise.resolve(['c2hell_pack_taiwan']), price: id => '€1.99' }; } });
  assert.equal(await pg.evaluate(() => __C2.Store.mode()), 'live');
  assert.equal(await pg.evaluate(() => __C2.Store.buy('c2hell_pack_iran')), false); assert.ok(!(await pg.evaluate(() => __C2.Store.theater(4))), 'compra rechazada no concede');
  assert.equal(await pg.evaluate(() => __C2.Store.buy('c2hell_full')), true); assert.ok(await pg.evaluate(() => __C2.Store.modes()), 'compra aceptada concede el juego completo');
  noErrs(pg); await pg.context().close();
  pg = await page('lang=en&nointro', { store: true });   // tienda activa pero sin facturación (p. ej. fallo del plugin): no debe regalar nada ni romperse
  assert.equal(await pg.evaluate(() => __C2.Store.mode()), 'nobilling');
  assert.ok(!(await pg.evaluate(() => __C2.Store.modes())), 'sin facturación no se desbloquea nada'); await pg.evaluate(() => __C2.showStore()); noErrs(pg); await pg.context().close();
});


test('tienda: código de revisor (solo hash en el código; el real está en store/REVIEWER_CODE.txt, ignorado por git)', async () => {
  const fs = require('fs'), path = require('path'), f = path.join(__dirname, '..', 'store', 'REVIEWER_CODE.txt');
  const pg = await page('store=sim&lang=en&nointro');
  assert.ok(!(await pg.evaluate(() => __C2.Store.modes())));
  assert.equal(await pg.evaluate(() => __C2.Store.redeem('C2R-AAAA-BBBB-CCCC-DDDD')), false, 'código erróneo no concede');
  assert.equal(await pg.evaluate(() => __C2.Store.redeem('')), false);
  assert.ok(!(await pg.evaluate(() => __C2.Store.modes())), 'tras un código erróneo sigue bloqueado');
  assert.ok(!/C2R-/.test(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8')), 'el código en claro no está en game.js');
  await pg.evaluate(() => __C2.showStore()); assert.ok(await pg.locator('#st-code').count(), 'la tienda muestra el campo de código');
  if (fs.existsSync(f)) {
    const code = fs.readFileSync(f, 'utf8').trim();
    await pg.fill('#st-code', code.toLowerCase() + ' '); await pg.click('[data-a=redeem]');
    await pg.waitForFunction(() => __C2.Store.modes());
    assert.ok(await pg.evaluate(() => __C2.Store.modes() && __C2.Store.theater(6) && Object.keys(__C2.HIST).every(c => __C2.Store.camp(c))), 'el código correcto desbloquea juego completo y campañas');
    await pg.reload(); await pg.waitForFunction(() => window.__C2);
    assert.ok(await pg.evaluate(() => __C2.Store.modes()), 'persiste tras recargar');
  }
  noErrs(pg); await pg.context().close();
});


test('compras nativas (plugin simulado): ids incluidos, concesión solo si pagado, restauración filtrada y sincronización al abrir', async () => {
  const init = () => {
    window.__calls = { products: null, purchase: [] };
    const owned = [{ productIdentifier: 'c2hell_pack_balcanes', purchaseState: '1' }, { productIdentifier: 'c2hell_pack_taiwan', purchaseState: '2' }, { productIdentifier: 'otro_id', purchaseState: '1' }];
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { NativePurchases: {
      getProducts: o => { window.__calls.products = o.productIdentifiers; return Promise.resolve({ products: o.productIdentifiers.map(i => ({ identifier: i, priceString: '1,23 €' })) }); },
      purchaseProduct: o => { window.__calls.purchase.push(o); if (o.productIdentifier === 'c2hell_pack_iran') return Promise.reject(new Error('User cancelled')); if (o.productIdentifier === 'c2hell_pack_baltico') return Promise.resolve({ purchaseState: '2' }); return Promise.resolve({ purchaseState: '1' }); },
      restorePurchases: () => Promise.resolve(), getPurchases: () => Promise.resolve({ purchases: owned })
    } } };
  };
  const pg = await page('lang=en&nointro', { store: true, init });
  assert.equal(await pg.evaluate(() => __C2.Store.mode()), 'live');
  const ids = await pg.evaluate(() => window.__calls.products);
  assert.ok(ids.includes('c2hell_full') && ids.some(i => i.indexOf('c2hell_pack_') === 0), 'se consultan completo y packs: ' + ids);
  assert.ok(!ids.some(i => i.indexOf('c2hell_camp_') === 0), 'las campañas gratuitas (Corea) no se consultan como producto: ' + ids);
  await pg.waitForFunction(() => __C2.Store.ent().packs.balcanes);
  assert.ok(await pg.evaluate(() => !!__C2.Store.ent().packs.balcanes), 'al abrir se sincroniza lo ya comprado (pack de los Balcanes)');
  assert.ok(!(await pg.evaluate(() => __C2.Store.theater(5))), 'una compra pendiente (estado 2) no concede');
  assert.equal(await pg.evaluate(() => __C2.Store.buy('c2hell_pack_baltico')), false, 'compra pendiente: no se concede');
  assert.equal(await pg.evaluate(() => __C2.Store.buy('c2hell_pack_iran')), false, 'cancelada: false sin error');
  assert.equal(await pg.evaluate(() => __C2.Store.buy('c2hell_full')), true);
  const o = await pg.evaluate(() => window.__calls.purchase.pop());
  assert.deepEqual([o.productType, o.isConsumable, o.autoAcknowledgePurchases], ['inapp', false, true], 'no consumible y con reconocimiento automático');
  assert.ok(await pg.evaluate(() => __C2.Store.modes()));
  noErrs(pg); await pg.context().close();
});

// ---- guardado ----
const seed = (obj, raw) => ({ init: `try{localStorage.setItem('c2hell.save', ${JSON.stringify(raw !== undefined ? raw : JSON.stringify(obj))})}catch(e){}` });
test('guardado: JSON corrupto no rompe el juego y se aparta en un backup', async () => {
  const pg = await page('lang=en&nointro', { init: "if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('c2hell.save','{{{no es json');}" });
  assert.deepEqual(await pg.evaluate(() => Object.keys(__C2.progress()).includes('stars')), true);
  assert.equal(await pg.evaluate(() => localStorage.getItem('c2hell.save.bak')), '{{{no es json'); noErrs(pg); await pg.context().close();
});
test('guardado: formato antiguo (sin versión) migra, conserva progreso y sanea basura', async () => {
  const old = { stars: { 1: 3, 2: 2 }, cp: 12, up: { budget: 2 }, ach: 'basura', set: { snd: false, diff: 'imposible', ui: 9 }, medals: [1, 2] };
  const pg = await page('lang=en&nointro', { init: "if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('c2hell.save'," + JSON.stringify(JSON.stringify(old)) + ");}" });
  const r = await pg.evaluate(() => { const p = __C2.progress(), raw = JSON.parse(localStorage.getItem('c2hell.save')); return { stars: p.stars, cp: p.cp, up: p.up, ach: p.ach, medals: p.medals, v: raw.v, diff: __C2.SET.diff, ui: __C2.SET.ui, snd: __C2.SET.snd, backup: !!localStorage.getItem('c2hell.save.v1') }; });
  assert.deepEqual(r.stars, { 1: 3, 2: 2 }); assert.equal(r.cp, 12); assert.deepEqual(r.up, { budget: 2 });
  assert.deepEqual(r.ach, {}, 'tipo inválido sustituido'); assert.deepEqual(r.medals, {});
  assert.equal(r.v, 2); assert.equal(r.diff, 'normal'); assert.equal(r.ui, 1); assert.equal(r.snd, false, 'ajuste válido se conserva'); assert.ok(r.backup, 'copia del guardado v1');
  noErrs(pg); await pg.context().close();
});
test('guardado: exportar/importar ida y vuelta; rechaza basura y códigos de versión futura', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(() => { const A = __C2, p = A.progress(); p.stars = { 1: 3 }; p.cp = 7; A.savePut(p); const code = A.exportSave(); localStorage.removeItem('c2hell.save'); const ok = A.importSave(code), q = A.progress();
    const fut = 'C2H1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ v: 99, cp: 1 }))));
    return { ok, stars: q.stars, cp: q.cp, junk: A.importSave('hola'), junk2: A.importSave('C2H1.@@@'), fut: A.importSave(fut), cpAfter: A.progress().cp }; });
  assert.equal(r.ok, true); assert.deepEqual(r.stars, { 1: 3 }); assert.equal(r.cp, 7); assert.equal(r.junk, false); assert.equal(r.junk2, false); assert.equal(r.fut, false); assert.equal(r.cpAfter, 7);
  noErrs(pg); await pg.context().close();
});
test('guardado: sin localStorage el juego arranca igualmente', async () => {
  const pg = await page('lang=en&nointro', { init: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denegado'); } }); } });
  await pg.evaluate(() => { __C2.newGame(1); __C2.startOps(1); for (let i = 0; i < 100; i++) __C2.step(1 / 20); });
  assert.deepEqual(pg.errs.filter(e => !/denegado/.test(e)), []); await pg.context().close();
});

// ---- accesibilidad ----
test('accesibilidad: modo daltónico y escala de interfaz', async () => {
  const pg = await page('lang=en&nointro');
  const r = await pg.evaluate(() => { const A = __C2, d = document.documentElement; A.SET.cb = true; A.SET.ui = 1.3; A.applyA11y(); const on = [d.dataset.cb, d.dataset.ui]; A.SET.cb = false; A.SET.ui = 1; A.applyA11y(); return { on, off: [d.dataset.cb || null, d.dataset.ui] }; });
  assert.deepEqual(r.on, ['1', '1.3']); assert.deepEqual(r.off, [null, '1']);
  // objetivos táctiles de la botonera: ≥ 40 px
  await pg.evaluate(() => { __C2.newGame(1); __C2.startOps(0); });
  const small = await pg.evaluate(() => [...document.querySelectorAll('#dock button, .big')].filter(b => b.offsetParent && (b.getBoundingClientRect().height < 36)).map(b => b.className + ':' + Math.round(b.getBoundingClientRect().height)).slice(0, 5));
  assert.deepEqual(small, [], 'botones demasiado pequeños para tocar'); noErrs(pg); await pg.context().close();
});

test('low vision settings render, apply, and survive reload', async () => {
  const pg = await page('lang=en&nointro');
  const defaults = await pg.evaluate(() => ({ contrast: __C2.SET.contrast, density: __C2.SET.infoDensity, choices: __C2.SET.choiceMode, target: __C2.SET.targetAssist, resupply: __C2.SET.autoResupply }));
  assert.equal(defaults.contrast, 'off', 'contrast uses an explicit level');
  assert.equal(defaults.density, 'focused'); assert.equal(defaults.choices, 'all');
  assert.equal(defaults.target, 'standard'); assert.equal(defaults.resupply, 'off');
  await pg.evaluate(() => __C2.showSettings()); await pg.click('[data-a=access]');
  for (const label of ['Contrast level', 'Information shown', 'Choices shown', 'Target help', 'Automatic resupply', 'Apply low vision preset']) {
    assert.ok((await pg.locator('#overlay').innerText()).includes(label), 'accessibility settings include ' + label);
  }
  await pg.click('[data-a=vision-preset]');
  const preset = await pg.evaluate(() => ({ contrast: __C2.SET.contrast, density: __C2.SET.infoDensity, choices: __C2.SET.choiceMode, target: __C2.SET.targetAssist, resupply: __C2.SET.autoResupply, ui: __C2.SET.ui, scale: __C2.SET.scale, reduced: __C2.SET.reduceMotion, captions: __C2.SET.captions }));
  assert.deepEqual(preset, { contrast: 'extreme', density: 'focused', choices: 'essential', target: 'extra', resupply: 'low', ui: 1.3, scale: 1.25, reduced: true, captions: true });
  assert.equal(await pg.evaluate(() => document.documentElement.dataset.contrast), 'extreme');
  await pg.reload(); await pg.waitForFunction(() => window.__C2 && __C2.SET);
  assert.equal(await pg.evaluate(() => __C2.SET.autoResupply), 'low');
  await pg.evaluate(() => { const save = JSON.parse(localStorage.getItem('c2hell.save')); save.set.contrast = true; localStorage.setItem('c2hell.save', JSON.stringify(save)); location.reload(); });
  await pg.waitForFunction(() => window.__C2 && __C2.SET.contrast === 'high');
  noErrs(pg); await pg.context().close();
});

test('low vision contrast and focused information reach the game screen', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(() => { const A = __C2; A.SET.contrast = 'extreme'; A.SET.infoDensity = 'focused'; A.applyA11y(); A.newGame(1); A.startOps(0); });
  assert.equal(await pg.evaluate(() => document.documentElement.dataset.contrast), 'extreme');
  assert.equal(await pg.evaluate(() => document.documentElement.dataset.infoDensity), 'focused');
  assert.notEqual(await pg.locator('#log').evaluate(el => getComputedStyle(el).display), 'none');
  const logs = await pg.locator('#log>div').evaluateAll(nodes => nodes.map(el => ({ alert: el.classList.contains('bad') || el.classList.contains('warn'), display: getComputedStyle(el).display })));
  assert.ok(logs.filter(x => !x.alert).every(x => x.display === 'none'), 'focused view removes routine log noise');
  assert.ok(logs.filter(x => x.alert).every(x => x.display !== 'none'), 'focused view keeps alert messages');
  assert.notEqual(await pg.locator('#phase').evaluate(el => getComputedStyle(el).display), 'none');
  noErrs(pg); await pg.context().close();
});

test('low vision gameplay assistance simplifies choices, widens targeting and resupplies in operations', async () => {
  const pg = await page('lang=en&nointro');
  const choices = await pg.evaluate(() => {
    const A = __C2; A.newGame(3); A.SET.choiceMode = 'essential'; A.buildDock();
    const ids = [...document.querySelectorAll('#cards .card[data-id]')].map(el => el.dataset.id);
    const escape = document.querySelector('#cards .choice-toggle');
    const escapeIsVisibleFirst = document.querySelector('#cards').firstElementChild === escape && escape.getBoundingClientRect().left >= document.querySelector('#cards').getBoundingClientRect().left;
    escape.click();
    return { ids, escapeIsVisibleFirst, restored: A.SET.choiceMode, all: document.querySelectorAll('#cards .card[data-id]').length };
  });
  assert.deepEqual(choices.ids, ['gun', 'shorad', 'mrad']); assert.equal(choices.escapeIsVisibleFirst, true); assert.equal(choices.restored, 'all'); assert.ok(choices.all > 3);
  const targeting = await pg.evaluate(() => {
    const A = __C2; A.SET.targetAssist = 'standard';
    const t = A.G.threats.find(q => q.alive && q.tracked) || { alive: true, tracked: true, kind: 'drone', x: 450, y: 450 };
    if (!A.G.threats.includes(t)) A.G.threats.push(t);
    const x = t.x * A.view.s + A.view.ox, y = t.y * A.view.s + A.view.oy;
    const D = A.SAM.gun, standard = A.pickTargetFor(D, x + 60, y);
    A.SET.targetAssist = 'extra'; const extra = A.pickTargetFor(D, x + 60, y);
    return { standard: !!standard, extra: !!extra };
  });
  assert.deepEqual(targeting, { standard: false, extra: true });
  const restock = await pg.evaluate(() => {
    const A = __C2; A.SET.autoResupply = 'low';
    const u = { def: A.SAM.gun, ammo: 20, max: 90, low: true }; A.G.units.push(u); A.G.credits = 500;
    A.G.phase = 'prep'; A.autoResupplyTick(); const prepAmmo = u.ammo;
    A.G.phase = 'ops'; A.autoResupplyTick();
    return { prepAmmo, ammo: u.ammo, credits: A.G.credits };
  });
  assert.equal(restock.prepAmmo, 20, 'automatic restock only runs during operations'); assert.equal(restock.ammo, 90); assert.ok(restock.credits < 500);
  noErrs(pg); await pg.context().close();
});

// ---- intro ----
test('intro: se muestra con ?intro y desaparece al saltarla; no aparece con ?nointro', async () => {
  let pg = await page('lang=en&intro');
  assert.ok(await pg.evaluate(() => !!document.getElementById('intro')), 'overlay de intro presente');
  await pg.mouse.click(200, 400); await pg.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 8000 }); noErrs(pg); await pg.context().close();
  pg = await page('lang=en&nointro'); assert.ok(await pg.evaluate(() => !document.getElementById('intro'))); await pg.context().close();
});

// ---- PWA / offline ----
test('PWA: el service worker precachea y la app arranca sin red', async () => {
  const pg = await page('lang=en&nointro');
  await pg.evaluate(() => navigator.serviceWorker.ready); await pg.waitForTimeout(1500);
  const keys = await pg.evaluate(() => caches.keys()); assert.ok(keys.some(k => /^c2hell-/.test(k)), 'caché c2hell-* creada: ' + keys);
  await pg.context().setOffline(true); await pg.reload(); await pg.waitForFunction(() => window.__C2 && window.__C2.SET, null, { timeout: 10000 });
  assert.ok(await pg.evaluate(() => { __C2.newGame(1); return !!__C2.G; }), 'juega offline'); await pg.context().close();
});

/* ---- Audio: ambiente de la sala y transiciones de la música ---- */
const ambPlay = pg => pg.evaluate(() => { __C2.newGame(1); document.querySelector('#overlay').classList.add('hidden'); __C2.SND.init(); });
const ambGain = (pg, on) => pg.waitForFunction(on => { const g = __C2.SND.ambGain; return g && (on ? g.gain.value > .1 : g.gain.value < .005); }, on, { timeout: 10000 });
test('audio: el botón ♪ calla y reanuda el ambiente', async () => {
  const pg = await page('lang=en&unlock&nointro'); await ambPlay(pg); await ambGain(pg, true);
  await pg.evaluate(() => document.querySelector('#btn-snd').click()); await ambGain(pg, false);
  await pg.evaluate(() => document.querySelector('#btn-snd').click()); await ambGain(pg, true);
  noErrs(pg); await pg.context().close();
});
test('audio: el ambiente tiene su propio ajuste, separado de la música', async () => {
  const pg = await page('lang=en&unlock&nointro'); await ambPlay(pg); await ambGain(pg, true);
  await pg.evaluate(() => { __C2.showSettings(); document.querySelector('#overlay [data-k=amb]').click(); }); await ambGain(pg, false);
  assert.equal(await pg.evaluate(() => __C2.SND.musicOn), true);
  await pg.evaluate(() => { document.querySelector('#overlay [data-k=amb]').click(); document.querySelector('#overlay [data-k=music]').click(); }); await ambGain(pg, true);
  noErrs(pg); await pg.context().close();
});
test('audio: el ambiente no suena en la demo del menú', async () => {
  const pg = await page('lang=en&unlock&nointro');
  await pg.evaluate(() => __C2.SND.init()); await pg.waitForTimeout(1500);
  assert.equal(await pg.evaluate(() => { const g = __C2.SND.ambGain; return !!g && g.gain.value > .005; }), false);
  await ambPlay(pg); await ambGain(pg, true);
  noErrs(pg); await pg.context().close();
});
test('audio: si el ambiente no carga, un gesto posterior lo reintenta', async () => {
  const pg = await page('lang=en&unlock&nointro');
  await pg.evaluate(() => { const f = window.fetch; window.__fail = 0; window.fetch = (u, ...r) => /cic-/.test(String(u)) && !window.__ok ? (window.__fail++, Promise.reject(new Error('x'))) : f(u, ...r); });
  await ambPlay(pg); await pg.waitForFunction(() => window.__fail === 1, null, { timeout: 5000 });
  await pg.evaluate(() => { window.__ok = true; __C2.SND.ambRetry = 0; }); await pg.keyboard.press('Shift'); await ambGain(pg, true);
  noErrs(pg); await pg.context().close();
});
test('audio: la intensidad solo cambia a principio de compás y baja con retardo', async () => {
  const pg = await page('lang=en&unlock&nointro');
  const r = await pg.evaluate(() => {
    const S = __C2.SND, m = S.mus = { step: 5, next: 0, lvl: 0 }, o = {};
    S.setMusic(3); S.musicBar(100); o.mid = m.lvl; m.step = 16; S.musicBar(100); o.up = m.lvl;
    S.setMusic(1); m.step = 32; S.musicBar(101); o.early = m.lvl;       // empieza a contar la bajada
    S.setMusic(3); m.step = 48; S.musicBar(103); S.setMusic(1); m.step = 64; S.musicBar(105); o.reset = m.lvl;   // un repunte reinicia la cuenta
    m.step = 80; S.musicBar(109); o.down = m.lvl; S.mus = null; return o;
  });
  assert.deepEqual(r, { mid: 0, up: 3, early: 3, reset: 3, down: 1 });
  noErrs(pg); await pg.context().close();
});
test('audio: un gesto reanuda el contexto «interrupted» de iOS', async () => {
  const pg = await page('lang=en&unlock&nointro');
  const n = await pg.evaluate(() => { const S = __C2.SND; S.init(); let n = 0; Object.defineProperty(S.ac, 'state', { configurable: true, get: () => 'interrupted' }); S.ac.resume = () => { n++; return Promise.resolve(); }; S.init(); return n; });
  assert.equal(n, 1); noErrs(pg); await pg.context().close();
});
const theme = (pg, n) => pg.waitForFunction(n => __C2.SND.trk.cur === n, n, { timeout: 15000 });
const goHist = (pg, camp) => pg.evaluate(c => { __C2.newGame(1, c ? { mode: 'hist', camp: c, m: 1 } : undefined); document.querySelector('#overlay').classList.add('hidden'); __C2.SND.init(); }, camp);
test('audio: cada campaña tiene su tema de planificación', async () => {
  const pg = await page('lang=en&unlock&nointro');
  for (const [c, n] of [[null, 'main_planning'], ['korea', 'arirang'], ['iberia_spain', 'leyenda_slow'], ['iberia_england', 'purcell']]) { await goHist(pg, c); await theme(pg, n); }
  noErrs(pg); await pg.context().close();
});
test('audio: en operación suena el tema de combate y al pausar tarda en volver', async () => {
  const pg = await page('lang=en&unlock&nointro'); await goHist(pg, null); await theme(pg, 'main_planning');
  await pg.evaluate(() => { __C2.startOps(1); document.querySelector('#overlay').classList.add('hidden'); }); await theme(pg, 'main_operation');
  await pg.evaluate(() => __C2.setSpeed(0)); await pg.waitForTimeout(3000);
  assert.equal(await pg.evaluate(() => __C2.SND.trk.cur), 'main_operation'); await theme(pg, 'main_planning');
  noErrs(pg); await pg.context().close();
});
test('audio: ♪ y el ajuste Música callan el tema', async () => {
  const pg = await page('lang=en&unlock&nointro'); await goHist(pg, null); await theme(pg, 'main_planning');
  for (const s of ['#btn-snd', '#btn-snd']) { await pg.evaluate(s => document.querySelector(s).click(), s); }
  await theme(pg, 'main_planning'); await pg.evaluate(() => document.querySelector('#btn-snd').click()); await theme(pg, null);
  await pg.evaluate(() => { document.querySelector('#btn-snd').click(); }); await theme(pg, 'main_planning');
  await pg.evaluate(() => { __C2.SET.music = false; __C2.applyA11y(); }); await theme(pg, null);
  noErrs(pg); await pg.context().close();
});
test('audio: menú principal y editor tienen su tema; los bucles usan su margen', async () => {
  const pg = await page('lang=en&unlock&nointro');
  await pg.evaluate(() => { __C2.SND.init(); __C2.showMenu(); }); await theme(pg, 'title_theme');
  assert.deepEqual(await pg.evaluate(() => { const s = __C2.SND.trk.src; return [s.loopStart, +s.loopEnd.toFixed(2)]; }), [1, 1 + 66.88]);
  await pg.evaluate(() => __C2.showEditor()); await theme(pg, 'editor_ambient');
  await goHist(pg, null); await theme(pg, 'main_planning');
  noErrs(pg); await pg.context().close();
});
test('audio: la ráfaga de victoria o derrota calla el tema y luego vuelve', async () => {
  const pg = await page('lang=en&unlock&nointro'); await goHist(pg, null); await theme(pg, 'main_planning');
  await pg.waitForFunction(() => __C2.SND.stb && __C2.SND.stb.defeat && __C2.SND.stb.victory, null, { timeout: 15000 });
  await pg.evaluate(() => { __C2.SND.lose(); __C2.SND.themeSync(); }); await theme(pg, null);
  assert.ok(await pg.evaluate(() => !!__C2.SND.stSrc));
  await pg.evaluate(() => { __C2.SND.stingStop(); __C2.SND.themeSync(); }); await theme(pg, 'main_planning');
  noErrs(pg); await pg.context().close();
});
test('audio: si los temas no cargan suena la música propia', async () => {
  const pg = await page('lang=en&unlock&nointro');
  await pg.evaluate(() => { const f = window.fetch; window.fetch = (u, ...r) => /themes\//.test(String(u)) ? Promise.reject(new Error('x')) : f(u, ...r); });
  await goHist(pg, 'korea'); await pg.waitForFunction(() => __C2.SND.mus.step > 4, null, { timeout: 15000 });
  await pg.evaluate(() => { __C2.SND.trk.cur === null || (() => { throw new Error('tema'); })(); });
  noErrs(pg); await pg.context().close();
});
test('audio: con un tema sonando la música propia calla', async () => {
  const pg = await page('lang=en&unlock&nointro'); await goHist(pg, null); await theme(pg, 'main_planning');
  const s = await pg.evaluate(() => __C2.SND.mus.step); await pg.waitForTimeout(1500);
  assert.equal(await pg.evaluate(() => __C2.SND.mus.step), s);
  noErrs(pg); await pg.context().close();
});
test('audio: en situación crítica suena el tema crítico (principal), Marte (inglesa) o el de combate (las demás)', async () => {
  const pg = await page('lang=en&unlock&nointro');
  const crit = () => pg.evaluate(() => { __C2.startOps(1); document.querySelector('#overlay').classList.add('hidden'); for (const a of __C2.G.assets) a.hp = a.maxhp * .4; __C2.G.threats.push({ alive: true, get x() { return 0; } }); const l = __C2.musicLevel(); __C2.SND.themeSync(); const c = __C2.SND.trk.cur; __C2.G.threats.pop(); return [l, c]; });
  await goHist(pg, null); await theme(pg, 'main_planning'); assert.deepEqual(await crit(), [3, 'main_critical']);
  await goHist(pg, 'korea'); await theme(pg, 'arirang'); assert.deepEqual(await crit(), [3, 'tragic']);
  await goHist(pg, 'iberia_spain'); await theme(pg, 'leyenda_slow'); assert.deepEqual(await crit(), [3, 'leyenda']);
  await goHist(pg, 'iberia_england'); await theme(pg, 'purcell'); assert.deepEqual(await crit(), [3, 'mars']);
  noErrs(pg); await pg.context().close();
});
