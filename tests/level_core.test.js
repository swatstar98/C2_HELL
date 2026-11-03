// Modelo de nivel, validación y código para compartir (level_core.js).
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../level_core.js');

function base(over) {
  return Object.assign({
    v: 1, name: 'Test', brief: '', author: '', basedOn: '',
    view: [40, -3.7, 10], wx: 'clear', sides: { es: 'f', fr: 'h' },
    as: [['capital', 40, -3.7], ['airbase', 41, -2]], sites: [[42, -1]],
    goal: { t: 'survive' },
    waves: [{ t: 10, d: 4, x: 0, c: 0, b: 0, s: -1, st: 0 }],
    cr: 600, inc: 5, def: ['gun', 'radar'], fleet: { f16: 2, f15e: 0, e2: 0, ah64: 0, tanker: 0, mq9: 0 }
  }, over || {});
}

test('validate clamps and drops junk', () => {
  const raw = base({ cr: 99999, extra: 1, name: 'a\u0000b'.repeat(50) });
  raw.waves[0].d = -5;
  const lv = L.validateLevel(raw);
  assert.equal(lv.cr, 3000);
  assert.equal(lv.waves[0].d, 0);
  assert.ok(!('extra' in lv));
  assert.equal(lv.name.length, 40);
  // eslint-disable-next-line no-control-regex
  assert.ok(!/[\u0000-\u001f\u007f]/.test(lv.name));
});

test('validate rejects unusable', () => {
  assert.equal(L.validateLevel(base({ as: [['airbase', 41, -2]] })), null);
  assert.equal(L.validateLevel(base({ sites: [] })), null);
  assert.equal(L.validateLevel(base({ waves: [] })), null);
  assert.equal(L.validateLevel(base({ name: '' })), null);
  assert.equal(L.validateLevel(null), null);
  assert.equal(L.validateLevel('x'), null);
});

test('validate repairs goal', () => {
  assert.deepEqual(L.validateLevel(base({ goal: { t: 'keep', a: 9, min: 50 } })).goal, { t: 'survive' });
  assert.deepEqual(L.validateLevel(base({ goal: { t: 'keep', a: 1, min: 500 } })).goal, { t: 'keep', a: 1, min: 100 });
  const s = base({ goal: { t: 'strike', n: 9 }, sites: [[42, -1], [43, -1]] });
  assert.equal(L.validateLevel(s).goal.n, 2);
  assert.equal(L.validateLevel(base({ goal: { t: 'ace', n: 99 } })).goal.n, 40);
  assert.deepEqual(L.validateLevel(base({ goal: { t: 'bogus' } })).goal, { t: 'survive' });
});

test('validate resets out-of-range wave site', () => {
  const w = (t, s) => ({ t, d: 1, x: 0, c: 0, b: 0, s, st: 0 });
  const lv = L.validateLevel(base({ waves: [w(10, 5), w(11, -7), w(12, 0)] }));
  assert.deepEqual(lv.waves.map(x => x.s), [-1, -1, 0]);
});

test('waves sorted and capped', () => {
  const waves = [];
  for (let i = 0; i < 40; i++) waves.push({ t: (i * 37) % 600, d: 1, x: 0, c: 0, b: 0, s: -1, st: 0 });
  const lv = L.validateLevel(base({ waves }));
  assert.equal(lv.waves.length, 30);
  for (let i = 1; i < lv.waves.length; i++) assert.ok(lv.waves[i].t >= lv.waves[i - 1].t);
});

test('blankLevel is not yet valid but has defaults', () => {
  const b = L.blankLevel();
  assert.equal(L.validateLevel(b), null);
  assert.equal(b.waves.length, 3);
  assert.deepEqual(b.waves.map(w => w.t), [10, 60, 110]);
  assert.deepEqual(b.waves.map(w => w.d), [4, 6, 8]);
  assert.equal(b.cr, 600);
  assert.equal(b.fleet.f16, 2);
  assert.ok(L.LIMITS.maxWaves === 30 && L.LIMITS.name === 40);
});

test('round trip', async () => {
  const lv = base();
  const code = await L.encodeLevel(lv);
  assert.ok(code.startsWith('C2L1.'));
  const r = await L.decodeLevel(code);
  assert.equal(r.ok, true);
  assert.deepEqual(r.level, L.validateLevel(lv));
});

test('typical code under 1000 chars', async () => {
  const waves = [];
  for (let i = 0; i < 12; i++) waves.push({ t: 10 + i * 40, d: 3 + i, x: i % 3, c: i % 4, b: i % 2, s: i % 3, st: i % 2 });
  const lv = base({
    name: 'Operacion Tormenta', brief: 'Defiende la costa durante la noche.', author: 'Robert',
    as: [['capital', 40, -3.7], ['airbase', 41, -2], ['port', 39, 0]],
    sites: [[42, -1], [43, 1], [44, 2]], waves,
    sides: { es: 'f', fr: 'h', pt: 'f', it: 'h', de: 'f', gb: 'h' }
  });
  const code = await L.encodeLevel(lv);
  assert.ok(code.length < 1000, 'len ' + code.length);
});

test('decode tolerates surrounding text', async () => {
  const code = await L.encodeLevel(base());
  const r = await L.decodeLevel('look: ' + code + ' \u{1F44D}');
  assert.equal(r.ok, true);
});

test('decode rejects newer', async () => {
  const code = await L.encodeLevel(base({ v: 2 }));
  assert.deepEqual(await L.decodeLevel(code), { ok: false, err: 'newer' });
});

test('decode rejects truncated / garbage', async () => {
  const code = await L.encodeLevel(base());
  for (const t of [code.slice(0, -10), 'C2L1.!!!', '', null]) assert.deepEqual(await L.decodeLevel(t), { ok: false, err: 'bad' });
});

test('hash ignores key order', () => {
  const a = base();
  const b = {};
  for (const k of Object.keys(a).reverse()) b[k] = a[k];
  assert.equal(L.hashLevel(a), L.hashLevel(b));
  assert.notEqual(L.hashLevel(a), L.hashLevel(base({ cr: 700 })));
});

test('sides keep real country ids', () => {
  const lv = L.validateLevel(base({ sides: { 'x-ashmore-and-cartier-is': 'h', '840': 'f', 'xx': 'f', 'es': 'f' } }));
  assert.deepEqual(lv.sides, { 'x-ashmore-and-cartier-is': 'h', '840': 'f' });
});

test('decode rejects decompression bombs and oversized codes', async () => {
  const zlib = require('node:zlib');
  const bomb = 'C2L1.' + zlib.deflateRawSync(Buffer.from(JSON.stringify({ v: 1, name: 'x'.repeat(1 << 20) }))).toString('base64url');
  assert.ok(bomb.length < L.LIMITS.maxCode);
  assert.deepEqual(await L.decodeLevel(bomb), { ok: false, err: 'bad' });
  assert.deepEqual(await L.decodeLevel('C2L1.' + 'A'.repeat(L.LIMITS.maxCode)), { ok: false, err: 'bad' });
});

// ---- Teatro a partir del mapa mundial (fixture mínima) ----
const sq = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const WORLD = { v: 1, c: [
  { id: '001', b: [-6, 38, -3, 42], r: [sq(-6, 38, -3, 42)] },
  { id: '002', b: [-3, 38, 0, 42], r: [sq(-3, 38, 0, 42)] },
  { id: '003', b: [100, -10, 110, 0], r: [sq(100, -10, 110, 0)] },
  { id: '004', b: [-180, 44, 180, 50], r: [sq(-180, 44, 180, 50)] }, // antimeridiano: bbox global
  { id: '005', b: [-5, 39, -4, 40], r: [sq(-5, 39, -4, 40)] }        // enclave dentro de 001
] };
const lvl = over => Object.assign(L.blankLevel(), { view: [40, -3, 6] }, over);

test('MIN_H: safe frame inside every allowed height; hasWater only looks there', () => {
  assert.equal(L.MIN_H, 1100);
  for (const v of [[40, -3, 6], [60, 20, 14], [-30, 150, 3]]) {
    const a = L.frameBox(v, L.MIN_H), b = L.frameBox(v, 1800);
    assert.ok(a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3], 'contenido: ' + v);
  }
  // Tierra que cubre la banda segura de [40, 0, 6] (±2,53° de latitud) pero no la de REF_H (±3,45°): el mar de los bordes no cuenta
  const land = (y0, y1) => ({ v: 1, c: [{ id: '010', b: [-10, y0, 10, y1], r: [sq(-10, y0, 10, y1)] }] });
  assert.equal(L.hasWater(L.worldTheater({ view: [40, 0, 6], sides: {} }, land(37.4, 42.6), 1500)), false);
  assert.equal(L.hasWater(L.worldTheater({ view: [40, 0, 6], sides: {} }, land(38.5, 41.5), 1500)), true);
});

test('theater keeps only nearby countries', () => {
  const ids = L.worldTheater(lvl(), WORLD, 1500).countries.map(c => c.n);
  assert.ok(ids.includes('001') && ids.includes('002'));
  assert.ok(!ids.includes('003'));
  assert.ok(ids.includes('004')); // bbox global se conserva
});

test('sides default neutral', () => {
  const T = L.worldTheater(lvl({ sides: { '001': 'f' } }), WORLD, 1500);
  assert.equal(L.pointSide(T, 41.5, -5.5), 'f');
  assert.equal(L.pointSide(T, 41.5, -1), 'n');
});

test('no names in theater', () => {
  const T = L.worldTheater(lvl(), WORLD, 1500);
  assert.ok(T.countries.every(c => c.es === ''));
  assert.equal(T.id, 'user'); assert.equal(T.real, false); assert.deepEqual(T.sites, []);
});

test('theater assets map from level.as', () => {
  const T = L.worldTheater(lvl({ as: [['capital', 40, -4], ['port', 41, -1]] }), WORLD, 1500);
  assert.deepEqual(T.assets[1], { id: 'a1', name: 'ue.as.port', type: 'port', lat: 41, lon: -1, owner: null });
});

test('pointSide / isCoast / hasWater', () => {
  const T = L.worldTheater(lvl(), WORLD, 1500);
  assert.equal(L.isCoast(T, 40, -0.05), true);   // costa este de 002
  assert.equal(L.isCoast(T, 41, -4.5), false);   // interior de 001
  assert.equal(L.pointSide(T, 41, 5), null);     // mar
  assert.equal(L.hasWater(T), true);
});

test('pointSide picks the smallest country (enclave)', () => {
  const T = L.worldTheater(lvl({ sides: { '005': 'h', '001': 'f' } }), WORLD, 1500);
  assert.equal(L.pointSide(T, 39.5, -4.5), 'h');
  assert.equal(L.pointSide(T, 41, -5), 'f');
});

test('countryAt: world or theater, smallest country wins, null on water', () => {
  assert.equal(L.countryAt(WORLD, 41, -5), '001');
  assert.equal(L.countryAt(WORLD, 39.5, -4.5), '005');   // enclave tocable
  assert.equal(L.countryAt(WORLD, 41, 5), null);
  assert.equal(L.countryAt(L.worldTheater(lvl(), WORLD, 1500), 39.5, -4.5), '005');
});

test('countryAt / pointSide across the antimeridian', () => {
  const W = { v: 1, c: [{ id: '006', b: [-180, 60, 180, 65], r: [[[175, 60], [-175, 60], [-175, 65], [175, 65]]] }] };
  assert.equal(L.countryAt(W, 62, 178), '006');
  assert.equal(L.countryAt(W, 62, -178), '006');
  assert.equal(L.countryAt(W, 62, 0), null, 'el anillo no cruza todo el mapa');
  const T = L.worldTheater(Object.assign(L.blankLevel(), { view: [62, 170, 10], sides: { '006': 'h' } }), W, 1500);
  assert.equal(L.pointSide(T, 62, 178), 'h'); assert.equal(L.pointSide(T, 62, 100), null);
});

test('sidesInFrame counts only countries inside the frame', () => {
  assert.deepEqual(L.sidesInFrame(lvl({ sides: { '001': 'f', '003': 'h', '004': 'h' } }), WORLD, 1500), { f: 1, h: 0 });
  assert.deepEqual(L.sidesInFrame(lvl({ sides: { '001': 'f', '002': 'h', '005': 'h' } }), WORLD, 1500), { f: 1, h: 2 });
  assert.deepEqual(L.frameBox([40, -3, 6], 1500).map(x => Math.round(x * 100) / 100), [-6, 36.55, 0, 43.45]);
});

test('theater at frame limits has finite coordinates', () => {
  const v = L.clampView([89, 179, 20]);
  assert.equal(v[2], 14);
  assert.ok(v[0] <= 72 && v[0] >= -72 && v[1] + 7 <= 180);
  const T = L.worldTheater(lvl({ view: v }), WORLD, 1500);
  assert.ok(isFinite(T.kx) && isFinite(T.ky) && isFinite(T.latC) && isFinite(T.lonC));
  for (const c of T.countries) for (const r of c.r) for (const p of r) {
    assert.ok(isFinite(500 + (p[0] - T.lonC) * T.kx) && isFinite(750 - (p[1] - T.latC) * T.ky));
  }
  const lo = L.clampView([-89, -179, 1]);
  assert.equal(lo[2], 3); assert.ok(lo[0] >= -72 && lo[1] - 1.5 >= -180);
});

// ---- Almacenamiento local de niveles ----
function memStore(over) {
  const m = {};
  return Object.assign({
    getItem: k => (k in m ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
    removeItem: k => { delete m[k]; }
  }, over || {});
}

test('store: mine vs recv', () => {
  const s = L.makeStore(memStore());
  assert.equal(s.put({ key: 'a', origin: 'mine', level: base(), wonHash: null, best: null }), true);
  const r = s.importLevel(base({ name: 'Otro' }));
  assert.equal(r.origin, 'recv');
  const l = s.list();
  assert.equal(l.mine.length, 1);
  assert.equal(l.recv.length, 1);
  assert.equal(l.mine[0].key, 'a');
});

test('store: editing locks sharing', () => {
  const s = L.makeStore(memStore());
  s.put({ key: 'k', origin: 'mine', level: base(), wonHash: null, best: null });
  assert.equal(s.canShare(s.get('k')), false);
  s.markWon('k');
  assert.equal(s.canShare(s.get('k')), true);
  const rec = s.get('k');
  rec.level.waves[0].d += 1;
  s.put(rec);
  assert.equal(s.canShare(s.get('k')), false);
});

test('store: received share as-is', () => {
  const s = L.makeStore(memStore());
  const r = s.importLevel(base());
  assert.equal(s.canShare(s.get(r.key)), true);
});

test('store: editCopy credits author', () => {
  const s = L.makeStore(memStore());
  const r = s.importLevel(base({ author: 'Ana' }));
  s.markWon(r.key);
  const c = s.editCopy(r.key, 'Beto');
  assert.notEqual(c.key, r.key);
  assert.equal(c.origin, 'mine');
  assert.equal(c.wonHash, null);
  assert.equal(c.level.basedOn, 'Ana');
  assert.equal(c.level.author, 'Beto');
  assert.equal(s.list().mine.length, 1);
  assert.equal(s.list().recv.length, 1);
});

test('store: import dedupes', () => {
  const s = L.makeStore(memStore());
  const a = s.importLevel(base());
  const b = s.importLevel(base());
  assert.equal(a.key, b.key);
  assert.equal(s.list().recv.length, 1);
});

test('store: duplicate, remove, recordBest', () => {
  const s = L.makeStore(memStore());
  s.put({ key: 'k', origin: 'mine', level: base(), wonHash: null, best: null });
  const d = s.duplicate('k');
  assert.notEqual(d.key, 'k');
  assert.equal(s.list().mine.length, 2);
  s.recordBest('k', { win: false, score: 10, t: 50 });
  s.recordBest('k', { win: true, score: 5, t: 70 });
  assert.equal(s.get('k').best.win, true);
  s.recordBest('k', { win: false, score: 999, t: 10 });
  assert.equal(s.get('k').best.win, true);
  s.remove('k');
  assert.equal(s.get('k'), null);
});

test('store: 100 record cap', () => {
  const s = L.makeStore(memStore());
  for (let i = 0; i < 100; i++) assert.equal(s.put({ key: 'k' + i, origin: 'mine', level: base(), best: null }), true);
  assert.equal(s.put({ key: 'extra', origin: 'mine', level: base(), best: null }), false);
  assert.equal(s.put({ key: 'k5', origin: 'mine', level: base(), best: null }), true);
});

test('store survives throwing storage', () => {
  const s = L.makeStore(memStore({ setItem() { throw new Error('quota'); } }));
  assert.equal(s.put({ key: 'a', origin: 'mine', level: base() }), false);
  const t = L.makeStore(memStore({ getItem() { throw new Error('x'); } }));
  assert.deepEqual(t.list(), { mine: [], recv: [] });
  const n = L.makeStore(null);
  assert.deepEqual(n.list(), { mine: [], recv: [] });
});

test('store: default localStorage getter throwing', () => {
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('SecurityError'); }, configurable: true });
  try {
    let s;
    assert.doesNotThrow(() => { s = L.makeStore(); });
    assert.deepEqual(s.list(), { mine: [], recv: [] });
    assert.equal(typeof s.put({ key: 'a', origin: 'mine', level: base() }), 'boolean');
  } finally { delete globalThis.localStorage; }
});

test('store: corrupt storage', () => {
  const st = memStore();
  st.setItem('c2hell.levels', '{');
  const s = L.makeStore(st);
  assert.deepEqual(s.list(), { mine: [], recv: [] });
  st.setItem('c2hell.levels', '{"v":1,"recs":"x"}');
  assert.deepEqual(s.list(), { mine: [], recv: [] });
});

// ---- Revisión final ----
test('validateLevel is idempotent (code-point slice, then trim); newlines become spaces', () => {
  const e = '\u{1F680}';
  const cases = [
    base({ name: 'x'.repeat(39) + e + 'tail', brief: 'line1\nline2', author: ' Ana  ' }),
    base({ name: 'y'.repeat(38) + ' ' + e, brief: 'a\r\nb\tc', author: 'z'.repeat(19) + ' q' }),
    base({ name: 'w'.repeat(39) + ' w', brief: ' \n lead', basedOn: 'v'.repeat(39) + e + e })
  ];
  for (const raw of cases) {
    const a = L.validateLevel(raw), b = L.validateLevel(a);
    assert.deepEqual(b, a);
    assert.equal(L.hashLevel(b), L.hashLevel(a));
    assert.ok(Array.from(a.name).length <= 40 && a.name === a.name.trim());
  }
  assert.equal(L.validateLevel(cases[0]).name, 'x'.repeat(39) + e, 'el emoji entero en el límite');
  assert.equal(L.validateLevel(cases[0]).brief, 'line1 line2');
  assert.equal(L.validateLevel(cases[1]).brief, 'a b c');
  assert.equal(L.validateLevel(cases[0]).author, 'Ana');
});

test('decode reports newer prefix before decoding', async () => {
  assert.deepEqual(await L.decodeLevel('C2L2.AAAA'), { ok: false, err: 'newer' });
  assert.deepEqual(await L.decodeLevel('see C2L17.zz_- here'), { ok: false, err: 'newer' });
  assert.deepEqual(await L.decodeLevel('C2L0.AAAA'), { ok: false, err: 'bad' });
  assert.equal((await L.decodeLevel(await L.encodeLevel(base()))).ok, true);
});

test('missing CompressionStream / deflate-raw fails cleanly as unsupported', async () => {
  const code = await L.encodeLevel(base());
  const CS = globalThis.CompressionStream, DS = globalThis.DecompressionStream;
  try {
    delete globalThis.CompressionStream; delete globalThis.DecompressionStream;
    assert.deepEqual(await L.decodeLevel(code), { ok: false, err: 'unsupported' });
    await assert.rejects(L.encodeLevel(base()), e => e.err === 'unsupported');
    globalThis.CompressionStream = class { constructor(f) { if (f === 'deflate-raw') throw new TypeError('fmt'); } };
    globalThis.DecompressionStream = class { constructor(f) { if (f === 'deflate-raw') throw new TypeError('fmt'); } };
    assert.deepEqual(await L.decodeLevel(code), { ok: false, err: 'unsupported' });
    await assert.rejects(L.encodeLevel(base()), e => e.err === 'unsupported');
  } finally { globalThis.CompressionStream = CS; globalThis.DecompressionStream = DS; }
  assert.equal((await L.decodeLevel(code)).ok, true);
});

test('store: unreadable or newer data is read-only (never overwritten)', () => {
  for (const raw of ['{', '{"v":2,"recs":[]}', '{"v":1,"recs":"x"}', '[1]']) {
    const st = memStore(); st.setItem('c2hell.levels', raw);
    const s = L.makeStore(st);
    assert.deepEqual(s.list(), { mine: [], recv: [] });
    assert.equal(s.put({ key: 'a', origin: 'mine', level: base(), wonHash: null, best: null }), false);
    assert.equal(s.importLevel(base()), null);
    assert.equal(s.remove('a'), false);
    assert.equal(st.getItem('c2hell.levels'), raw, 'intacto: ' + raw);
  }
  const ok = L.makeStore(memStore());
  assert.equal(ok.put({ key: 'a', origin: 'mine', level: base(), wonHash: null, best: null }), true);
  assert.equal(ok.remove('a'), true);
});

// Mapa mundial real: ningún anillo del teatro cruza el mapa (Rusia a ~69° y ~65° N, Fiyi a ~16,5° S)
test('theater rings never jump across the antimeridian (real world map)', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'maps_world.js'), 'utf8'), ctx);
  const W = ctx.window.C2_WORLD;
  const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const onLand = (T, lat, lon) => T.countries.some(c => c.r.some(r => inPoly(r, lon, lat)));   // como onLand del juego (anillos tal cual)
  for (const v of [[67, 25, 10], [67, -150, 10], [-17, 30, 10], [65, 175, 10], [-17, 178, 6], [66, -172, 6]]) {
    const T = L.worldTheater({ view: v, sides: {} }, W, 1500);
    for (const c of T.countries) for (const r of c.r) for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      assert.ok(Math.abs(p[0] - q[0]) <= 180, 'arista de ' + c.n + ' en ' + v);
    }
  }
  const T = L.worldTheater({ view: [67, 25, 10], sides: { 643: 'h' } }, W, 1500);
  assert.equal(L.pointSide(T, 67, 5), null, 'mar de Noruega');
  assert.equal(onLand(T, 67, 5), false, 'mar de Noruega (onLand)');
  assert.equal(onLand(T, 65.5, 0), false);
  assert.equal(L.pointSide(T, 67, 35), 'h', 'Rusia (Carelia)');
  const F = L.worldTheater({ view: [-17, 30, 10], sides: {} }, W, 1500);
  assert.equal(onLand(F, -16.52, 42), false, 'canal de Mozambique en la banda de Fiyi');
  assert.equal(onLand(F, -16.52, 5), false, 'Atlántico en la banda de Fiyi');
  assert.equal(L.pointSide(F, -16.52, 42), null);
  // Cerca del antimeridiano: Chukotka sigue siendo Rusia a los dos lados
  const R = L.worldTheater({ view: [66, 175, 10], sides: { 643: 'h' } }, W, 1500);
  assert.equal(L.pointSide(R, 66.5, 178), 'h');
  assert.ok(R.countries.find(c => c.n === '643').r.some(r => r.some(p => p[0] > 180)), 'Chukotka continúa más allá de 180°');
  const A = L.worldTheater({ view: [65, -172, 6], sides: { 643: 'h' } }, W, 1500);
  assert.equal(L.pointSide(A, 66, -174), 'h', 'Chukotka vista desde el lado americano');
  assert.equal(onLand(A, 66, -174), true);
});
