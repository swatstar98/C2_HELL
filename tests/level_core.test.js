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
