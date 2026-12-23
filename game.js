/* C2 HELL — lite sim de mando y control antiaéreo.
 * Canvas 2D + HTML HUD. Sin dependencias. Táctil + ratón.
 * Todos los números de balance están en las tablas SAM / AIR / THREAT / makeLevel. */
'use strict';
(function () {
let WW = 1000, WH = 1400;           // mundo lógico: ancho fijo 1000, alto según la pantalla (vertical)
const DS = .625;                     // escala de distancias del balance original al mundo vertical
const $ = (s, e) => (e || document).querySelector(s);
const $$ = (s, e) => Array.from((e || document).querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const dst = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const pick = a => a[(Math.random() * a.length) | 0];
let LRND = Math.random;   // aleatoriedad de la generación de niveles (sembrable para el reto diario)
const sround = x => { const f = Math.floor(x); return f + (LRND() < x - f ? 1 : 0); };
const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pkOf = (tab, kind) => tab[kind] !== undefined ? tab[kind] : (tab.drone || 0);
const esc = s => String(s).replace(/[&<>"']/g, ch => '&#' + ch.charCodeAt(0) + ';');   // texto ajeno (niveles de jugador) antes de ir a innerHTML

let ERA = null;   // orden de batalla de la campaña histórica en curso (null = campaña moderna); ERA.str sustituye textos de interfaz
const tr = (k, p, d) => {
  if (ERA && ERA.str[k]) { let s = ERA.str[k][I18N.lang] || ERA.str[k].en || ERA.str[k].es; if (p) s = s.replace(/\{(\w+)\}/g, (m, q) => p[q] !== undefined ? p[q] : m); return s; }
  return I18N.t(k, p, d);
};
const C = { blue: '#3ea6ff', red: '#ff4d4d', cyan: '#4fe0e8', amber: '#ffb020', green: '#35d07f', dim: '#7390a3' }, C0 = Object.assign({}, C);
/* Piel de época (ERA.skin): paleta cálida del mapa, radar en fósforo verde, viñeta y líneas de barrido. Solo cambia el fondo y el acento; el azul/rojo de bandos se mantiene. */
function skinApply(sk) { document.body.classList.toggle('s50', !!sk); C.cyan = SET && SET.contrast === 'extreme' ? '#00e5ff' : (sk && sk.cyan) || C0.cyan; }

/* ============================ DEFINICIONES ============================ */
const SAM = {
  gun:    { id: 'gun',    short: 'AAA',    cost: 45,  range: 95,  reload: .45, ammo: 90, mspeed: 700, mcost: 1,  sensor: 70,  restock: 20,  unlock: 1,
            pk: { drone: .32, cruise: .12, ballistic: 0, arm: .08 } },
  shorad: { id: 'shorad', short: 'SHORAD', cost: 120, range: 185, reload: 1.8, ammo: 14, mspeed: 320, mcost: 12, sensor: 120, restock: 60,  unlock: 1,
            pk: { drone: .72, cruise: .55, ballistic: .08, arm: .5 } },
  mrad:   { id: 'mrad',   short: 'SAM-M',  cost: 240, range: 280, reload: 3.2, ammo: 8,  mspeed: 420, mcost: 40, sensor: 160, restock: 120, unlock: 3,
            pk: { drone: .62, cruise: .78, ballistic: .40, arm: .6 } },
  bmd:    { id: 'bmd',    short: 'ABM',    cost: 380, range: 400, reload: 5.5, ammo: 4, mspeed: 560, mcost: 90, sensor: 220, restock: 200, unlock: 6,
            pk: { drone: 0, cruise: .30, ballistic: .78, arm: .25 } },
  laser:  { id: 'laser',  short: 'LAS',    cost: 200, range: 110, reload: .22, ammo: 140, mspeed: 2400, mcost: 0, sensor: 90, restock: 40, unlock: 5,
            pk: { drone: .85, cruise: .35, ballistic: 0, arm: .4 } },
  ship:   { id: 'ship',   short: 'DDG',    cost: 340, range: 330, reload: 2.4, ammo: 12, mspeed: 450, mcost: 30, radar: 240, restock: 100, unlock: 7, naval: true,
            pk: { drone: .6, cruise: .72, ballistic: .35, arm: .55 } },
  radar:  { id: 'radar',  short: 'RADAR',  cost: 70, range: 0, radar: 280, ammo: 0, sensor: 0, unlock: 2, pk: {} }
};
const AIR = {
  f16:  { id: 'f16',  short: 'F-16C', name: 'F-16C Viper', cost: 130, speed: 200, fuel: 110, ammo: 6, reload: 1.2, mspeed: 480, mcost: 25, engage: 150, radar: 130, strike: .45, orbit: 34, turn: 14, unlock: 1,
          pk: { drone: .72, cruise: .62, ballistic: 0, arm: .55 } },
  f15e: { id: 'f15e', short: 'F-15E', name: 'F-15E Strike Eagle', cost: 210, speed: 180, fuel: 130, ammo: 8, reload: 1.2, mspeed: 480, mcost: 25, engage: 150, radar: 150, strike: .72, orbit: 36, turn: 16, unlock: 4,
          pk: { drone: .75, cruise: .68, ballistic: 0, arm: .6 } },
  e2:   { id: 'e2',   short: 'E-2D',  name: 'E-2D Hawkeye', cost: 160, speed: 110, fuel: 200, ammo: 0, radar: 360, strike: 0, orbit: 30, turn: 18, unlock: 2, pk: {} },
  ah64: { id: 'ah64', short: 'AH-64', name: 'AH-64 Apache', cost: 150, speed: 90, fuel: 100, ammo: 12, reload: .55, mspeed: 420, mcost: 6, engage: 100, radar: 100, strike: .22, orbit: 24, turn: 12, unlock: 5,
          pk: { drone: .82, cruise: .35, ballistic: 0, arm: .2 } },
  tanker: { id: 'tanker', short: 'KC-46', name: 'KC-46 Pegasus', cost: 140, speed: 100, fuel: 240, ammo: 0, radar: 0, refuel: 110, strike: 0, orbit: 30, turn: 18, unlock: 6, pk: {} },
  mq9:  { id: 'mq9',  short: 'MQ-9',  name: 'MQ-9 Reaper', cost: 70, speed: 75, fuel: 230, ammo: 0, radar: 170, strike: .28, orbit: 26, turn: 10, unlock: 3, pk: {} }
};
const THREAT = {
  drone:     { tag: 'UAS', spd: 44, dmg: 8, val: 20, bounty: 5, col: C.red },
  decoy:     { tag: 'UAS', spd: 48, dmg: 0, val: 5, bounty: 2, col: C.red },
  cruise:    { tag: 'CM', spd: 92, dmg: 16, val: 90, bounty: 14, col: C.red },
  ballistic: { tag: 'BM', spd: 230, dmg: 32, val: 300, bounty: 26, col: C.red },
  arm:       { tag: 'ARM', spd: 150, dmg: 0, val: 110, bounty: 16, col: C.red }
};
const NV = window.C2_NAVAL; Object.assign(SAM, NV.CLASSES);   // clases navales (naval_core.js): solo aparecen en misiones con ms.sea
const BASE = { sam: {}, air: {}, thr: {} };   // copia de las tablas modernas para poder restaurarlas tras una campaña histórica
for (const [key, tab] of [['sam', SAM], ['air', AIR], ['thr', THREAT]]) for (const id in tab) {
  const o = {}; for (const p of Object.keys(tab[id])) { const dsc = Object.getOwnPropertyDescriptor(tab[id], p); if (dsc && 'value' in dsc) o[p] = dsc.value && typeof dsc.value === 'object' ? Object.assign({}, dsc.value) : dsc.value; }
  BASE[key][id] = o;
}
function applyEra(era) {
  const SC = { sam: ['range', 'sensor', 'radar', 'mspeed'], air: ['speed', 'engage', 'radar', 'orbit', 'mspeed', 'refuel'], thr: [] };
  for (const [key, tab] of [['sam', SAM], ['air', AIR], ['thr', THREAT]]) for (const id in tab) {
    const D = tab[id], B = BASE[key][id], O = era && era[key] && era[key][id];
    for (const p in B) D[p] = B[p] && typeof B[p] === 'object' ? Object.assign({}, B[p]) : B[p];
    if (O) for (const p in O) { let v = O[p]; if (p === 'pk') v = Object.assign({}, v); else if (typeof v === 'number') { if (SC[key].includes(p)) v = Math.round(v * DS); else if (key === 'thr' && p === 'spd') v = Math.round(v * DS * 10) / 10; } D[p] = v; }
  }
  ERA = era || null; skinApply(era && era.skin);
}
const KIND_LBL = new Proxy({}, { get: (_, k) => tr('kind.' + k) });
const ASSET_TYPE = {   // peso en la integridad (w) y probabilidad de ser objetivo (tw)
  capital: { w: .34, tw: .28 }, airbase: { w: .10, tw: .13, radar: Math.round(240 * DS) },
  power: { w: .18, tw: .17 }, port: { w: .18, tw: .16 }
};
const SITE_AA = Math.round(115 * DS);   // radio de la defensa antiaérea de cada rampa
// Escala de todas las distancias/velocidades al mundo vertical (el balance se calibró en 1600×800)
for (const D of Object.values(SAM)) for (const p of ['range', 'sensor', 'radar', 'mspeed']) if (D[p]) D[p] = Math.round(D[p] * DS);
for (const D of Object.values(AIR)) for (const p of ['speed', 'engage', 'radar', 'orbit', 'mspeed', 'refuel']) if (D[p]) D[p] = Math.round(D[p] * DS);
for (const D of Object.values(THREAT)) D.spd = Math.round(D.spd * DS * 10) / 10;
const tget = (o, key, props) => props.forEach(p => Object.defineProperty(o, p, { get: () => tr(key + '.' + p), enumerable: true, configurable: true }));
for (const D of Object.values(SAM)) tget(D, 'sam.' + D.id, ['name', 'desc']);
for (const D of Object.values(AIR)) tget(D, 'air.' + D.id, ['role', 'mission']);
for (const [k, D] of Object.entries(THREAT)) Object.defineProperty(D, 'name', { get: () => tr('thr.' + k), enumerable: true });
const DIFF = { normal: { thr: 1, cred: 1, pm: 1 }, veteran: { thr: 1.25, cred: .9, pm: 1.25 }, expert: { thr: 1.5, cred: .8, pm: 1.5 } };
const WEATHER = ['clear', 'clear', 'night', 'fog', 'clear', 'storm', 'night', 'fog', 'storm', 'night', 'fog', 'storm'];
const PORT_R = 170;                     // radio alrededor de un puerto donde puede fondear un buque
const SPAWN_WIN = [8, 25, 45, 70, 95, 125, 155, 185, 215, 240, 265, 280];

/* ============================ GEOGRAFÍA ============================ */
// Teatros reales (Natural Earth) en window.C2_MAPS: anillos [lon,lat] que se proyectan al arrancar cada nivel.
const THEATERS = window.C2_MAPS || [];
const BASE_T = 3;   // los 3 primeros teatros se reparten los niveles 1-12 (entrelazados); cada teatro extra añade 4 niveles seguidos
const CAMP_N = () => 12 + 4 * Math.max(0, THEATERS.length - BASE_T);
const theaterOf = n => n <= 12 ? (n - 1) % Math.max(1, Math.min(BASE_T, THEATERS.length)) : Math.min(THEATERS.length - 1, BASE_T + Math.floor((n - 13) / 4));
let MAP = null;
// Mundo entero (editor de niveles): maps_world.js es grande, así que se inyecta bajo demanda y la promesa se cachea.
let worldP = null;
function loadWorld() {
  if (window.C2_WORLD) return Promise.resolve(window.C2_WORLD);
  return worldP || (worldP = new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'maps_world.js';
    s.onload = () => window.C2_WORLD ? ok(window.C2_WORLD) : (worldP = null, ko(new Error('world')));
    s.onerror = () => { worldP = null; ko(new Error('world')); };   // sin conexión: permite reintentar
    document.head.appendChild(s);
  }));
}
function inPoly(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function loadTheater(idx, H) {
  const T = typeof idx === 'object' ? idx : THEATERS[idx % THEATERS.length];
  WW = 1000; WH = H;
  const proj = (lat, lon) => [500 + (lon - T.lonC) * T.kx, H / 2 - (lat - T.latC) * T.ky];
  const cs = T.countries.map(c => ({ n: c.n, es: c.es, k: c.k, noLab: !c.es, hostile: false, s: c.s, rings: c.r.map(r => r.map(p => proj(p[1], p[0]))), vis: 0, lab: null }));
  for (const c of cs) {
    let sx = 0, sy = 0, k = 0;
    for (const r of c.rings) for (const p of r) if (p[0] > 50 && p[0] < WW - 50 && p[1] > 50 && p[1] < WH - 50) { sx += p[0]; sy += p[1]; k++; }
    c.vis = k; if (k >= 5) c.lab = [sx / k, sy / k];
  }
  if (!T.real) { const hs = cs.filter(c => c.s === 'h').sort((a, b) => b.vis - a.vis); hs.forEach((c, i) => { c.hostile = i === 0; if (i) c.noLab = true; }); }
  if (T.id === 'user') {   // nivel de jugador: sin nombres reales; solo «hostil» y «propio» sobre el mayor país visible de cada bando
    for (const s of ['h', 'f']) { const c = cs.filter(q => q.s === s && q.lab).sort((a, b) => b.vis - a.vis)[0]; if (c) { c.noLab = false; c.own = s === 'f'; } }
  }
  MAP = { T, proj, countries: cs, land: cs.filter(c => c.s === 'f' || (T.real && c.k)), front: T.front || null };
  return MAP;
}
const cname = co => co.hostile ? tr('map.hostile') : co.own ? tr('map.own') : I18N.lang === 'es' ? co.es : co.n.toUpperCase();
const onLand = (x, y) => MAP.land.some(c => c.rings.some(r => inPoly(r, x, y)));
let seaBox = null;
function seaLand(x, y) {   // ¿hay tierra de cualquier bando? (con caja envolvente: se consulta muchas veces por paso)
  if (!seaBox || seaBox.map !== MAP) seaBox = { map: MAP, L: MAP.countries.flatMap(c => c.rings.map(r => { let a = 1e9, b = 1e9, c2 = -1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c2 = Math.max(c2, p[0]); d = Math.max(d, p[1]); } return { r, a, b, c: c2, d }; })).filter(q => q.c > -60 && q.a < WW + 60 && q.d > -60 && q.b < WH + 60) };
  return seaBox.L.some(q => x >= q.a && x <= q.c && y >= q.b && y <= q.d && inPoly(q.r, x, y));
}
function computeH() { const w = $('#mapwrap'); const r = w && w.clientWidth ? w.clientHeight / w.clientWidth : 1.5; return clamp(Math.round(1000 * r), 1100, 1800); }

/* ============================ MEJORAS PERMANENTES ============================ */
const UPG = [
  { id: 'budget', cost: 20, max: 5 },
  { id: 'income', cost: 20, max: 5 },
  { id: 'pk', cost: 30, max: 5 },
  { id: 'reload', cost: 25, max: 5 },
  { id: 'ammo', cost: 25, max: 5 },
  { id: 'radar', cost: 25, max: 5 },
  { id: 'strike', cost: 30, max: 5 },
  { id: 'armor', cost: 35, max: 5 },
  { id: 'fleet', cost: 40, max: 3 },
  { id: 'hangar', cost: 30, max: 4 }
];
UPG.forEach(u => tget(u, 'upg.' + u.id, ['name', 'desc']));
const U = id => (G && G.up && G.up[id]) || 0;
const pkMod = p => p > 0 ? Math.min(.97, p * (1 + .05 * U('pk'))) : 0;
const radarMul = () => 1 + .08 * U('radar');
const baseCap = () => 4 + U('hangar');

/* ============================ NIVELES ============================ */
function makeLevel(n, opts) {
  opts = opts || {};
  if (opts.seed == null) return makeLevelCore(n, opts);
  const old = LRND; LRND = mulberry(opts.seed);
  try { return makeLevelCore(n, opts); } finally { LRND = old; }
}
function waveItems(L, P, rule) {
  let avail = [['drone', .55]];
  if (L >= 3) avail.push(['decoy', .10]);
  if (L >= 4) avail.push(['cruise', .25]);
  if (L >= 4) avail.push(['arm', .10]);
  if (L >= 6) avail.push(['ballistic', .20]);
  if (rule === 'swarm') avail = [['drone', .8], ['decoy', .2]];
  if (rule === 'rain') avail = [['cruise', .45], ['ballistic', .4], ['arm', .15]];
  const sum = avail.reduce((a, b) => a + b[1], 0), pts = { drone: 1, decoy: .5, cruise: 4, ballistic: 8, arm: 3 };
  const items = [];
  for (const [kind, sh] of avail) { const cnt = sround(P * sh / sum / pts[kind]); if (cnt > 0) items.push({ kind, count: cnt }); }
  if (!items.length) items.push({ kind: 'drone', count: 3 });
  return items;
}
function endlessWave(k, lv) {   // oleada k (0 = primera) del modo Sin fin: la presión crece sin techo
  const L = Math.min(12, 5 + Math.floor(k / 2)), P = (6 + 1.8 * L + k * 1.7) * (DIFF[lv.diff] || DIFF.normal).thr;
  const prev = lv.waves.length ? lv.waves[lv.waves.length - 1].t : 0, gap = Math.max(9, 24 - k * .6);
  return { t: k === 0 ? 1 : prev + gap, items: waveItems(L, P, null), focus: L >= 5 && k % 2 === 1 };
}
function makeLevelCore(n, opts) {
  const DF = DIFF[opts.diff || SET.diff] || DIFF.normal, L = n, idx = Math.min(n, 12) - 1;
  const win = SPAWN_WIN[idx];
  const nWaves = opts.endless ? 0 : Math.max(2, Math.round(win / 14) + 1);
  const over = Math.max(0, n - 12), rule = opts.rule || null;
  const waves = [];
  for (let k = 0; k < nWaves; k++) {
    const prog = nWaves > 1 ? k / (nWaves - 1) : 0;
    const P = (4 + 1.8 * L + over * 2) * (0.75 + 0.5 * prog) * DF.thr * (rule === 'swarm' ? 2.5 : 1);
    const items = waveItems(L, P, rule);
    waves.push({ t: 1 + (win - 1) * prog, items, focus: L >= 5 && k % 2 === 1 });
  }
  const events = [];
  if (L >= 2) events.push({ t: win * .4, kind: 'reinforce' });
  if (L >= 3) { events.push({ t: win * .5, kind: 'surprise', n: 3 + Math.floor(L / 2) }); events.push({ t: win * .22, kind: 'order' }); }
  if (L >= 4) { const nj = 1 + Math.floor(L / 6) + (rule === 'storm' ? 2 : 0); for (let i = 0; i < nj; i++) events.push({ t: win * (.3 + .4 * i / nj), kind: 'jam' }); }
  events.sort((a, b) => a.t - b.t);
  return {
    diff: opts.diff || SET.diff, weather: opts.weather || WEATHER[(n - 1) % 12], evasive: rule === 'storm' ? .6 : L >= 7 ? .3 : 0, events, rule, endless: !!opts.endless, pmMul: rule === 'austerity' ? 1.5 : 1,
    n, theater: opts.theater != null ? Math.min(opts.theater, THEATERS.length - 1) : theaterOf(n), get name() { return opts.name ? opts.name() : n <= CAMP_N() ? tr('lvl.' + n) : tr('lvl.endless', { n: n - 12 }); },
    waves, spawnWin: win, nSites: n < 3 ? 1 : n < 6 ? 2 : n < 9 ? 3 : n < 12 ? 4 : 5,
    credits: Math.round((330 + 55 * Math.min(L, 12) + 25 * over) * DF.cred * (rule === 'austerity' ? .5 : rule === 'swarm' ? 1.3 : 1)), income: (4 + 0.7 * Math.min(L, 12)) * (rule === 'austerity' ? .5 : 1), siteDef: clamp(.05 + .03 * L, 0, .5),
    fleet: rule === 'airOnly' ? { f16: 5, f15e: 3, e2: 1, mq9: 2, ah64: 2 } : { f16: L >= 3 ? 3 : 2, e2: L >= 2 ? 1 : 0, mq9: L >= 3 ? 1 : 0, f15e: L >= 4 ? (L >= 7 ? 2 : 1) : 0 }
  };
}
function briefCounts(lv) {
  const c = { drone: 0, decoy: 0, cruise: 0, ballistic: 0, arm: 0 };
  lv.waves.forEach(w => w.items.forEach(i => c[i.kind] += i.count));
  return c;
}

/* ============================ ESTADO ============================ */
let G = null;
const UI = { tab: 'def', mode: 'idle', spec: null, ghost: null, drag: null, ptr: null, hintShown: {}, panelMore: false };
const view = { w: 1, h: 1, dpr: 1, s: 1, ox: 0, oy: 0, R: 12, fit: 1, zoom: 1, zmax: 5, dirty: false };
const cv = $('#c'); let ctx = cv.getContext('2d');
const bg = document.createElement('canvas');

// Guardado: localStorage 'c2hell.save' = JSON { v, set, stars, up, cp, ... }. `v` es la versión del formato (SAVE_V).
// Al cargar se migra a la versión actual (SAVE_MIGRATIONS[n] lleva de la n a la n+1) y se sanea; un guardado ilegible se aparta en
// 'c2hell.save.bak' en lugar de perderse sin más. Para cambiar el formato: sube SAVE_V y añade la migración.
const SAVE_V = 2;
const SAVE_MIGRATIONS = {
  1(o) {   // v1 (sin campo v) → v2: tipos garantizados, ajustes válidos
    ['stars', 'up', 'ach', 'life', 'medals', 'rec', 'iap', 'set', 'hist', 'endless', 'daily', 'special'].forEach(k => { if (o[k] !== undefined && (o[k] === null || typeof o[k] !== 'object' || Array.isArray(o[k]))) delete o[k]; });
    if (!(o.cp >= 0) || !isFinite(o.cp)) delete o.cp;
    if (o.set) { if (!DIFF[o.set.diff]) delete o.set.diff; if (![1, 1.15, 1.3].includes(o.set.ui)) delete o.set.ui; if (![.85, 1, 1.25].includes(o.set.scale)) delete o.set.scale; }
    return o;
  }
};
function saveMigrate(o) {
  let v = Number.isInteger(o.v) && o.v >= 1 ? o.v : 1;
  if (v > SAVE_V) return o;   // guardado de una versión más nueva: se respeta tal cual (no se rebaja)
  for (; v < SAVE_V; v++) o = SAVE_MIGRATIONS[v](o);
  o.v = SAVE_V; return o;
}
function saveGet() {
  let raw = null;
  try { raw = localStorage.getItem('c2hell.save'); } catch (e) { return {}; }
  if (!raw) return {};
  let o = null;
  try { o = JSON.parse(raw); } catch (e) { /* ilegible */ }
  if (!o || typeof o !== 'object' || Array.isArray(o)) { try { localStorage.setItem('c2hell.save.bak', raw); localStorage.removeItem('c2hell.save'); } catch (e) { /* sin almacenamiento */ } return {}; }
  if (o.v !== SAVE_V) { try { const bak = raw; o = saveMigrate(o); if (o.v === SAVE_V) { localStorage.setItem('c2hell.save.v' + (JSON.parse(bak).v || 1), bak); localStorage.setItem('c2hell.save', JSON.stringify(o)); } } catch (e) { /* se usa en memoria */ } }
  return o;
}
function savePut(o) { try { if (!(o.v > SAVE_V)) o.v = SAVE_V; localStorage.setItem('c2hell.save', JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
const sysPref = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };   // preferencias del sistema: valor inicial, el jugador manda
const SET = Object.assign({ snd: true, vib: true, rings: true, scale: 1, tutDone: false, cos: {}, diff: 'normal', music: true, amb: true, cb: false, ui: 1, ap: false, online: false, nick: '', contrast: sysPref('(prefers-contrast:more)') ? 'high' : 'off', infoDensity: 'focused', choiceMode: 'all', targetAssist: 'standard', autoResupply: 'off', reduceMotion: sysPref('(prefers-reduced-motion:reduce)'), oneHand: false, announcements: true, captions: true, keys: {} }, saveGet().set || {});
if (typeof SET.contrast === 'boolean') SET.contrast = SET.contrast ? 'high' : 'off';
if (!['off', 'high', 'extreme'].includes(SET.contrast)) SET.contrast = 'off';
if (!['full', 'focused'].includes(SET.infoDensity)) SET.infoDensity = 'focused';
if (!['all', 'essential'].includes(SET.choiceMode)) SET.choiceMode = 'all';
if (!['standard', 'forgiving', 'extra'].includes(SET.targetAssist)) SET.targetAssist = 'standard';
if (!['off', 'low', 'medium'].includes(SET.autoResupply)) SET.autoResupply = 'off';
const KEY_ACTIONS = ['card0','card1','card2','card3','card4','card5','card6','card7','tab','resupply','pause','speed','zoomIn','zoomOut','zoomReset'];
const KEY_DEFAULTS = Object.fromEntries(KEY_ACTIONS.map((a, i) => [a, ['q','w','e','r','t','y','u','i','d','f','m',' ','+','-','0'][i]]));
if (SET.keys && SET.keys.tab === 'Tab') delete SET.keys.tab;   // Tab queda libre: es la tecla con la que se recorre la interfaz
function actionKey(action) { return SET.keys && SET.keys[action] || KEY_DEFAULTS[action]; }
function saveSet() { const o = saveGet(); o.set = SET; savePut(o); }
const CB = { red: '#ff8a1f', green: '#56d4ff', amber: '#f0e442' }, CN = { red: C.red, green: C.green, amber: C.amber }, HC = { red: '#ff8c00', green: '#00e5ff', blue: '#00e5ff', cyan: '#00e5ff', amber: '#fff500', dim: '#e8e8e8' };
function applyA11y() {
  Object.assign(C, SET.cb ? CB : SET.contrast === 'extreme' ? HC : CN); const r = document.documentElement;
  if (SET.cb || SET.contrast === 'extreme') for (const id in THREAT) THREAT[id].col = C.red;
  if (SET.cb) r.setAttribute('data-cb', '1'); else r.removeAttribute('data-cb');
  r.setAttribute('data-ui', String(SET.ui || 1)); SND.musicOn = SET.music !== false; SND.syncAmbience(); SND.themeSync();
  r.setAttribute('data-contrast', SET.contrast);
  r.setAttribute('data-info-density', SET.infoDensity);
  r.setAttribute('data-reduced-motion', SET.reduceMotion ? '1' : '0');
  r.setAttribute('data-one-hand', SET.oneHand ? (SET.oneHandSide || 'right') : '0');
  r.setAttribute('data-captions', SET.captions ? '1' : '0');
  const liveLog = $('#log'); if (liveLog) { if (SET.announcements) liveLog.setAttribute('aria-live', 'polite'); else liveLog.removeAttribute('aria-live'); }
}
const FXS = { shake: 0, flash: 0, hold: 0, pulse: 0, lt: 0, slow: 0 };
function floatTxt(x, y, txt, col) { if (!G) return; if (G.floats.length > 40) G.floats.shift(); G.floats.push({ x, y, txt, col, t: 0 }); }
function buzz(ms) {   // en la app nativa se usa el plugin Haptics de Capacitor (iOS no tiene navigator.vibrate)
  if (!SET.vib) return;
  try {
    const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
    if (H && H.impact) { Promise.resolve(H.impact({ style: ms >= 100 ? 'HEAVY' : ms >= 50 ? 'MEDIUM' : 'LIGHT' })).catch(() => { /* sin háptica */ }); return; }
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (e) { /* sin vibración */ }
}

function newGame(n, cfg) {
  if (view.zoom !== 1) resetZoom();
  SND.stingStop();   // la ráfaga de la partida anterior no se arrastra a la nueva
  cfg = cfg || null;
  if (cfg && (cfg.mode === 'tut' || cfg.mode === 'user')) { /* el tutorial y los niveles de jugador son gratis y siempre accesibles */ } else if (cfg && cfg.mode === 'hist') { if (histPaid(HIST[cfg.camp], cfg.m)) return showStore(() => showCamp(cfg.camp)); } else if (cfg ? !Store.modes() : !Store.theater(theaterOf(n))) return showStore(showMenu);
  const lv = cfg ? buildModeLevel(cfg) : makeLevel(n); n = lv.n; coachHide();
  applyEra(cfg && cfg.mode === 'hist' ? HIST[cfg.camp].era : lv.sea ? HIST.atlantic.era : null); retextStatic();
  const up = cfg && cfg.mode === 'hist' ? Object.assign({}, histGet(cfg.camp).h.up) : cfg && cfg.mode === 'user' ? {} : (progress().up || {});   // cada campaña histórica tiene sus propias mejoras (save.hist[id].up); los niveles de jugador, ninguna
  loadTheater(lv.tobj || lv.theater, computeH()); resize();
  G = { up, n, lv, mode: cfg ? cfg.mode : 'camp', cfg, hist: cfg && cfg.mode === 'hist' ? { camp: cfg.camp, m: cfg.m } : null, noteIdx: 0, t: 0, speed: 0, phase: 'prep', over: false, endTimer: 0, credits: Math.round(lv.credits * (1 + .1 * (up.budget || 0))), id: 1, waveIdx: 0, plannedAir: [],
        assets: [], units: [], sites: [], threats: [], pending: [], missiles: [], fx: [], air: [], sel: null, buyBase: null, armQueue: [], armResponse: null,
        stats: { kills: 0, leaked: 0, fired: 0, spent: 0, value: 0, armInterceptBonus: 0, airLost: 0, strikes: 0, spentCredits: 0, evaded: 0,
          killKind: {}, armLost: 0, streak: 0, bestStreak: 0, cleanWaves: 0, detSum: 0, detN: 0, earlySite: false, sitesKilled: 0, sorties: 0, jams: 0, ordersOk: 0 } };
  SND.syncAmbience();
  const ueN = {};   // niveles de jugador: nombre genérico numerado por tipo («Base aérea 2»)
  for (const a of MAP.T.assets) {
    const p = MAP.proj(a.lat, a.lon), o = Object.assign({ hp: 100, maxhp: 100, emit: true, rdown: 0 }, ASSET_TYPE[a.type], { id: a.id, type: a.type, owner: a.owner || null, x: p[0], y: p[1] });
    const k = G.mode === 'user' || /^ue\./.test(a.name) ? (ueN[a.type] = (ueN[a.type] || 0) + 1) : 0;
    Object.defineProperty(o, 'name', { get: () => k ? tr('ue.as.' + a.type, { n: k }) : tr('pl.' + a.name, null, a.name), enumerable: true }); G.assets.push(o);
  }
  if (lv.sea) seaInit(lv);
  const rs = mulberry((cfg && cfg.seed != null ? cfg.seed : n) * 7919 + 13), order = MAP.T.sites.map((_, i) => i).sort(() => rs() - .5);
  if (lv.siteList) lv.siteList.forEach((q, i) => {   // aeródromos hostiles con nombre propio; los que caen fuera de la vista entran desde el borde del mapa
    const p = MAP.proj(q[1], q[2]), s = { id: i + 1, x: clamp(p[0], -20, WW + 20), y: clamp(p[1], -20, WH + 20), alive: true, def: lv.siteDef, sanct: !!q[3], nm: q[0] };
    Object.defineProperty(s, 'name', { get: () => s.nm, enumerable: true }); G.sites.push(s);
  });
  else for (let i = 0; i < lv.nSites; i++) { const q = MAP.T.sites[order[i % order.length]], p = MAP.proj(q[0], q[1]); const s = { id: i + 1, x: p[0], y: p[1], alive: true, def: lv.siteDef }; Object.defineProperty(s, 'name', { get: () => tr('site.name', { n: i + 1 }), enumerable: true }); G.sites.push(s); }
  lv.income *= 1 + .1 * (up.income || 0);
  const fl = Object.assign({}, lv.fleet); fl.f16 = (fl.f16 || 0) + (up.fleet || 0);
  allocFleet(fl);
  UI.mode = 'idle'; UI.spec = null; UI.ghost = null; UI.hintShown = {}; UI.rosterSig = '';
  if (UI.tab !== 'def' && UI.tab !== 'air' && UI.tab !== 'rad') UI.tab = 'def';
  LOGBUF.length = 0; setEventLogOpen(false); $('#log').innerHTML = ''; hideRadarInfo(); hidePanel(); setHint(null);
  G.demo = false; G.floats = []; G.craters = []; G.evIdx = 0; G.order = null; G.waveStat = []; G.victory = null; G.zoom = 1; G.hl = null; $('#toasts').innerHTML = ''; G.stats.blind = 0; G.stats.dry = 0; G.stats.leakKind = {};
  FXS.shake = 0; FXS.flash = 0; FXS.hold = 0; FXS.pulse = 0; FXS.slow = 0; RP.buf = []; RP.acc = 0;
  buildDock(); setPhase('prep'); refreshTop();
  $('#overlay').classList.add('hidden');
  G.tut = null; G.tutT = 0; goalInit();
  if (cfg && cfg.mode === 'tut') coachStart();
  log(lv.user ? tr('ue.play', { name: lv.user.name }) : tr('log.level', { n, name: lv.name.toUpperCase(), th: tr('th.' + MAP.T.id + '.name').toUpperCase() }));
  if (lv.user && cfg.level.brief) setHint('<b>' + tr('ue.brief') + '</b> ' + esc(cfg.level.brief), 'plan');   // briefing del autor: texto ajeno, escapado
  if (G.hist) histIntro();
}
const CALL_OFF = { f16: 0, f15e: 6, ah64: 12, mq9: 18, e2: 20 };
const an = a => a.call ? a.label + ' «' + a.call + '»' : a.label;   // designación + indicativo (campañas históricas)
function mkAir(type, k, home) {
  const D = AIR[type], cs = ERA && ERA.callsigns, call = cs ? cs[((CALL_OFF[type] || 0) + G.air.filter(q => q.type === type).length) % cs.length] : null;
  return { id: k, type, def: D, call, kills: 0, label: D.short + '-' + k, x: home.x, y: home.y, home, hdg: 0, state: 'hangar', fuel: D.fuel, ammo: D.ammo, bombs: D.bombs || 0, cool: 0, turn: 0, mission: null };
}
function seaInit(lv) {
  const cy = WH / 2;
  NV.create(G, { sea: lv.sea }, { W: WW, H: WH, land: seaLand, rnd: Math.random, radarMul, pkMod: p => p * (1 + .05 * U('pk')), armor: () => 1 - .07 * U('armor'), cb: {
    log: (k, p, cls) => log(tr(k, p), cls), contact: seaContact, sunk: seaSunk,
    hit: (e, dmg, by) => { floatTxt(e.x, e.y - 20, '−' + Math.round(dmg), C.red); fx(e.x, e.y, C.red, 20, .6); if (by === 'torp') { log(tr('nv.hitBy', { n: e.name }), 'bad'); buzz(60); SND.impact(); FXS.shake = Math.min(1, FXS.shake + .3); } },
    fx: (x, y, kind) => { fx(x, y, kind === 'dc' ? '#cfe8f5' : C.amber, kind === 'dc' ? 26 : 34, .9); if (kind === 'dc') SND.thud(); else SND.boom(); }
  } });
  for (const o of lv.sea.own) { const u = NV.mkShip(G, SAM[o[0]], o[2], cy + o[3], o[1]); seaArm(u); if (o[4]) { u.depth = u.dWant = o[4].depth || 0; u.spdK = o[4].spdK || 1; if (o[4].hp) u.hp = u.maxhp = o[4].hp; } G.units.push(u); }
}
function seaArm(u) { const D = u.def; u.max = u.ammo = Math.round(D.ammo * (1 + .12 * U('ammo'))); u.dcMax = u.dc = Math.round(D.sea.dc * (1 + .12 * U('ammo'))); u.cool = .8; u.n = G.sea.roster.length; }
function seaContact(f) {
  const sub = f.k === 'uboat'; log(tr(sub ? 'nv.contactSub' : 'nv.contactShip', { d: seaBearing(f) }), 'warn'); SND.ping();
  if (!sub) { banner(tr('nv.bShip') + '<small>' + tr('nv.contactShip', { d: seaBearing(f) }) + '</small>'); buzz(50); }
}
function seaBearing(f) { const c = G.sea.c || G.units.find(u => u.sea) || { x: WW / 2, y: WH / 2 }; return String(Math.round((Math.atan2(f.x - c.x, c.y - f.y) * 180 / Math.PI + 360) % 360)).padStart(3, '0') + '°'; }
function seaSunk(e, foe) {
  if (foe) { fx(e.x, e.y, C.amber, 60, 1.4); floatTxt(e.x, e.y - 14, '+' + e.D.bounty, C.amber); banner(tr('nv.bSunk', { n: e.name })); log(tr('nv.sunkFoe', { n: e.name }), 'good'); FXS.slow = Math.max(FXS.slow, .9); SND.thud(); SND.chime(); }
  else { fx(e.x, e.y, C.red, 60, 1.4); G.craters.length < 20 && G.craters.push({ x: e.x, y: e.y, sea: true }); banner(tr('nv.bLost', { n: e.name })); log(tr('nv.sunkOwn', { n: e.name }), 'bad'); FXS.shake = 1; FXS.flash = Math.min(.5, FXS.flash + .2); buzz(120); SND.impact(); if (e.type === 'airbase') baseLost(e); }
  if (G.sel && G.sel.ref === e) hidePanel();
}
const airbases = () => G.assets.filter(a => a.type === 'airbase');
const baseCount = b => G.air.filter(a => a.home === b).length;
function allocFleet(fl) {
  if (!airbases().length) return;   // misión naval sin portaaviones ni base
  const bs = airbases(), sd = b => Math.min(...G.sites.map(s => dst(b.x, b.y, s.x, s.y)));
  const fwd = bs.slice().sort((a, b) => sd(a) - sd(b)), cnt = new Map(bs.map(b => [b, 0]));
  G.buyBase = fwd[0];
  const place = order => { let best = order[0]; for (const b of order) if (cnt.get(b) < cnt.get(best)) best = b; cnt.set(best, cnt.get(best) + 1); return best; };
  let k = 1;
  for (const type of ['f16', 'f15e', 'ah64', 'mq9']) for (let i = 0; i < (fl[type] || 0); i++) G.air.push(mkAir(type, k++, place(fwd)));
  for (let i = 0; i < (fl.e2 || 0); i++) G.air.push(mkAir('e2', k++, place(fwd.slice().reverse())));
  G.id = Math.max(G.id, k);
}
function rtbBase(a) {
  if (a.home.hp > 0) return a.home;
  let best = null, bd = 1e9;
  for (const b of airbases()) if (b.hp > 0) { const d = dst(a.x, a.y, b.x, b.y); if (d < bd) { bd = d; best = b; } }
  return best;
}
const capital = () => G.assets.find(a => a.type === 'capital');
function integrity() {
  if (G.sea) return NV.integrity(G);
  let s = 0, w = 0;
  for (const a of G.assets) { s += a.hp * a.w; w += 100 * a.w; }
  return s / w * 100;
}

/* ============================ OBJETIVOS DE MISIÓN (campañas históricas) ============================
 * ms.goal = { t, ... } y opcional ms.lim (multiplicador de munición). Tipos:
 *   evac   {a, n?, T?}   activo a (índice en ms.as) debe sobrevivir y mantenerse sano: la evacuación avanza hasta n (=100) en ~T s, más despacio si hp<70 %.
 *   strike {n}           destruir al menos n aeródromos hostiles (los santuarios no cuentan).
 *   ace    {n}           derribar al menos n aeronaves con tus propios aviones (no con baterías).
 *   keep   {a, min}      el activo a no puede bajar de min % de integridad en ningún momento.
 * Sin goal (o t:'survive') solo cuenta sobrevivir. Una misión con goal se gana al terminar las oleadas SI el objetivo está cumplido. */
function goalInit() { const g = G.lv.goal; G.goal = g && g.t !== 'survive' ? Object.assign({ p: 0, fail: null }, g) : null; G.goalFail = null; }
function goalAsset(g) { return G.assets[g.a]; }
function goalProgress() {   // 0..1
  if (G.sea) return NV.progress(G);
  const g = G.goal; if (!g) return 1;
  if (g.t === 'evac') return clamp(g.p / (g.n || 100), 0, 1);
  if (g.t === 'strike') return clamp(G.stats.sitesKilled / g.n, 0, 1);
  if (g.t === 'ace') return clamp((G.stats.airKills || 0) / g.n, 0, 1);
  return goalAsset(g).hp >= g.min ? 1 : 0;
}
function goalTick(dt) {
  if (G.sea) return;   // lo decide NV.verdict
  const g = G.goal; if (!g || G.over) return;
  if (g.t === 'evac') { const a = goalAsset(g); if (a.hp <= 0) { G.goalFail = 'evac'; return; } g.p = Math.min(g.n || 100, g.p + (g.n || 100) / (g.T || 200) * (G.mode === 'user' && G.waveIdx >= G.lv.waves.length && !G.pending.length && !G.threats.length ? 1 : clamp(a.hp / 70, 0, 1)) * dt); }   // nivel de jugador en la espera final (sin amenazas): ritmo completo, los activos no se curan
  else if (g.t === 'keep') { const a = goalAsset(g); if (a.hp < g.min) G.goalFail = 'keep'; }
}
function goalText() {
  const g = G.goal; if (!g) return '';
  if (G.sea) { const t = mmss(Math.max(0, G.sea.T - G.t)); return g.t === 'convoy' ? tr('nv.g.convoy', { a: NV.afloat(G), b: g.n, t }) : g.t === 'subs' ? tr('nv.g.subs', { a: Math.min(G.sea.dead, g.n), b: g.n, t }) : tr('nv.g.' + g.t, { x: g.x, p: Math.round(goalProgress() * 100), t }); }
  if (g.t === 'evac') return tr('goal.evac', { p: Math.round(goalProgress() * 100) });
  if (g.t === 'strike') return tr('goal.strike', { a: Math.min(G.stats.sitesKilled, g.n), b: g.n });
  if (g.t === 'ace') return tr('goal.ace', { a: Math.min(G.stats.airKills || 0, g.n), b: g.n });
  return tr('goal.keep', { n: goalAsset(g).name, h: Math.round(goalAsset(g).hp), m: g.min });
}

/* ============================ AUDIO ============================ */
const SND = {
  on: true, ac: null, last: {},
  init() {
    if (!this.ac) {
      try {
        this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.sbus = this.ac.createGain(); this.sbus.connect(this.ac.destination);
        this.mbus = this.ac.createGain(); this.mbus.gain.value = .55; this.mbus.connect(this.ac.destination);
      } catch (e) { this.ac = null; return; }
    }
    if (this.ac.state !== 'running' && this.ac.state !== 'closed') { try { const p = this.ac.resume(); if (p && p.catch) p.catch(() => { /* sin gesto válido */ }); } catch (e) { /* iOS: se reintenta con el siguiente gesto */ } }
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isIOS) { /* el truco del interruptor de silencio solo hace falta en iOS */ }
    else if (!this.unmute) {
      try {
        const a = document.createElement('audio'); a.loop = true; a.setAttribute('playsinline', ''); a.volume = .01;
        a.src = 'data:audio/wav;base64,' + btoa('RIFFD\x03\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00@\x1f\x00\x00@\x1f\x00\x00\x01\x00\x08\x00data \x03\x00\x00' + '\x80'.repeat(800));   // WAV de silencio
        this.unmute = a; a.play().catch(() => { /* se reintentará con otro gesto */ });
      } catch (e) { /* sin audio HTML5 */ }
    } else if (this.unmute.paused) this.unmute.play().catch(() => { /* idem */ });
    this.musicStart(); this.loadSamples(); this.syncAmbience(); this.themeSync();
  },
  gate(key) { const n = performance.now(); if (n - (this.last[key] || 0) < 70) return false; this.last[key] = n; return true; },
  tone(f, d, type, v, slide, key) {
    if (!this.on || !this.ac || !this.gate(key)) return;
    const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(this.sbus); o.start(); o.stop(t + d);
  },
  noise(d, v, key) {
    if (!this.on || !this.ac || !this.gate(key)) return;
    const n = Math.floor(this.ac.sampleRate * d), buf = this.ac.createBuffer(1, n, this.ac.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); g.gain.value = v; s.buffer = buf; s.connect(g); g.connect(this.sbus); s.start();
  },
  launch() { this.tone(520, .22, 'sawtooth', .025, -380, 'l'); },
  boom() { this.noise(.3, .09, 'b'); },
  impact() { this.noise(.7, .22, 'i'); },
  ping() { this.tone(880, .1, 'square', .03, 0, 'p'); },
  thud() { this.tone(110, .35, 'sawtooth', .08, -70, 'th'); this.noise(.45, .16, 'thn'); },
  chime() { this.tone(660, .18, 'triangle', .05, 0, 'c1'); setTimeout(() => this.tone(990, .28, 'triangle', .05, 0, 'c2'), 110); },
  tick() { this.tone(1500, .03, 'square', .018, 0, 'tk'); },
  star(i) { this.tone(520 * Math.pow(1.26, i), .35, 'triangle', .07, 0, 'st' + i); },
  ach() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, .22, 'triangle', .06, 0, 'ach' + i), i * 90)); },
  fanfare() { [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => { this.tone(f, .5, 'triangle', .07, 0, 'fa' + i); this.tone(f / 2, .5, 'sawtooth', .02, 0, 'fb' + i); }, i * 140)); },
  /* música adaptativa y procedural: pad en La menor (Am-F-C-G); la intensidad añade bajo, arpegio, charles y bombo */
  mus: null, musicOn: true, amb: null, ambGain: null, ambV: 0, ambRetry: 0,
  /* ambiente de la sala: bucle en AudioBuffer (sin corte) por un bus propio, fuera del compresor de la música */
  ambienceStart() {
    const ac = this.ac; if (!ac || this.amb || performance.now() < this.ambRetry || location.protocol === 'file:' || !this.ambWanted()) return;
    this.amb = 'load';
    fetch('audio/cic-loop.mp3').then(r => { if (!r.ok) throw new Error('cic-loop'); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, ko) => { const p = new OfflineAudioContext(1, 1, 32000).decodeAudioData(ab, ok, ko); if (p && p.catch) p.catch(ko); }))   // a 32 kHz: menos memoria
      .then(b => {
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = 1; s.loopEnd = 121;   // 1 s de margen periódico a cada lado: el relleno del MP3 no se oye
        g.gain.value = 0; s.connect(g); g.connect(ac.destination); s.start(0, 1); this.amb = s; this.ambGain = g; this.syncAmbience();
      }).catch(() => { this.amb = null; this.ambRetry = performance.now() + 10000; });   // se reintenta con un gesto posterior
  },
  ambWanted() { return !!(this.on && SET.amb !== false && G && !G.demo && !document.hidden && !$('#overlay:not(.hidden) .mt')); },   // .mt: menú principal
  syncAmbience() {
    if (!this.ambGain) { this.ambienceStart(); return; }
    const v = this.ambWanted() ? .2 : 0; if (v !== this.ambV) { this.ambV = v; const p = this.ambGain.gain, t = this.ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, v ? .5 : .08); }
  },
  /* temas grabados por campaña: [planificación, operación, crítico (opcional)]; si no cargan suena la música propia (musicSched).
     title: menú principal (y la demo de fondo); editor: editor y lista de niveles de jugador */
  THEMES: { main: ['main_planning', 'main_operation', 'main_critical'], korea: ['arirang', 'tragic'], iberia_spain: ['leyenda_slow', 'leyenda'], iberia_england: ['purcell', 'coriolan', 'mars'], title: ['title_theme'], editor: ['editor_ambient'] },
  /* bucles con margen: [1 s de entrada][cuerpo de LOOP[n] s, costura ya fundida][1 s de salida]; suena en bucle [1, 1 + LOOP[n]]
     (el margen absorbe el relleno del MP3). Los temas sin entrada aquí repiten el archivo entero */
  LOOP: { main_planning: 76.16, main_operation: 74.58, main_critical: 69.75, title_theme: 66.88, editor_ambient: 81.36 },
  /* ráfagas de fin de partida: suenan una vez y el tema calla mientras tanto */
  STINGS: ['victory', 'defeat'],
  trk: { set: null, buf: null, fail: false, retry: 0, cur: null, src: null, g: null, t0: 0, p0: 0, pos: {}, idx: 0, low: 0, hold: 0 },
  themeSet() {
    if ($('#overlay:not(.hidden) .ue-ed, #overlay:not(.hidden) .ue-list')) return 'editor';
    if (!G || G.demo || $('#overlay:not(.hidden) .mt')) return 'title';
    return G.hist && this.THEMES[G.hist.camp] ? G.hist.camp : 'main';
  },
  themeSync() {
    const T = this.trk; if (!this.ac || location.protocol === 'file:') return;
    if (!this.on || !this.musicOn) { this.themePlay(null); this.stingStop(); return; }
    this.stingLoad();
    const set = this.themeSet(), now = performance.now();
    if (T.set !== set || (T.fail && now > T.retry)) {
      this.themePlay(null); T.set = set; T.buf = null; T.fail = false; T.pos = {}; T.idx = 0; T.low = 0;
      Promise.all(this.THEMES[set].map(n => fetch('audio/themes/' + n + '.mp3').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
        .then(ab => new Promise((ok, ko) => { const p = new OfflineAudioContext(1, 1, 32000).decodeAudioData(ab, ok, ko); if (p && p.catch) p.catch(ko); })).then(b => [n, b])))
        .then(l => { if (T.set === set) { T.buf = Object.fromEntries(l); this.themeSync(); } })
        .catch(() => { if (T.set === set) { T.fail = true; T.retry = performance.now() + 30000; } });
    }
    if (!T.buf) return;
    if (now < T.hold) { this.themePlay(null); return; }   // suena una ráfaga de fin de partida
    const l = musicLevel(), w = Math.min(l >= 3 ? 2 : l > 0 ? 1 : 0, this.THEMES[set].length - 1);
    if (w >= T.idx) { T.idx = w; T.low = 0; } else if (!T.low) T.low = now; else if (now - T.low > 8000) { T.idx = w; T.low = 0; }   // una pausa breve no cambia de tema
    this.themePlay(this.THEMES[set][T.idx]);
  },
  themePlay(n) {   // fundido cruzado; cada tema retoma donde se quedó
    const T = this.trk, ac = this.ac; if (T.cur === n) return; const t = ac.currentTime;
    if (T.src) {
      const L = this.LOOP[T.cur], off = T.p0 + (t - T.t0);
      T.pos[T.cur] = L ? (off < 1 + L ? off : 1 + (off - 1) % L) : off % T.src.buffer.duration;
      T.g.gain.cancelScheduledValues(t); T.g.gain.setTargetAtTime(0, t, n ? .6 : .08); T.src.stop(t + 4); T.src = null;
    }
    T.cur = n; if (!n) return;
    const L = this.LOOP[n], s = T.src = ac.createBufferSource(), g = T.g = ac.createGain(), p = T.pos[n] || (L ? 1 : 0); s.buffer = T.buf[n]; s.loop = true;
    if (L) { s.loopStart = 1; s.loopEnd = 1 + L; }
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(.35, t, .6); s.connect(g); g.connect(ac.destination); s.start(t, p); T.t0 = t; T.p0 = p;
  },
  stb: null, stSrc: null,
  stingLoad() {   // se precargan con el primer tema: al ganar o perder suenan sin espera
    if (this.stb) return; this.stb = {};
    this.STINGS.forEach(n => fetch('audio/themes/' + n + '.mp3').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, ko) => { const p = new OfflineAudioContext(1, 1, 32000).decodeAudioData(ab, ok, ko); if (p && p.catch) p.catch(ko); }))
      .then(b => { this.stb[n] = b; }).catch(() => { /* sin ráfaga: quedan los tonos sintéticos */ }));
  },
  sting(n) {
    const ac = this.ac, b = this.stb && this.stb[n]; if (!ac || !b || !this.on || !this.musicOn) return;
    this.stingStop(); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .4;
    s.connect(g); g.connect(ac.destination); s.start(); this.stSrc = s;
    s.onended = () => { if (this.stSrc === s) { this.stSrc = null; this.trk.hold = 0; } };
    this.trk.hold = performance.now() + b.duration * 1000; this.themePlay(null);
  },
  stingStop() { if (this.stSrc) { try { this.stSrc.stop(); } catch (e) { /* ya parado */ } this.stSrc = null; } this.trk.hold = 0; },
  musicStart() {
    if (!this.ac || this.mus) return;
    this.mus = { step: 0, next: this.ac.currentTime + .2, lvl: 0, timer: setInterval(() => this.musicSched(), 100) };
  },
  musicSched() {
    const m = this.mus, ac = this.ac; if (!m || !ac) return;
    if (!this.on || !this.musicOn || ac.state !== 'running') { m.next = ac.currentTime + .2; return; }
    if (this.trk.set && !this.trk.fail) { m.next = ac.currentTime + .2; return; }   // suena (o está cargando) un tema grabado
    if (this.smp && !this.smp.ready && !this.smp.failed) { m.next = ac.currentTime + .2; return; }   // esperando a los samples (≈1 s)
    if (m.next < ac.currentTime - .4) m.next = ac.currentTime + .1;   // tras un bloqueo del hilo no se recuperan los pasos perdidos (evita una avalancha de osciladores)
    const real = this.smp && this.smp.ready;
    while (m.next < ac.currentTime + .3) { this.musicBar(m.next); const d = 60 / [76, 88, 100, 116][m.lvl] / 4; real ? this.musicStepS(m.step++, m.next, d, m.lvl) : this.musicStep(m.step++, m.next, d, m.lvl); m.next += d; }
  },
  mtone(f, t, len, type, vol, atk, lp) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    let n = o; if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); n = q; }
    n.connect(g); g.connect(this.mbus); o.start(t); o.stop(t + len + .05);
  },
  /* Tema propio de C2 HELL (re menor, 8 compases: Dm Dm Bb C Dm Dm Bb A). Gancho tipo toque de corneta: la4→re5 + descenso.
     Niveles de intensidad: 0 planificación (pad + flauta), 1 ops en calma (+corno, bajo, timbal), 2 amenazas (+caja, bombo, charles), 3 crítico (+cuerdas, redoble) */
  THEME: {
    root: [50, 50, 46, 48, 50, 50, 46, 45],
    chord: [[62, 65, 69], [62, 65, 69], [58, 62, 65], [60, 64, 67], [62, 65, 69], [62, 65, 69], [58, 62, 65], [57, 61, 64]],
    mel: [
      [[0, 69, 2], [2, 74, 6], [8, 72, 2], [10, 70, 2], [12, 69, 4]],
      [[0, 65, 4], [4, 69, 4], [8, 74, 8]],
      [[0, 74, 4], [4, 72, 2], [6, 70, 2], [8, 72, 4], [12, 70, 2], [14, 67, 2]],
      [[0, 67, 4], [4, 72, 4], [8, 76, 4], [12, 74, 2], [14, 72, 2]],
      [[0, 69, 2], [2, 74, 6], [8, 72, 2], [10, 70, 2], [12, 69, 4]],
      [[0, 65, 4], [4, 69, 4], [8, 74, 4], [12, 77, 4]],
      [[0, 77, 4], [4, 74, 2], [6, 70, 2], [8, 74, 4], [12, 72, 4]],
      [[0, 73, 4], [4, 76, 2], [6, 73, 2], [8, 69, 8]]
    ]
  },
  mkick(t, vol) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .13);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .17); o.connect(g); g.connect(this.mbus); o.start(t); o.stop(t + .2);
  },
  msnare(t, vol) {   // caja militar: ruido filtrado + cuerpo corto
    const ac = this.ac, n = Math.floor(ac.sampleRate * .14), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
    const sr = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = 2200; q.Q.value = .8;
    g.gain.value = vol; sr.buffer = buf; sr.connect(q); q.connect(g); g.connect(this.mbus); sr.start(t);
    const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + .08);
    og.gain.setValueAtTime(vol * .5, t); og.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(og); og.connect(this.mbus); o.start(t); o.stop(t + .1);
  },
  mtimp(t, f, vol) {   // timbal
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + .12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(g); g.connect(this.mbus); o.start(t); o.stop(t + 1);
  },
  mbrass(f, t, len, vol) {   // corno sintético: dos dientes de sierra desafinados con filtro
    this.mtone(f, t, len, 'sawtooth', vol, .035, 1700); this.mtone(f * 1.006, t, len, 'sawtooth', vol * .8, .045, 1500);
  },
  musicStep(i, t, d, lvl) {
    const TH = this.THEME, bar = Math.floor(i / 16) % 8, pass = Math.floor(i / 128), s = i % 16, f = n => 440 * Math.pow(2, (n - 69) / 12);
    const ch = TH.chord[bar], root = TH.root[bar];
    // pad armónico: un acorde por compás
    if (s === 0) { for (const n of ch) { this.mtone(f(n), t, d * 16, 'triangle', lvl === 0 ? .05 : .04, .5, 900); this.mtone(f(n) * 1.004, t, d * 16, 'sawtooth', .01, .7, 700); } }
    // melodía: flauta suave en 0, corno desde 1; octava alta en las vueltas impares con amenazas
    for (const m of TH.mel[bar]) if (m[0] === s) {
      const len = d * m[2] * .95;
      if (lvl === 0) { this.mtone(f(m[1]), t, len, 'triangle', .09, .04, 2600); this.mtone(f(m[1] + 12), t, len, 'sine', .02, .05, 0); }
      else { this.mbrass(f(m[1]), t, len, lvl >= 2 ? .048 : .04); if (lvl >= 2 && pass % 2 === 1) this.mtone(f(m[1] + 12), t, len, 'square', .012, .03, 2500); }
    }
    if (lvl === 0) { if (s === 8 && bar % 2 === 1) this.mtone(f(root + 24), t, d * 8, 'sine', .03, .01, 0); return; }
    // bajo
    if (lvl === 1 && (s === 0 || s === 8)) this.mtone(f(root), t, d * 6, 'triangle', .13, .02, 420);
    if (lvl >= 2 && s % 2 === 0) this.mtone(f(root + (s % 8 === 6 ? 7 : 0)), t, d * 1.8, 'triangle', lvl === 3 && s % 4 === 0 ? .16 : .12, .015, 420);
    // percusión
    if (s === 0 && bar % 2 === 0) this.mtimp(t, 70, .22);
    if (lvl === 1 && (s === 0 || s === 8)) this.mkick(t, .12);
    if (lvl >= 2 && (s === 0 || s === 8 || s === 10 || (lvl >= 3 && (s === 3 || s === 6 || s === 14)))) this.mkick(t, lvl >= 3 ? .2 : .16);
    if (s === 4 || s === 12) this.msnare(t, lvl >= 2 ? .13 : .07);
    if (lvl >= 2 && s === 15) this.msnare(t, .05);
    if (lvl >= 3 && bar % 4 === 3 && s >= 12) this.msnare(t, .05 + (s - 12) * .02);   // redoble de cierre de frase
    if (lvl >= 2 && s % 2 === 1) this.mnoise(t, .03, lvl >= 3 ? .02 : .014);
    if (lvl >= 2 && s === 0 && bar === 0) this.mnoise(t, .5, .03);   // platillo al inicio de la vuelta
    // cuerdas en ostinato (nivel crítico)
    if (lvl >= 3 && s % 2 === 0) this.mtone(f(ch[(s / 2) % 3] - 12), t, d * 1.7, 'sawtooth', .018, .01, 1500);
  },
  /* ---- Instrumentos reales: samples CC0 de VSCO 2 Community Edition (audio/mus/*.mp3, mono 32 kHz). Cada nota usa la muestra más cercana,
     afinada con playbackRate (±3-5 semitonos), con reverb de sala y compresor en el bus de música. Si no cargan, suena el sintetizador de arriba. ---- */
  SMP_MAP: { horn: [50, 53, 57, 60], tpt: [67, 74, 81, 84], vln: [69, 76, 83], vla: [62, 69], vc: [50, 60, 67], cb: [45, 52], spc: [50, 57, 74], fl: [76, 81, 84], tim: [30, 35, 37, 40] },
  SMP_ONE: ['sn_p', 'sn_mp', 'sn_f', 'sn_rim', 'bd_mp', 'bd_ff', 'cym'],
  smp: null, rev: null,
  loadSamples() {
    if (this.smp || !this.ac) return;
    const S = this.smp = { buf: {}, ready: false, failed: false }, ac = this.ac, names = [];
    if (location.protocol === 'file:') { S.failed = true; return; }   // fetch() no funciona desde file://: se usa el sintetizador
    for (const k in this.SMP_MAP) this.SMP_MAP[k].forEach(m => names.push(k + '_' + m));
    this.SMP_ONE.forEach(n => names.push(n));
    const dec = ab => new Promise((ok, ko) => { const p = ac.decodeAudioData(ab, ok, ko); if (p && p.catch) p.catch(ko); });
    Promise.all(names.map(n => fetch('audio/mus/' + n + '.mp3').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(dec).then(b => { S.buf[n] = b; })))
      .then(() => { this.setupRev(); S.ready = true; })
      .catch(() => { S.failed = true; });   // sin samples → sintetizador
  },
  setupRev() {
    const ac = this.ac; if (this.rev || !this.mbus) return;
    const len = Math.floor(ac.sampleRate * 2.2), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const cv = ac.createConvolver(), w = ac.createGain(), comp = ac.createDynamicsCompressor();
    cv.buffer = ir; w.gain.value = .3; comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .01; comp.release.value = .25;
    this.mbus.gain.value = .16;   // los samples vienen normalizados: se baja el bus para que la música quede por debajo de los efectos
    try { this.mbus.disconnect(); } catch (e) { /* ya desconectado */ }
    this.mbus.connect(comp); this.mbus.connect(cv); cv.connect(w); w.connect(comp); comp.connect(ac.destination); this.rev = cv;
  },
  sv(inst, midi, t, len, vol, atk, rel) {   // nota con sample: sostenida hasta t+len y luego relajación
    const S = this.smp; if (!S || !S.ready) return;
    const set = this.SMP_MAP[inst]; let best = set[0]; for (const m of set) if (Math.abs(m - midi) < Math.abs(best - midi)) best = m;
    const buf = S.buf[inst + '_' + best]; if (!buf) return;
    const ac = this.ac, src = ac.createBufferSource(), g = ac.createGain(), rate = Math.pow(2, (midi - best) / 12);
    src.buffer = buf; src.playbackRate.value = rate;
    len = Math.max(.05, Math.min(len, buf.duration / rate - rel - .08));
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.setValueAtTime(vol, t + Math.max(atk, len)); g.gain.exponentialRampToValueAtTime(.0001, t + len + rel);
    src.connect(g); g.connect(this.mbus); src.start(t); src.stop(t + len + rel + .05);
  },
  sp(name, t, vol) {   // golpe de percusión (one-shot)
    const S = this.smp, b = S && S.buf[name]; if (!b) return;
    const ac = this.ac, src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; g.gain.value = vol; src.connect(g); g.connect(this.mbus); src.start(t);
  },
  musicStepS(i, t, d, lvl) {   // mismo tema y niveles que musicStep, con instrumentos reales
    const TH = this.THEME, bar = Math.floor(i / 16) % 8, pass = Math.floor(i / 128), s = i % 16, bl = d * 16, ch = TH.chord[bar], root = TH.root[bar];
    // cuerdas: un acorde por compás (violas ≥ do4, chelos por debajo) y contrabajo en la fundamental
    if (s === 0) {
      for (const n of ch) this.sv(n >= 61 ? 'vla' : 'vc', n, t, bl * .96, lvl === 0 ? .5 : .4, .5, .6);
      if (lvl >= 1) this.sv('cb', root, t, bl * .96, .5, .3, .5);
    }
    // melodía: flauta en planificación; trompeta + trompa (octava grave) en operación; violines una octava arriba con amenazas
    for (const m of TH.mel[bar]) if (m[0] === s) {
      const len = d * m[2] * .97;
      if (lvl === 0) this.sv('fl', m[1] + 12, t, len, .5, .07, .3);
      else {
        this.sv('tpt', m[1], t, len, lvl >= 2 ? .62 : .5, .03, .14);
        this.sv('horn', m[1] - 12, t, len, .55, .05, .2);
        if (lvl >= 2) this.sv('vln', m[1] + 12, t, len, .3, .08, .25);
      }
    }
    if (lvl === 0) return;
    // bajo en staccato (spiccato de chelos): corcheas desde nivel 2; semicorcheas alternando con notas del acorde en nivel 3
    if (lvl >= 2 && s % 2 === 0) this.sv('spc', root + (s % 8 === 6 ? 7 : 0), t, .1, s % 4 === 0 ? .55 : .42, .004, .08);
    if (lvl >= 3 && s % 2 === 1) this.sv('spc', ch[((s - 1) / 2) % 3] - 12, t, .08, .28, .004, .07);
    // percusión
    if (s === 0 && bar % 2 === 0) this.sv('tim', root - 12, t, 2.2, lvl >= 2 ? .85 : .6, .002, .7);
    if (lvl >= 3 && s % 4 === 0 && s > 0) this.sv('tim', root - 12, t, .4, .45, .002, .3);
    if (lvl >= 2 && (s === 0 || s === 8 || (lvl >= 3 && (s === 6 || s === 10)))) this.sp(s === 0 && bar % 2 === 0 ? 'bd_ff' : 'bd_mp', t, .5);
    if (s === 4 || s === 12) this.sp(lvl >= 3 ? 'sn_f' : lvl === 2 ? 'sn_mp' : 'sn_p', t, lvl >= 2 ? .85 : .6);
    if (lvl >= 2 && s === 15) this.sp('sn_p', t, .4);
    if (lvl >= 3 && s % 2 === 1 && s !== 15) this.sp('sn_p', t, .22);
    if (lvl >= 3 && bar % 4 === 3 && s >= 12) this.sp(s === 15 ? 'sn_rim' : 'sn_mp', t, .4 + (s - 12) * .15);   // redoble de cierre de frase
    if (lvl >= 2 && s === 0 && bar === 0) this.sp('cym', t, .45);
  },
  mnoise(t, len, vol) {
    const ac = this.ac, n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const sr = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'highpass'; q.frequency.value = 6000; g.gain.value = vol; sr.buffer = buf; sr.connect(q); q.connect(g); g.connect(this.mbus); sr.start(t);
  },
  setMusic(l) { const m = this.mus; if (!m) return; m.want = l; if (l >= m.lvl) m.low = null; },
  musicBar(t) {   // la intensidad cambia solo a principio de compás; sube al momento y baja tras 3 s de calma
    const m = this.mus; if (m.step % 16 || m.want === undefined || m.want === m.lvl) return;
    if (m.want > m.lvl) m.lvl = m.want; else if (m.low == null) m.low = t; else if (t - m.low >= 3) { m.lvl = m.want; m.low = null; }
  },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, .5, 'sawtooth', .05, -20, 'lo' + i), i * 260)); this.sting('defeat'); }
};

/* ============================ LOG / HUD ============================ */
const TUT = [
  { k: 'tut.1', done: () => G.units.length >= 1 },
  { k: 'tut.2', done: () => G.units.length >= 2 },
  { k: 'tut.3', done: () => G.air.some(a => a.moved) },
  { k: 'tut.4', done: () => G.phase === 'ops' },
  { k: 'tut.5', done: () => G.air.some(a => a.state !== 'hangar') },
  { k: 'tut.6', done: () => UI.tab === 'rad' },
  { k: 'tut.7', done: () => (G.sel && G.sel.kind === 'threat') || G.t > 25 }
];
function tutShow() {
  if (!G || !G.tut) return; const st = TUT[G.tut.i]; if (!st) { endTut(); return; }
  setHint(tr('tut.head', { i: G.tut.i + 1, n: TUT.length }) + tr(st.k), 'tut');
}
function tutTick() {
  if (!G || !G.tut || G.demo) return; const st = TUT[G.tut.i];
  if (st && st.done()) { G.tut.i++; if (G.tut.i >= TUT.length) endTut(); else if (UI.mode === 'idle') tutShow(); }
}
function endTut() { if (G) G.tut = null; SET.tutDone = true; saveSet(); if ($('#hint').dataset.key === 'tut') setHint(null); }
/* ============================ TUTORIAL: nivel guiado ============================ */
// Nivel especial (mode 'tut') con ventanas emergentes que explican y exigen cada acción. Las oleadas son suaves y deterministas y la partida
// se pausa mientras se espera una acción que requiere calma. Se puede omitir en cualquier momento.
const crect = el => { const r = el && el.getBoundingClientRect(); return r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
const mapPt = (x, y, r) => { const b = cv.getBoundingClientRect(), sx = b.left + x * view.s + view.ox, sy = b.top + y * view.s + view.oy; return { x: sx - r, y: sy - r, w: r * 2, h: r * 2 }; };
const firstTracked = () => G.threats.find(t => t.alive && t.tracked && !hitChip(t.x * view.s + view.ox, t.y * view.s + view.oy));   // si una ficha de avión lo tapa, tocarlo elegiría el avión
const chipOf = type => (G.chips || []).find(c => c.a.type === type && c.a.state === 'hangar');
const chipRect = c => { if (!c) return null; const b = cv.getBoundingClientRect(); return { x: b.left + c.x, y: b.top + c.y, w: c.w, h: c.h }; };
function tutPicketPoint() {
  if (!G) return null;
  if (!G.tutPicketPoint) {
    const cap = G.assets.find(a => a.type === 'capital') || G.assets[0];
    if (cap) G.tutPicketPoint = { x: clamp(cap.x, 40, WW - 40), y: clamp(cap.y - 180, 40, WH - 40) };
  }
  return G.tutPicketPoint || null;
}
function tutSilentEmitter() {
  const p = tutPicketPoint(); if (!G || !p) return null;
  const live = emitters();
  if (G.tutSilentEmitter && live.includes(G.tutSilentEmitter)) return G.tutSilentEmitter;
  const away = live.filter(e => dst(e.x, e.y, p.x, p.y) > 60);
  const pool = away.length ? away : live;
  pool.sort((a, b) => dst(b.x, b.y, p.x, p.y) - dst(a.x, a.y, p.x, p.y));
  G.tutSilentEmitter = pool[0] || null;
  return G.tutSilentEmitter;
}
function tutSilentEmitterCard() { const e = tutSilentEmitter(), ref = e && emRefs.find(q => q.e === e); return crect(ref && ref.el); }
/* Lo que señala la lección cambia según lo que el jugador ya ha hecho: tarjeta o ficha → botón → punto del mapa. */
const tutArmed = id => UI.mode !== 'idle' && !!UI.spec && UI.spec.id === id;
const tutFinger = r => { if (r && UI.touch) r.y += GHOST_UP; return r; };   // con el dedo la unidad cae GHOST_UP px por encima: se señala dónde tocar, no dónde cae
function tutSpot(id) {   // punto válido y cómodo junto a la capital, con ella dentro del alcance
  const cap = G.assets.find(a => a.type === 'capital') || G.assets[0], D = SAM[id]; if (!cap) return null;
  const key = [id, view.s, view.ox, view.oy, G.units.length, !!UI.touch].join(); if (G.tutSpot && G.tutSpot.key === key) return G.tutSpot.p;
  const up = UI.touch ? GHOST_UP / view.s : 0; let p = null;
  for (const land of [true, false]) for (let r = 30; r <= D.range * .85 && !p; r += 5) for (let k = 0; k < 16 && !p; k++) {
    const x = cap.x + Math.cos(k * Math.PI / 8) * r, y = cap.y + Math.sin(k * Math.PI / 8) * r, sx = x * view.s + view.ox, sy = (y + up) * view.s + view.oy;
    if (sx > 60 && sx < view.w - 60 && sy > 50 && sy < view.h - 30 && validPlace(x, y, D) && (!land || onLand(x, y + up))) p = { x, y };   // a 60 px del borde: fuera de los botones del mapa
  }
  G.tutSpot = { key, p }; return p;
}
function tutZoom() {   // en pantallas pequeñas el hueco válido junto a la capital mide unos pocos píxeles: se amplía el mapa para poder acertar con el dedo
  const cap = G.assets.find(a => a.type === 'capital'); if (!cap || view.s >= .5) return;
  zoomAt(view.zoom * .55 / view.s, cap.x * view.s + view.ox, cap.y * view.s + view.oy);
  panBy(view.w / 2 - (cap.x * view.s + view.ox), view.h / 2 - (cap.y * view.s + view.oy));
}
function tutPlace(id) {
  if (tutArmed(id)) { const p = tutSpot(id); if (p) return tutFinger(mapPt(p.x, p.y, 22)); }
  return crect(cardRefs[id] && cardRefs[id].el);
}
function panelBtn(q) {   // botón del panel, desplazándolo a la vista si ha quedado fuera
  const p = $('#panel:not(.hidden)'), b = p && $('[data-a=' + q + ']', p); if (!b) return null;
  const r = b.getBoundingClientRect(), z = p.getBoundingClientRect(); if (r.bottom > z.bottom + 1 || r.top < z.top - 1) b.scrollIntoView({ block: 'nearest' }); return crect(b);
}
function tutPlane(type, point) {   // ficha del avión → PLANIFICAR/ORDENAR SALIDA en su panel → destino
  if (tutArmed(type)) return point();
  if (G.sel && G.sel.kind === 'air' && G.sel.ref.type === type) { const b = panelBtn('sortie'); if (b) return b; }
  return chipRect(chipOf(type));
}
const TUTORIALS = [
  { id: 'basic', title: 'tt.lesson.basic.title', desc: 'tt.lesson.basic.desc' },
  { id: 'air', title: 'tt.lesson.air.title', desc: 'tt.lesson.air.desc' },
  { id: 'spectrum', title: 'tt.lesson.spectrum.title', desc: 'tt.lesson.spectrum.desc' },
  { id: 'naval', title: 'nt.title', desc: 'nt.desc', free: true }   // independiente: enseña el mando de buques de la campaña del Atlántico
];
if (!SET.tutorialProgress || typeof SET.tutorialProgress !== 'object') {
  SET.tutorialProgress = SET.tutDone ? { basic: true, air: true, spectrum: true } : {};
}
/* Lección naval: escena de prácticas (K.training en hist/atlantic.js) con una corbeta, un submarino y dos blancos inofensivos que aparecen cuando toca. */
const ntU = id => G.units.find(u => u.sea && u.def.id === id), ntFoe = n => G.sea.foes.find(f => f.name === n), ntSel = u => !!u && !!G.sel && G.sel.ref === u;
const ntXY = p => ({ x: p[0], y: WH / 2 + p[1] }), ntSpot = p => { const q = ntXY(p); return mapPt(q.x, q.y, 22); }, ntShip = u => u ? mapPt(u.x, u.y, 24) : null;
const NTP = { p1: [420, -170], p2: [430, -60], scr: [440, -200], amb: [700, -165] };
function ntBtn(u, q) {   // botón del panel del buque; si el panel está cerrado, señala el buque para volver a abrirlo
  return ntSel(u) && panelBtn(q) || ntShip(u);
}
const ntGoes = (u, p) => { const q = ntXY(p), e = u && u.order === 'path' && u.path[u.path.length - 1]; return !!e && dst(e[0], e[1], q.x, q.y) < 60; };
const ntNear = (u, p, d) => { const q = ntXY(p); return dst(u.x, u.y, q.x, q.y) < d; };
function ntSpawn(kind, name, x, dy, o) { const N = G.sea; if (!ntFoe(name) && !N.pend.some(q => q.name === name)) N.pend.push({ k: kind, name, x, y: WH / 2 + dy, t: N.t, o }); }
const ntLoop = (a, b) => Array.from({ length: 80 }, (_, i) => i % 2 ? a : b);
const TUTORIAL_STEPS = {
  naval: [
    { id: 'intro', k: 'nt.intro', info: true, tab: 'def', target: () => ntShip(ntU('esc')), enter: () => { const e = ntU('esc'), s = ntU('sub'); e.sonar = 'pas'; e.chase = false; s.roe = 'hold'; NV.stop(s); } },
    { id: 'start', k: 'nt.start', act: true, target: () => crect($('#btn-start')), done: () => G.phase === 'ops' },
    { id: 'nsel', k: 'nt.sel', act: true, pause: true, target: () => ntShip(ntU('esc')), done: () => ntSel(ntU('esc')) },
    { id: 'nmove', k: 'nt.move', act: true, pause: true, target: () => ntSel(ntU('esc')) ? ntSpot(NTP.p1) : ntShip(ntU('esc')), done: () => ntGoes(ntU('esc'), NTP.p1) },
    { id: 'nroute', k: 'nt.route', act: true, pause: true, target: () => ntSel(ntU('esc')) && ntU('esc').add ? ntSpot(NTP.p2) : ntBtn(ntU('esc'), 'add'), done: () => ntU('esc').path.length > 1 },
    { id: 'nform', k: 'nt.form', act: true, pause: true, target: () => ntBtn(ntU('esc'), 'rejoin'), done: () => ntU('esc').order === 'escort' },
    { id: 'nscreen', k: 'nt.screen', act: true, pause: true, enter: () => { ntU('esc').add = false; ntSpawn('uboat', 'T-1', 515, -220, { ai: 'dived', depth: 1, torp: 0, hp: 40, path: ntLoop([515, -220], [555, -195]) }); const q = ntXY([525, -215]); G.sea.datums.push({ x: q.x, y: q.y, r: 60, t: 0 }); renderPanel(); }, target: () => ntSel(ntU('esc')) ? ntSpot(NTP.scr) : ntShip(ntU('esc')), done: () => ntGoes(ntU('esc'), NTP.scr) },
    { id: 'ngo', k: 'nt.go', wait: true, run: true, target: () => ntSpot(NTP.scr), done: () => ntNear(ntU('esc'), NTP.scr, 14) || ntU('esc').order !== 'path' },
    { id: 'nsonar', k: 'nt.sonar', act: true, pause: true, target: () => ntBtn(ntU('esc'), 'sonar'), done: () => ntU('esc').sonar === 'act' },
    { id: 'nping', k: 'nt.ping', wait: true, run: true, done: () => { const f = ntFoe('T-1'), u = ntU('esc'); if (f && !f.tracked && u.order === 'hold' && dst(u.x, u.y, f.x, f.y) > 85) NV.move(G.sea, u, (u.x + f.x) / 2, (u.y + f.y) / 2); return !f || f.tracked; } },
    { id: 'nhunt', k: 'nt.hunt', act: true, pause: true, target: () => { const f = ntFoe('T-1'); return ntSel(ntU('esc')) && f ? mapPt(f.x, f.y, 24) : ntShip(ntU('esc')); }, done: () => !ntFoe('T-1') || ntU('esc').foe === ntFoe('T-1') },
    { id: 'nkill', k: 'nt.kill', wait: true, run: true, done: () => { const f = ntFoe('T-1'), u = ntU('esc'); if (u.dc < 3) u.dc = u.dcMax; u.roe = 'free'; if (f && f.tracked && u.order !== 'attack') NV.attack(u, f); return !f; } },
    { id: 'nscatter', k: 'nt.scatter', info: true, pause: true, target: () => mapPt(G.sea.c.x, G.sea.c.y, 70 * view.s + 14) },
    { id: 'nsub', k: 'nt.sub', act: true, pause: true, enter: () => ntSpawn('raider', 'T-2', 790, -220, { hp: 150, spd: 4, path: ntLoop([790, -110], [790, -220]) }), target: () => ntShip(ntU('sub')), done: () => ntSel(ntU('sub')) },
    { id: 'ndepth', k: 'nt.depth', act: true, pause: true, target: () => ntBtn(ntU('sub'), 'depth][data-t="1"'), done: () => ntU('sub').dWant === 1 },
    { id: 'nambush', k: 'nt.ambush', act: true, pause: true, target: () => ntSel(ntU('sub')) ? ntSpot(NTP.amb) : ntShip(ntU('sub')), done: () => ntGoes(ntU('sub'), NTP.amb) },
    { id: 'ngo2', k: 'nt.go2', wait: true, run: true, target: () => ntSpot(NTP.amb), done: () => ntHush() && (ntNear(ntU('sub'), NTP.amb, 24) || ntU('sub').order !== 'path') },
    { id: 'nsilent', k: 'nt.silent', act: true, pause: true, target: () => ntBtn(ntU('sub'), 'stop'), done: () => ntU('sub').order === 'hold' },
    { id: 'naim', k: 'nt.aim', act: true, pause: true, target: () => { const f = ntFoe('T-2'); return ntSel(ntU('sub')) && f ? mapPt(f.x, f.y, 24) : ntShip(ntU('sub')); }, done: () => ntHush() && ntU('sub').foe === ntFoe('T-2') },
    { id: 'nfire', k: 'nt.fire', act: true, pause: true, target: () => ntBtn(ntU('sub'), 'fire'), done: () => ntU('sub').roe === 'free' },
    { id: 'nhit', k: 'nt.hit', wait: true, run: true, target: () => { const f = ntFoe('T-2'); return f ? mapPt(f.x, f.y, 24) : null; }, done: () => { const f = ntFoe('T-2'), u = ntU('sub'); ntHush(); u.roe = 'free'; if (u.torp < 2) u.torp = 8; if (f && f.tracked && u.order !== 'attack') NV.attack(u, f); return !f || f.hp < f.maxhp; } },
    { id: 'ndive', k: 'nt.dive', act: true, pause: true, target: () => ntBtn(ntU('sub'), 'depth][data-t="2"'), done: () => ntU('sub').dWant === 2 },
    { id: 'nend', k: 'nt.end', info: true, pause: true }
  ],
  basic: [
    { id: 'intro', info: true },
    { id: 'sam', act: true, tab: 'def', enter: tutZoom, target: () => tutPlace('shorad'), done: () => G.units.some(u => u.def.id === 'shorad') },
    { id: 'gun', act: true, tab: 'def', target: () => tutPlace('gun'), done: () => { const a = G.assets.find(q => q.type === 'capital'); return !!a && G.units.some(u => u.def.id === 'gun' && dst(u.x, u.y, a.x, a.y) <= u.def.range); } },
    { id: 'start', act: true, enter: () => { resetZoom(); hidePanel(); }, target: () => crect($('#btn-start')), done: () => G.phase === 'ops' },
    { id: 'wait', wait: true, done: () => !!firstTracked() || G.over },
    { id: 'symbols', info: true, pause: true, target: () => { const t = firstTracked(); return t ? mapPt(t.x, t.y, 26) : null; } },
    { id: 'sel', act: true, pause: true, target: () => { const t = firstTracked(); return t ? mapPt(t.x, t.y, 26) : null; }, done: () => G.sel && G.sel.kind === 'threat' }
  ],
  air: [
    { id: 'fleet', info: true, tab: 'air', target: () => crect($('#cards')) },
    { id: 'plan', act: true, tab: 'air', enter: tutZoom, target: () => tutPlane('e2', () => { const p = tutPicketPoint(); return p && tutFinger(mapPt(p.x, p.y, 25)); }), done: () => { const p = tutPicketPoint(); return !!p && G.plannedAir.some(q => q.type === 'e2' && q.kind === 'aew' && dst(q.x, q.y, p.x, p.y) <= 100); } },
    { id: 'start', act: true, enter: () => { resetZoom(); hidePanel(); }, target: () => crect($('#btn-start')), done: () => G.phase === 'ops' },
    { id: 'wait', wait: true, done: () => !!firstTracked() || G.over },
    { id: 'symbols', info: true, pause: true, target: () => { const t = firstTracked(); return t ? mapPt(t.x, t.y, 26) : null; } },
    { id: 'sel', act: true, pause: true, target: () => { const t = firstTracked(); return t ? mapPt(t.x, t.y, 26) : null; }, done: () => G.sel && G.sel.kind === 'threat' },
    { id: 'int', act: true, pause: true, enter: () => hidePanel(), target: () => tutPlane('f16', () => { const t = firstTracked(); return t && mapPt(t.x, t.y, 26); }), done: () => G.air.some(a => a.type === 'f16' && a.mission && a.mission.kind === 'int') }
  ],
  spectrum: [
    { id: 'rad', act: true, target: () => crect($('.tab[data-tab=rad]')), done: () => UI.tab === 'rad' },
    { id: 'emit', act: true, target: () => tutSilentEmitterCard() || crect($('#cards .card.em:not(.master)') || $('#cards')), done: () => { const e = tutSilentEmitter(); return !!e && !isEmitting(e) && emitters().some(q => q !== e && isEmitting(q)); } },
    { id: 'start', act: true, target: () => crect($('#btn-start')), done: () => G.phase === 'ops' },
    { id: 'wait', wait: true, done: () => !!firstTracked() || G.over },
    { id: 'symbols', info: true, pause: true, target: () => { const t = firstTracked(); return t ? mapPt(t.x, t.y, 26) : null; } },
    { id: 'sel', act: true, pause: true, target: () => { const t = firstTracked(); return t ? mapPt(t.x, t.y, 26) : null; }, done: () => G.sel && G.sel.kind === 'threat' },
    { id: 'int', act: true, pause: true, enter: () => hidePanel(), target: () => tutPlane('f16', () => { const t = firstTracked(); return t && mapPt(t.x, t.y, 26); }), done: () => G.air.some(a => a.type === 'f16' && a.mission && a.mission.kind === 'int') }
  ]
};
function ntHush() { const f = ntFoe('T-2'); if (f) f.cdG = 99; return true; }   // el buque blanco no dispara
const TSTEPS = TUTORIAL_STEPS.basic;
const activeTutorialSteps = () => TUTORIAL_STEPS[G && G.cfg && G.cfg.lesson] || TUTORIAL_STEPS.basic;
const coachEl = () => $('#coach');
function coachStart() { G.coach = { i: 0, lesson: G.cfg && G.cfg.lesson || 'basic' }; coachShow(); }
function coachHide() { const c = coachEl(); if (c) c.classList.add('hidden'); }
function coachShow() {
  const steps = activeTutorialSteps(), c = coachEl(), st = steps[G.coach.i]; if (!c || !st) return;
  if (st.tab && UI.tab !== st.tab) { UI.tab = st.tab; buildDock(); }
  if (st.enter) st.enter();
  if (st.pause && G.phase === 'ops' && G.speed > 0) { G.coachSpd = G.speed; setSpeed(0); }
  if (st.run && G.phase === 'ops' && G.speed === 0) { G.apz = 0; setSpeed(1); }
  c.innerHTML = '<div id="coach-hl"></div><div id="coach-card"><div class="ch"><b>' + tr('tt.head', { i: G.coach.i + 1, n: steps.length }) + '</b><button class="cskip" data-a="cskip">' + tr('tt.skip') + '</button></div>' +
    '<h3 aria-level="2">' + tr((st.k || 'tt.' + st.id) + '.t') + '</h3><p>' + tr((st.k || 'tt.' + st.id) + '.d') + '</p>' + (st.info ? '<button class="big go" data-a="cnext">' + tr('tt.next') + '</button>' : '<div class="cwait">' + (st.act ? tr('tt.doit') : tr('tt.wait')) + '</div>') + '</div>';
  c.classList.remove('hidden'); c.dataset.i = G.coach.i;
  const nx = $('[data-a=cnext]', c); if (nx) nx.onclick = () => coachNext();
  $('[data-a=cskip]', c).onclick = () => coachEnd(true);
  SND.ping(); coachLayout();
}
function coachLayout() {
  const c = coachEl(); if (!c || !G || !G.coach) return; const st = activeTutorialSteps()[G.coach.i]; if (!st) return;
  const r = st.target && st.target(), map = crect($('#mapwrap')), hl = $('#coach-hl', c), card = $('#coach-card', c); if (!hl || !card) return;
  if (r) { hl.style.cssText = 'display:block;left:' + (r.x - 5) + 'px;top:' + (r.y - 5) + 'px;width:' + (r.w + 10) + 'px;height:' + (r.h + 10) + 'px'; } else hl.style.display = 'none';
  const h = card.getBoundingClientRect().height, maxTop = Math.max(8, innerHeight - h - 8), mapTop = map ? map.y + 8 : 8, mapBottom = map ? map.y + map.h - h - 8 : maxTop;
  const top = clamp(mapTop, 8, maxTop), bottom = clamp(mapBottom, 8, maxTop);
  card.style.maxHeight = Math.max(110, Math.min((map && map.h || innerHeight) - 16, innerHeight * .36)) + 'px';
  const overlap = y => !!r && y < r.y + r.h + 12 && y + h > r.y - 12;
  const targetBelowCenter = !!r && map && r.y + r.h / 2 > map.y + map.h / 2;
  const preferred = targetBelowCenter ? top : bottom, alternate = targetBelowCenter ? bottom : top;
  const before = r ? clamp(r.y - h - 12, 8, maxTop) : maxTop, after = r ? clamp(r.y + r.h + 12, 8, maxTop) : bottom;
  const candidates = [...new Set(targetBelowCenter
    ? [before, preferred, alternate, after, 8, maxTop]
    : [after, preferred, alternate, before, 8, maxTop])];
  const clear = candidates.find(y => !overlap(y));
  const safest = candidates.sort((a, b) => Math.max(0, r ? r.y - (a + h) : 0, r ? a - (r.y + r.h) : 0) - Math.max(0, r ? r.y - (b + h) : 0, r ? b - (r.y + r.h) : 0)).pop();
  card.style.top = (clear == null ? safest : clear) + 'px';
  card.style.bottom = 'auto';
}
function coachNext() {
  if (!G || !G.coach) return; G.coach.i++; if (UI.mode !== 'idle') cancelMode();   // cada paso empieza sin nada seleccionado: el siguiente toque no coloca otra unidad
  if (G.coachSpd && G.phase === 'ops' && !G.over && G.speed === 0) { setSpeed(G.coachSpd); } G.coachSpd = 0;
  if (G.coach.i >= activeTutorialSteps().length) { G.coach.completed = true; const sea = !!G.sea; coachEnd(false); if (sea) endLevel(true); return; }
  coachShow();
}
function coachEnd(skipped) {
  if (G) {
    if (G.coach && G.coach.completed) { SET.tutorialProgress[G.coach.lesson] = true; if (G.coach.lesson !== 'naval') SET.tutDone = true; saveSet(); }
    G.coach = null; if (G.coachSpd && G.phase === 'ops' && !G.over) setSpeed(G.coachSpd); G.coachSpd = 0;
  }
  coachHide(); if (skipped && G && G.sea) { G.over = true; setSpeed(0); hidePanel(); showCamp('atlantic'); return; }   // la escena de prácticas no tiene partida propia que continuar
  if (skipped) { SET.tutDone = true; saveSet(); }
}
function coachTick() {
  if (!G || !G.coach || G.demo) return; const st = activeTutorialSteps()[G.coach.i]; if (!st) return;
  if (st.done && st.done()) { coachNext(); return; }
  coachLayout();
}
function tutLevel(lesson) {
  if (lesson === 'naval') { const lv = histLevel({ camp: 'atlantic', m: 0, ms: HIST.atlantic.training }); lv.diff = 'normal'; lv.tutorial = true; return lv; }
  const seed = lesson === 'air' ? 4243 : lesson === 'spectrum' ? 4244 : 4242;
  const lv = makeLevel(1, { seed, weather: 'clear', theater: 0, diff: 'normal', name: () => tr('tt.name') });
  lv.waves = lesson === 'basic'
    ? [{ t: 1, items: [{ kind: 'drone', count: 2 }], focus: false }, { t: 20, items: [{ kind: 'drone', count: 3 }], focus: false }]
    : [{ t: 1, items: [{ kind: 'drone', count: 3 }], focus: false }, { t: 24, items: [{ kind: 'drone', count: 4 }], focus: false }, { t: 46, items: [{ kind: 'drone', count: 4 }, { kind: 'cruise', count: 1 }], focus: false }];
  lv.events = []; lv.nSites = 1; lv.credits = 520; lv.income = 6; lv.fleet = lesson === 'basic' ? { f16: 1 } : lesson === 'air' ? { f16: 2, e2: 1 } : { f16: 2, e2: 1 }; lv.spawnWin = 46; lv.evasive = 0; lv.siteDef = .05; lv.tutorial = true;
  return lv;
}
function tutorialUnlocked(lesson) {
  const i = TUTORIALS.findIndex(q => q.id === lesson); if (i > 0 && TUTORIALS[i].free) return true;
  return i <= 0 || !!SET.tutorialProgress[TUTORIALS[i - 1].id];
}
function showTutorials(back) {
  const next = TUTORIALS.find(q => !SET.tutorialProgress[q.id] && tutorialUnlocked(q.id));   // un solo botón principal: la lección que toca
  const h = '<h2>' + tr('tt.hub.title') + '</h2><p>' + tr('tt.hub.intro') + '</p>' + TUTORIALS.map(q => {
    const done = !!SET.tutorialProgress[q.id], open = tutorialUnlocked(q.id), status = done ? tr('tt.lesson.done') : open ? tr('tt.lesson.available') : tr('tt.lesson.locked');
    return '<button class="big lesson-card' + (q === next ? ' go' : open ? '' : ' locked') + '" data-lesson="' + q.id + '"' + (open ? '' : ' disabled') + '><b>' + tr(q.title) + '</b><small>' + tr(q.desc) + '</small><em>' + status + '</em></button>';
  }).join('') + '<button class="big" data-a="campaign">' + tr('tt.lesson.campaign') + '</button><button class="big" data-a="back">' + tr('back') + '</button>';
  const o = showOverlay(h);
  $$('[data-lesson]', o).forEach(b => b.onclick = () => startTutorial(b.dataset.lesson));
  $('[data-a=campaign]', o).onclick = () => { SET.tutDone = true; saveSet(); showLevels(); };
  $('[data-a=back]', o).onclick = back || showMenu;
}
function startTutorial(lesson) {
  lesson = lesson || 'basic';
  if (!tutorialUnlocked(lesson)) return showTutorials();
  newGame(1, { mode: 'tut', seed: lesson === 'basic' ? 4242 : lesson === 'air' ? 4243 : 4244, lesson });
}
function showTutEnd(win) {
  const lesson = G && G.cfg && G.cfg.lesson || 'basic'; if (lesson !== 'naval') { SET.tutDone = true; saveSet(); }
  const title = TUTORIALS.find(q => q.id === lesson);
  const o = showOverlay('<h2>' + (win ? tr('tt.lesson.done') + ' · ' + tr(title ? title.title : 'tt.end.t') : tr('tt.lose.t')) + '</h2><p>' + (win ? tr(title ? title.desc : 'tt.end.d') : tr('tt.lose.d')) + '</p>' + threatOutcomesHtml(G.stats) +
    (win ? '<button class="big go" data-a="camp">' + tr('tt.end.go') + '</button><button class="big" data-a="again">' + tr('tt.again') + '</button>' : '<button class="big go" data-a="again">' + tr('tt.again') + '</button><button class="big" data-a="camp">' + tr('tt.end.go') + '</button>') + '<button class="big" data-a="lessons">' + tr('tt.hub.title') + '</button><button class="big" data-a="menu">' + tr('back.menu') + '</button>');
  $('[data-a=camp]', o).onclick = lesson === 'naval' ? () => showCamp('atlantic') : showLevels; $('[data-a=again]', o).onclick = () => startTutorial(lesson); $('[data-a=lessons]', o).onclick = () => showTutorials(showLevels); $('[data-a=menu]', o).onclick = showMenu;
}
function ttyType(d) {   // teletipo: el texto se va escribiendo, con un clic por tramo
  const full = d.textContent; d.dataset.full = full; const walker = [], w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) walker.push([n, n.nodeValue]);
  const total = full.length; let shown = 0; walker.forEach(x => x[0].nodeValue = '');
  const iv = setInterval(() => { shown = Math.min(total, shown + 3); let left = shown; for (const [node, txt] of walker) { const k = Math.max(0, Math.min(txt.length, left)); node.nodeValue = txt.slice(0, k); left -= txt.length; } if (shown % 12 === 0) SND.tone(1900, .02, 'square', .012, 0, 'tty'); if (shown >= total || !d.isConnected) clearInterval(iv); }, 28);
}
function toast(html, cls, ms) {
  const box = $('#toasts'); if (!box) return;
  const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = html; box.appendChild(d);
  if (cls === 'hist' && ERA && ERA.skin) ttyType(d);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => d.remove(), ms || 3800);
}
function banner(html) {
  const b = $('#banner'); b.innerHTML = html; b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.add('hidden'), 2750);
}
const rsLack = u => u.dcMax ? 1 - (u.ammo / u.max + u.dc / u.dcMax) / 2 : 1 - u.ammo / u.max;   // fracción que falta (los escoltas reponen también cargas de profundidad)
const rsCost = u => u.def.range ? Math.round(u.def.restock * rsLack(u)) : 0;
const rsFill = u => { G.credits -= rsCost(u); u.ammo = u.max; if (u.dcMax) u.dc = u.dcMax; u.low = false; };
function restockCost() { let c = 0; for (const u of G.units) if (u.def.range && rsLack(u) > 0) c += rsCost(u); return c; }
function restockAll() {
  if (!G || G.over) return;
  const us = G.units.filter(u => u.def.range && rsLack(u) > 0).sort((a, b) => rsLack(b) - rsLack(a)); let n = 0;
  for (const u of us) { const c = rsCost(u); if (G.credits >= c) { G.stats.spentCredits += c; rsFill(u); n++; } }
  log(n ? tr('log.restocked', { n }) : tr('log.nothingRestock'), n ? 'good' : 'warn'); refreshDock(); refreshTop();
}
function autoResupplyTick() {
  if (!G || G.over || G.phase !== 'ops' || SET.autoResupply === 'off') return;
  const threshold = SET.autoResupply === 'medium' ? .5 : .25;
  let n = 0;
  for (const u of G.units) {
    if (!u.def.range || (u.ammo >= u.max * threshold && !(u.dcMax && u.dc < u.dcMax * threshold)) || rsLack(u) <= 0) continue;
    const cost = rsCost(u);
    if (G.credits < cost) continue;
    G.stats.spentCredits += cost; rsFill(u); n++;
  }
  if (n) { const msg = tr('log.restocked', { n }); log(msg, 'good'); toast(msg, 'good', 4200); refreshDock(); refreshTop(); }
}
const LOGBUF = [];
let eventLogOpen = false;
function appendLogEntry(entry) {
  const box = $('#log'), d = document.createElement('div');
  d.textContent = entry.text; if (entry.cls) d.className = entry.cls;
  box.appendChild(d);
}
function renderLogBuffer() {
  const box = $('#log'); box.replaceChildren();
  LOGBUF.forEach(appendLogEntry); box.scrollTop = box.scrollHeight;
}
function setEventLogOpen(open) {
  eventLogOpen = typeof open === 'boolean' ? open : !eventLogOpen;
  const drawer = $('#event-drawer'), button = $('#btn-events');
  if (!eventLogOpen && drawer.contains(document.activeElement)) button.focus();
  drawer.classList.toggle('hidden', !eventLogOpen); drawer.setAttribute('aria-hidden', String(!eventLogOpen));
  button.setAttribute('aria-expanded', String(eventLogOpen));
  if (eventLogOpen) { hideRadarInfo(); renderLogBuffer(); }
}
function log(msg, cls) {
  const entry = { text: 'T+' + mmss(G ? G.t : 0) + ' ' + msg, cls: cls || '' };
  LOGBUF.push(entry); if (LOGBUF.length > 12) LOGBUF.shift();
  if (eventLogOpen) { appendLogEntry(entry); const box = $('#log'); while (box.children.length > 12) box.removeChild(box.firstChild); box.scrollTop = box.scrollHeight; }
}
function setHint(html, key) {
  const h = $('#hint'); if (G && G.coach) html = null;   // la lección ya explica el paso: dos avisos a la vez se tapan
  if (!html) { h.classList.add('hidden'); return; }
  h.innerHTML = '<div>' + html + '</div><button class="x" aria-label="' + tr('a.close') + '">' + (key === 'tut' ? tr('skip') : '✕') + '</button>';
  h.classList.remove('hidden');
  $('.x', h).onclick = () => { if (key === 'tut') { endTut(); return; } h.classList.add('hidden'); if (UI.mode !== 'idle') cancelMode(); };
  h.dataset.key = key || '';
}
function setPhase(p) {
  G.phase = p;
  $('#speeds').classList.toggle('hidden', p === 'prep'); $('#btn-start').classList.toggle('hidden', p !== 'prep');
  const ph = $('#phase'); ph.textContent = p === 'prep' ? tr('phase.prep') : tr('phase.ops'); ph.className = p;
  $$('.spd').forEach(b => { const on = +b.dataset.s === G.speed; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  refreshDock();
}
function startOps(sp) {
  if (!G || G.over || G.phase !== 'prep') return;
  const coachStep = G.coach && activeTutorialSteps()[G.coach.i];
  if (coachStep && coachStep.id !== 'start') { log(tr('log.tutPrepFirst'), 'warn'); return; }
  setPhase('ops'); banner(tr('phase.ops') + '<small>' + tr('banner.ops') + '</small>'); log(tr('log.opsStart'), 'warn');
  if ($('#hint').dataset.key === 'plan') setHint(null);
  dispatchPlannedAir();
  SND.init(); setSpeed(sp || 1);
}
function setSpeed(s) {
  if (G && G.phase === 'prep' && s > 0) { startOps(s); return; }
  if (G) G.speed = s;
  $$('.spd').forEach(b => { const on = +b.dataset.s === s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  if (s > 0 && G && G.t === 0 && $('#hint').dataset.key === 'plan') setHint(null);
  if (s > 0) SND.init();
}
function refreshTop() {
  if (!G) return;
  $('#s-level').textContent = G.mode === 'user' ? '—' : G.n;   // un nivel de jugador no tiene número (internamente n = 99)
  $('#s-wave').textContent = !G.lv.waves.length ? '—' : G.lv.endless ? String(G.waveIdx) : Math.min(G.waveIdx, G.lv.waves.length) + '/' + G.lv.waves.length;
  $('#s-time').textContent = mmss(G.t);
  const nw = G.lv.waves[G.waveIdx], sn = $('#s-next');
  sn.textContent = G.phase === 'prep' ? '—' : nw ? mmss(Math.max(0, nw.t - G.t)) : (G.threats.length || G.pending.length ? tr('hud.end') : '—');
  sn.classList.toggle('hot', G.phase === 'ops' && !!nw && nw.t - G.t < 6);
  $('#s-cred').textContent = Math.floor(G.credits);
  { const wx = $('#wx'); if (G.lv.weather !== 'clear') { wx.classList.remove('hidden'); wx.textContent = tr('wx.' + G.lv.weather).replace(PICTO, ''); } else wx.classList.add('hidden');
    { const gl = $('#goal'); if (G.goal && (G.phase === 'ops' || G.sea)) { gl.classList.remove('hidden'); gl.textContent = goalText(); gl.classList.toggle('bad', goalProgress() < 1 && (G.goal.t === 'keep' || G.goal.t === 'convoy')); } else gl.classList.add('hidden'); }
    const od = $('#ord'); if (G.order) { od.classList.remove('hidden'); od.textContent = tr('ev.orderChip', { n: G.order.asset.name, t: mmss(Math.max(0, G.order.until - G.t)) }); } else od.classList.add('hidden'); }
  const ig = integrity(), b = $('#s-integ');
  $('#s-integ-v').textContent = Math.round(ig) + '%'; b.style.width = ig + '%'; b.style.background = ig > 65 ? C.green : ig > 40 ? C.amber : C.red;
}

/* ============================ DOCK ============================ */
const cardRefs = {}, emRefs = [];
let baseCardEl = null, masterEl = null;
function readyCount(type) { return G.air.filter(a => a.type === type && a.state === 'hangar' && a.home.hp > 0).length; }
function plannedCount(type) { return G && G.plannedAir ? G.plannedAir.filter(p => p.type === type).length : 0; }
function planSlots(type) { return Math.max(0, readyCount(type) - plannedCount(type)); }
function totalCount(type) { return G.air.filter(a => a.type === type).length; }
const airSig = () => G.air.map(a => a.id).join(',') + '|' + (G.buyBase ? G.buyBase.id : '');
const radSig = () => emitters().map(e => e.id).join(',');
const curSig = () => UI.tab === 'air' ? airSig() : UI.tab === 'rad' ? radSig() : G.sea ? G.units.map(u => u.id).join(',') : '';
function airStateTxt(a) {
  if (a.state === 'hangar') return G.phase === 'prep' ? tr('st.hangar') : a.home.hp > 0 ? tr('st.ready') : tr('st.baseDown');
  if (a.state === 'turn') return tr('st.turn', { s: Math.ceil(a.turn) });
  if (a.state === 'rtb') return tr('st.rtb');
  return stationName(a);
}
function buildDock() {
  const box = $('#cards'), keep = box.scrollLeft, FOC = 'button,[role=button]', foc = box.contains(document.activeElement) ? $$(FOC, box).indexOf(document.activeElement) : -1; box.innerHTML = ''; for (const k in cardRefs) delete cardRefs[k]; emRefs.length = 0; baseCardEl = masterEl = null;
  $$('.tab').forEach(t => { const on = t.dataset.tab === UI.tab; t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on)); });
  if (UI.tab === 'rad') {
    const em = emitters();
    if (!em.length) box.innerHTML = '<div class="empty">' + tr('dock.noEmit') + '</div>';
    else {
      masterEl = document.createElement('div'); masterEl.className = 'card em master'; masterEl.innerHTML = '<div class="n">' + tr('em.all') + '</div><div class="r" data-r></div><div class="st" data-st></div>';
      masterEl.addEventListener('click', () => { const any = emitters().some(isEmitting); for (const e of emitters()) { if (e.rdown > 0) continue; e.emit = !any; } log(any ? tr('log.silence') : tr('log.allOn'), any ? 'warn' : ''); SND.ping(); updateDetection(); refreshDock(); });
      box.appendChild(masterEl);
      for (const e of em) {
        const el = document.createElement('div'); el.className = 'card em';
        el.innerHTML = '<div class="n">' + e.name + '</div><div class="r">' + (e.def ? tr('em.det', { r: e.def.radar || e.def.sensor }) : tr('em.baseRadar', { r: e.radar })) + '</div><div class="st" data-st></div>';
        el.addEventListener('click', () => toggleEmit(e));
        box.appendChild(el); emRefs.push({ el, e });
      }
    }
  } else {
    const isAir = UI.tab === 'air';
    if (isAir) {
      baseCardEl = document.createElement('div'); baseCardEl.className = 'card basesel';
      baseCardEl.innerHTML = '<div class="r">' + tr('buy.at') + '</div><div class="n" data-bn></div><div class="c" data-bc></div><div class="r">' + tr('buy.tap') + '</div>';
      baseCardEl.addEventListener('click', () => {
        const bs = airbases().filter(b => b.hp > 0); if (!bs.length) return;
        G.buyBase = bs[(bs.indexOf(G.buyBase) + 1) % bs.length]; refreshDock();
      });
      box.appendChild(baseCardEl);
    }
    const list = G.sea && !isAir ? Object.keys(NV.CLASSES).map(i => SAM[i]) : !isAir ? ['gun', 'shorad', 'mrad', 'bmd', 'laser', 'ship', 'radar'].map(i => SAM[i]) : ['f16', 'f15e', 'ah64', 'e2', 'tanker', 'mq9'].map(i => AIR[i]);
    if (SET.choiceMode === 'essential' && !G.sea) {
      box.scrollLeft = 0;
      const essential = isAir ? ['f16', 'f15e', 'ah64'] : ['gun', 'shorad', 'mrad'];
      const toggle = document.createElement('button'); toggle.className = 'choice-toggle';
      toggle.textContent = tr('a11y.showAllChoices'); toggle.setAttribute('aria-label', tr('a11y.showAllChoices'));
      toggle.addEventListener('click', () => { SET.choiceMode = 'all'; saveSet(); buildDock(); });
      box.appendChild(toggle);
      for (let i = list.length - 1; i >= 0; i--) if (!essential.includes(list[i].id)) list.splice(i, 1);
    }
    let ki = 0;
    for (const D of list) {
      if ((G.n < D.unlock && !G.sea) || (G.lv.allow && !G.lv.allow[isAir ? 'air' : 'sam'].has(D.id))) continue;
      const el = document.createElement('div');
      el.className = 'card'; el.dataset.id = D.id;
      let inner = '<div class="n">' + D.short + '</div><div class="c" data-c>◈ ' + D.cost + '</div>';
      if (isAir) inner += '<div class="r" data-r></div><div class="r">' + D.role + '</div>';
      else {
        const bars = ['drone', 'cruise', 'ballistic', 'arm'].map(k => '<i style="height:' + Math.max(2, (D.pk[k] || 0) * 14) + 'px" title="' + KIND_LBL[k] + '"></i>').join('');
        inner += D.sea ? '<div class="r">' + tr('nv.card', { h: D.sea.hp, v: D.sea.spd }) + '</div><div class="r">' + [D.sea.dc && tr('nv.c.dc'), D.sea.torp && tr('nv.c.torp'), D.sea.gun && tr('nv.c.gun')].filter(Boolean).join(' · ') + '</div>' : '<div class="r">' + (D.radar ? tr('card.det', { r: D.radar }) : tr('card.rng', { r: D.range, a: D.ammo })) + '</div>' + (D.radar ? '' : '<div class="pks">' + bars + '</div>');
      }
      el.innerHTML = inner + '<span class="kb" aria-hidden="true">' + 'QWERTYUI'[ki] + '</span>';
      el.title = D.name + ' — ' + (D.desc || D.mission) + ' [' + 'QWERTYUI'[ki] + ']'; ki++;
      let buy = null;
      if (isAir) {   // el botón de compra va al lado de la ficha, no dentro: un botón no puede contener otro
        el.classList.add('air'); const w = document.createElement('div'); w.className = 'cardw';
        buy = document.createElement('button'); buy.className = 'buy'; buy.textContent = '+'; buy.setAttribute('aria-label', tr('a.buy') + ' ' + D.short + ' · ' + D.cost);
        w.append(el, buy); box.appendChild(w);
      } else box.appendChild(el);
      const spec = { kind: isAir ? 'air' : 'sam', id: D.id };
      cardRefs[D.id] = { el, spec, D, buy };
      bindCard(el, spec);
      if (isAir) {
        buy.addEventListener('pointerdown', e => e.stopPropagation());
        buy.addEventListener('click', e => { e.stopPropagation(); buyAir(D.id); });
      }
    }
    if (G.sea && !isAir) {   // la flota en juego: tocar una ficha selecciona el buque
      const sep = document.createElement('div'); sep.className = 'sep'; sep.textContent = tr('nv.fleet'); box.appendChild(sep);
      for (const u of G.units) if (u.sea) {
        const el = document.createElement('div'); el.className = 'chip sea'; el.dataset.uid = u.id; el.innerHTML = '<b>' + u.name.replace(/^HMS |^HNoMS /, '') + '</b><span class="s" data-s></span><i class="fb"><u data-f></u></i>';
        el.addEventListener('click', () => { if (UI.mode !== 'idle') cancelMode(); if (G.sel && G.sel.ref === u) hidePanel(); else select({ kind: 'unit', ref: u }); refreshDock(); });
        box.appendChild(el);
      }
    }
    if (isAir) {
      const sep = document.createElement('div'); sep.className = 'sep'; sep.textContent = tr('fleet'); box.appendChild(sep);
      for (const a of G.air) {
        const el = document.createElement('div'); el.className = 'chip'; el.dataset.id = a.id;
        el.innerHTML = '<b>' + a.label + '</b><span class="bs">' + a.home.name.slice(0, 9) + '</span><span class="s" data-s></span><span class="ars" data-ars></span><i class="fb"><u data-f></u></i>';
        el.addEventListener('click', () => { if (UI.mode !== 'idle') cancelMode(); select({ kind: 'air', ref: a }); });
        box.appendChild(el);
      }
    }
  }
  for (const el of $$('div.card,div.chip', box)) { el.setAttribute('role', 'button'); el.tabIndex = 0; }
  if (foc >= 0) { const t = $$(FOC, box); if (t.length) t[Math.min(foc, t.length - 1)].focus({ preventScroll: true }); }   // reconstruir el dock no pierde el foco del teclado
  UI.rosterSig = curSig(); refreshDock(); box.scrollLeft = SET.choiceMode === 'essential' ? 0 : keep;
}
function refreshDock() {
  if (!G) return;
  if ((UI.tab !== 'def' || G.sea) && curSig() !== UI.rosterSig) { buildDock(); return; }
  { const rc = restockCost(), rb = $('#btn-restock'); $('.restock-label', rb).textContent = tr('restock'); $('#restock-cost').textContent = rc ? '◈' + rc : ''; rb.disabled = !rc || G.credits < 1; }
  { const em = emitters(), on = em.filter(isEmitting).length, t = $('.tab[data-tab=rad]'), count = $('.tab-count', t);
    count.textContent = em.length ? on + '/' + em.length : ''; t.setAttribute('aria-label', em.length ? tr('tab.rad') + ' ' + on + '/' + em.length : tr('tab.rad')); t.classList.toggle('alert', G.threats.some(q => q.alive && q.kind === 'arm')); }
  for (const id in cardRefs) {
    const { el, spec, D, buy } = cardRefs[id];
    const armed = UI.spec && UI.spec.id === id && UI.mode !== 'idle';
    el.classList.toggle('armed', !!armed); el.setAttribute('aria-pressed', String(!!armed));
    if (spec.kind === 'sam') { const c = placeCost(D), ce = $('[data-c]', el); ce.textContent = '◈ ' + c; ce.classList.toggle('prem', c > D.cost); el.classList.toggle('off', G.credits < c || G.lv.rule === 'airOnly' || !!(D.sea && G.phase !== 'prep')); el.setAttribute('aria-disabled', String(el.classList.contains('off'))); }
    else {
      const r = G.phase === 'prep' ? planSlots(id) : readyCount(id), t = totalCount(id);
      $('[data-r]', el).textContent = G.phase === 'prep' ? tr('dock.inFleet', { n: t }) : tr('dock.ready', { r, n: t });
      el.classList.toggle('off', r === 0); el.setAttribute('aria-disabled', String(r === 0));
      buy.disabled = G.credits < D.cost || !G.buyBase || baseCount(G.buyBase) >= baseCap();
    }
  }
  if (baseCardEl && G.buyBase) { $('[data-bn]', baseCardEl).textContent = G.buyBase.name; $('[data-bc]', baseCardEl).textContent = tr('buy.slots', { a: baseCount(G.buyBase), b: baseCap() }); }
  for (const el of $$('.chip.sea', $('#cards'))) {
    const u = G.units.find(q => q.id === +el.dataset.uid); if (!u) continue;
    el.className = 'chip sea out' + (G.sel && G.sel.ref === u ? ' sel' : ''); $('[data-s]', el).textContent = seaState(u); const fb = $('[data-f]', el), k = u.hp / u.maxhp; fb.style.width = k * 100 + '%'; fb.style.background = k > .5 ? C.green : k > .25 ? C.amber : C.red;
  }
  for (const el of $$('.chip:not(.sea)', $('#cards'))) {
    const a = G.air.find(q => q.id === +el.dataset.id); if (!a) continue;
    el.className = 'chip ' + (a.state === 'hangar' ? (a.home.hp > 0 ? 'ready' : 'dead') : a.state) + (G.sel && G.sel.ref === a ? ' sel' : '');
    $('.bs', el).textContent = a.home.name.slice(0, 9); $('[data-s]', el).textContent = airStateTxt(a);
    const fuelPct = Math.max(0, Math.round(a.fuel / a.def.fuel * 100)), ammo = a.def.ammo ? ' · M' + Math.max(0, Math.floor(a.ammo)) : '';
    $('[data-ars]', el).textContent = fuelPct + '%' + ammo;
    $('[data-f]', el).style.width = (a.state === 'out' || a.state === 'rtb' ? a.fuel / a.def.fuel * 100 : 100) + '%';
  }
  for (const { el, e } of emRefs) {
    const on = isEmitting(e), tg = isTargeted(e), st = $('[data-st]', el);
    st.textContent = e.rdown > 0 ? tr('st.damaged', { s: Math.ceil(e.rdown) }) : e.jam > 0 ? tr('st.jammed', { s: Math.ceil(e.jam) }) : tg ? tr('st.targeted') : on ? 'ON' : 'OFF';
    el.classList.toggle('on', on); el.classList.toggle('hot', tg); el.classList.toggle('down', e.rdown > 0); el.classList.toggle('jam', e.jam > 0);
  }
  if (masterEl) { const em = emitters(), any = em.some(isEmitting); $('[data-r]', masterEl).textContent = em.filter(isEmitting).length + '/' + em.length + ' ON'; $('[data-st]', masterEl).textContent = any ? tr('em.silence') : tr('em.allOnBtn'); masterEl.classList.toggle('on', any); }
}
function buyAir(type) {
  const D = AIR[type];
  if (G.over) return;
  const b = G.buyBase;
  if (!b || b.hp <= 0) { log(tr('log.pickBase'), 'warn'); return; }
  if (baseCount(b) >= baseCap()) { log(tr('log.baseFull', { b: b.name, n: baseCap() }), 'warn'); return; }
  if (G.credits < D.cost) { log(tr('log.noCredits'), 'warn'); return; }
  G.credits -= D.cost; G.stats.spentCredits += D.cost;
  G.air.push(mkAir(type, ++G.id, b)); log(tr('log.bought', { a: D.short, b: b.name }), 'good'); refreshDock(); refreshTop();
}

/* ======= interacción con tarjetas: tap = armar, arrastrar hacia el mapa = colocar ======= */
let cardDrag = null;
function bindCard(el, spec) {
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.buy')) return;
    cardDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
  });
  el.addEventListener('pointermove', e => {
    if (!cardDrag || cardDrag.id !== e.pointerId) return;
    const dx = e.clientX - cardDrag.x, dy = e.clientY - cardDrag.y;
    if (!cardDrag.drag) {
      const portrait = innerHeight > innerWidth;
      const toward = e.pointerType === 'mouse' ? Math.hypot(dx, dy) > 10
        : portrait ? (-dy > 14 && -dy > Math.abs(dx)) : (-dx > 14 && -dx > Math.abs(dy));
      if (toward) { if (!canArm(spec)) { cardDrag = null; return; } cardDrag.drag = true; armMode(spec); }
    }
    if (cardDrag && cardDrag.drag) setGhost(e.clientX, e.clientY, e.pointerType, true);
  });
  const end = e => {
    if (!cardDrag || cardDrag.id !== e.pointerId) return;
    const d = cardDrag; cardDrag = null;
    if (d.drag) { commitGhost(); cancelMode(); }
    else if (e.type === 'pointerup') {
      if (UI.spec && UI.spec.id === spec.id && UI.mode !== 'idle') cancelMode();
      else if (canArm(spec)) armMode(spec);
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', e => { if (cardDrag && cardDrag.id === e.pointerId) { if (cardDrag.drag) cancelMode(); cardDrag = null; } });
}
function canArm(spec) {
  if (G.over) return false;
  if (spec.kind === 'sam' && G.lv.rule === 'airOnly') { log(tr('log.airOnly'), 'warn'); return false; }
  if (spec.kind === 'sam' && G.sea && G.phase !== 'prep') { log(tr('nv.prepOnly'), 'warn'); return false; }
  if (spec.kind === 'sam') { if (G.credits < placeCost(SAM[spec.id])) { log(tr('log.noCredits'), 'warn'); return false; } return true; }
  if (G.phase === 'prep') {
    if (planSlots(spec.id) > 0) return true;
    log(tr('log.noCells', { a: AIR[spec.id].short }), 'warn'); return false;
  }
  if (!readyCount(spec.id)) { log(tr('log.noCells', { a: AIR[spec.id].short }), 'warn'); return false; }
  return true;
}
function armMode(spec, af) {
  UI.spec = { kind: spec.kind, id: spec.id, af: af || null };
  UI.mode = spec.kind === 'sam' ? 'place' : 'mission';
  UI.ghost = null; UI.ptr = null;
  if (spec.kind === 'sam') {
    const D = SAM[spec.id];
    if (D.sea) setHint('<b>' + D.name + '</b> — ' + D.desc + '<br>' + tr('nv.placeHint'), 'mode');
    else setHint(tr('hint.sam', { name: D.name, desc: D.desc, col: C.dim, kc: KIND_LBL.cruise, kb: KIND_LBL.ballistic, u: Math.round((D.pk.drone || 0) * 100), c: Math.round((D.pk.cruise || 0) * 100), b: Math.round((D.pk.ballistic || 0) * 100), a: Math.round((D.pk.arm || 0) * 100), rush: G.phase === 'ops' ? tr('hint.rush') : '', place: D.naval ? tr('hint.placeSea') : tr('hint.placeLand') }), 'mode');
  } else {
    const D = AIR[spec.id];
    let t = tr('hint.air1', { name: D.name });
    if (D.pk.drone) t += tr('hint.air2', { u: Math.round(D.pk.drone * 100), c: Math.round(D.pk.cruise * 100), kc: KIND_LBL.cruise });
    if (D.asv && G.sea) t += tr('nv.airHint', { p: Math.round(D.asv * 100) });
    else if (D.strike) t += tr('hint.air3', { p: Math.round(D.strike * (1 - G.lv.siteDef) * 100) });
    if (D.radar >= 180) t += tr('hint.air4', { r: D.radar });
    if (D.refuel) t += tr('hint.air6', { r: D.refuel });
    setHint(t + (af ? ' (' + af.label + ' · ' + af.home.name + ')' : tr('hint.air5')), 'mode');
  }
  refreshDock();
}
function cancelMode() {
  UI.mode = 'idle'; UI.spec = null; UI.ghost = null; UI.ptr = null;
  if ($('#hint').dataset.key === 'mode') setHint(null);
  tutShow();
  refreshDock();
}

/* ============================ ENTIDADES ============================ */
function unSide(x, y) {   // en las campañas históricas solo se despliega al sur del frente (territorio de la ONU)
  const f = MAP.front; if (!f || f.length < 2) return true;
  const q = f.map(p => MAP.proj(p[0], p[1])).sort((a, b) => a[0] - b[0]); let fy = q[0][1];
  if (x >= q[q.length - 1][0]) fy = q[q.length - 1][1];
  else if (x > q[0][0]) for (let i = 1; i < q.length; i++) if (x <= q[i][0]) { const t = (x - q[i - 1][0]) / Math.max(1e-6, q[i][0] - q[i - 1][0]); fy = q[i - 1][1] + t * (q[i][1] - q[i - 1][1]); break; }
  return y >= fy + 6;
}
function validPlace(x, y, D) {
  if (D && D.sea) return G.phase === 'prep' && !seaLand(x, y) && x > 14 && x < WW - 14 && y > 14 && y < WH - 14 && (G.sea.c ? dst(x, y, G.sea.c.x, G.sea.c.y) <= NV.ZONE : G.units.some(u => dst(x, y, u.x, u.y) < 90)) && !G.units.concat(G.assets).some(u => dst(x, y, u.x, u.y) < 16);
  if (!unSide(x, y)) return false;
  if (D && D.naval) {
    if (onLand(x, y) || x < 20 || x > WW - 20 || y < 20 || y > WH - 20) return false;
    if (!G.assets.some(a => a.type === 'port' && a.hp > 0 && dst(x, y, a.x, a.y) < PORT_R)) return false;
  } else if (!onLand(x, y)) return false;
  const sep = 20 / Math.max(.2, view.s);
  for (const a of G.assets) if (dst(x, y, a.x, a.y) < sep) return false;
  for (const u of G.units) if (dst(x, y, u.x, u.y) < sep * .8) return false;
  return true;
}
const placeCost = D => Math.round(D.cost * (G.phase === 'prep' ? 1 : 1.5));   // el despliegue urgente en operación cuesta +50 %
function placeUnit(D, x, y) {
  const cost = placeCost(D);
  if (G.credits < cost) { log(tr('log.noCredits'), 'warn'); return false; }
  if (!validPlace(x, y, D)) { log(D.naval ? tr('log.badPosSea') : tr('log.badPos'), 'warn'); return false; }
  G.credits -= cost; G.stats.spentCredits += cost;
  const n = G.units.filter(q => q.def === D).length + 1;
  if (D.sea) { const pool = (G.lv.sea.names && G.lv.sea.names[D.id]) || [], nm = pool.find(q => !G.sea.roster.some(r => r.name === q)) || D.short + '-' + n, u = NV.mkShip(G, D, x, y, nm); seaArm(u); u.paid = cost; G.units.push(u); log(tr('log.placed', { n: nm }), 'good'); buildDock(); refreshTop(); return true; }
  const u = { id: ++G.id, def: D, x, y, ammo: Math.round(D.ammo * (1 + .12 * U('ammo')) * (G.lv.lim || 1)), max: Math.round(D.ammo * (1 + .12 * U('ammo')) * (G.lv.lim || 1)), cool: .8, roe: 'free', n, name: D.short + '-' + n, emit: true, paid: cost };
  G.units.push(u); log(tr('log.placed', { n: u.name }), 'good');
  if (G.n === 1 && !G.tut && !UI.hintShown.placed && G.phase === 'prep') {
    UI.hintShown.placed = 1;
    setTimeout(() => G && G.phase === 'prep' && setHint(tr('hint.placed'), 'plan'), 50);
  }
  refreshDock(); refreshTop(); return true;
}
function tracks() { return G.threats.filter(t => t.alive); }
function stationName(a) { return a.mission ? ({ cap: 'CAP', aew: 'AEW', isr: 'ISR', tank: 'TANK', int: tr('mis.int'), strike: tr('mis.strike'), sea: tr('mis.strike') })[a.mission.kind] : '—'; }

function launchMission(af, m) {
  const b = af.home;
  if (af.state === 'hangar') {
    if (G.phase === 'prep') { log(tr('log.sortiesLater'), 'warn'); return false; }
    if (b.hp <= 0) { log(tr('log.baseInop', { b: b.name }), 'bad'); return false; }
    af.state = 'out'; af.x = b.x; af.y = b.y; af.cool = 1; G.stats.sorties++;
    SND.launch();
  } else if (af.state !== 'out') return false;
  af.mission = m;
  return true;
}
function missionStation(kind, x, y) { return { kind, x, y, ang: 0, phase: 'transit' }; }
function queueAirPlan(type, m) {
  if (!G || G.phase !== 'prep' || !AIR[type]) return false;
  if (planSlots(type) <= 0) { log(tr('log.noCells', { a: AIR[type].short }), 'warn'); return false; }
  if (m.kind === 'int') { log(tr('log.contactOnly'), 'warn'); return false; }
  const q = { type, kind: m.kind, x: m.kind === 'strike' ? m.site.x : m.x, y: m.kind === 'strike' ? m.site.y : m.y };
  if (m.kind === 'strike') q.siteId = m.site.id;
  G.plannedAir.push(q);
  const target = m.kind === 'strike' ? m.site.name : m.kind.toUpperCase();
  log(tr('log.planQueued', { a: AIR[type].short, m: target }), 'good');
  refreshDock(); if (G.sel) renderPanel(); return true;
}
function dispatchPlannedAir() {
  if (!G || !G.plannedAir || !G.plannedAir.length) return;
  const plans = G.plannedAir.splice(0);
  for (const p of plans) {
    const D = AIR[p.type], af = D && bestReady(p.type, p.x, p.y);
    let m = p.kind === 'strike' ? { kind: 'strike', site: G.sites.find(s => s.id === p.siteId && s.alive && !s.sanct) } : missionStation(p.kind, p.x, p.y);
    if (!af || !m || (m.kind === 'strike' && !m.site)) { log(tr('log.planSkipped', { a: D ? D.short : p.type }), 'warn'); continue; }
    if (launchMission(af, m)) {
      const target = m.kind === 'strike' ? m.site.name : m.kind.toUpperCase();
      log(tr('log.planLaunched', { a: af.label, m: target }));
    } else log(tr('log.planSkipped', { a: af.label }), 'warn');
  }
  refreshDock(); if (G.sel) renderPanel();
}
function stationKind(D) { return D.id === 'e2' ? 'aew' : D.id === 'mq9' ? 'isr' : D.id === 'tanker' ? 'tank' : 'cap'; }
function bestReady(type, x, y) {      // la célula lista cuya base está más cerca del punto
  if (x === undefined) { const s0 = G.sites.find(q => q.alive) || G.sites[0]; if (s0) { x = s0.x; y = s0.y; } else { x = 500; y = 0; } }
  let best = null, bd = 1e9;
  for (const a of G.air) if (a.type === type && a.state === 'hangar' && a.home.hp > 0) { const d = dst(a.home.x, a.home.y, x, y); if (d < bd) { bd = d; best = a; } }
  return best;
}
const firstReady = bestReady;
function strikeP(D, site) { return clamp(D.strike * (1 + .06 * U('strike')) * (1 - site.def), 0, .95); }
function interceptPk(D, t) { return pkMod(pkOf(D.pk, t.kind)); }

/* ============================ SIMULACIÓN ============================ */
function pickTargetAsset() {
  const ws = G.assets.filter(a => a.hp > 0).concat(G.sea ? G.units.filter(u => u.sea && u.tw > 0) : []); if (!ws.length) return null;
  let r = Math.random() * ws.reduce((a, b) => a + b.tw, 0), t = ws[0];
  for (const a of ws) { r -= a.tw; if (r <= 0) { t = a; break; } }
  return t;
}
function spawnWave(w, idx) {
  if (G.lv.endless) { G.sites.forEach(q => { if (!q.alive && Math.random() < .5) q.alive = true; }); G.credits += 30 + 5 * idx; }
  const alive = G.sites.filter(s => s.alive);
  if (!alive.length) { log(tr('log.waveSupp', { i: idx + 1 }), 'good'); return; }
  const sites = alive.slice().sort(() => Math.random() - .5), ft = w.focus ? pickTargetAsset() : null, batch = [];
  const src = w.site >= 0 && G.sites[w.site] && G.sites[w.site].alive ? G.sites[w.site] : null;   // oleada con rampa fija (niveles de jugador); si ha caído, una viva al azar
  const dm = w.stealth ? .45 : G.lv.stealth ? G.lv.stealth.detectionMultiplier : 1;
  for (const it of w.items) for (let i = 0; i < it.count; i++) {
    const s = src || (ft ? sites[batch.length % Math.min(2, sites.length)] : pick(alive));
    batch.push({ kind: it.kind, site: s, wave: idx, delay: rnd(0, Math.min(5, .3 * it.count + 1)), target: it.kind === 'arm' ? null : ft, evasive: (it.kind === 'drone' || it.kind === 'decoy') && Math.random() < (G.lv.evasive || 0), detectionMultiplier: dm });
  }
  const twoAxis = ft && new Set(batch.map(p => p.site)).size >= 2;
  if (ft) {   // llegada simultánea de todos los vectores
    const trav = p => dst(p.site.x, p.site.y, ft.x, ft.y) / THREAT[p.kind].spd, tg = batch.filter(p => p.target), mx = tg.length ? Math.max(...tg.map(trav)) : 0;
    for (const p of tg) p.delay = mx - trav(p) + rnd(0, 1.5);
  }
  G.pending.push(...batch); const n = batch.length;
  G.waveStat[idx] = { total: 0, leaked: 0, done: false };
  log(G.lv.endless ? tr('log.waveE', { i: idx + 1, n }) : tr('log.wave', { i: idx + 1, m: G.lv.waves.length, n }), 'warn'); SND.ping();
  const cnt = { drone: 0, cruise: 0, ballistic: 0, arm: 0 }; for (const it of w.items) cnt[it.kind === 'decoy' ? 'drone' : it.kind] += it.count;
  banner(tr('wave.word') + ' ' + (idx + 1) + (G.lv.endless ? '' : '/' + G.lv.waves.length) + '<small>' + [cnt.drone && KIND_LBL.drone + ' ×' + cnt.drone, cnt.cruise && KIND_LBL.cruise + ' ×' + cnt.cruise, cnt.ballistic && KIND_LBL.ballistic + ' ×' + cnt.ballistic, cnt.arm && 'ARM ×' + cnt.arm].filter(Boolean).join(' · ') + (ft ? '<br>' + tr(twoAxis ? 'wave.twoAxis' : 'wave.focus', { n: ft.name }) : '') + '</small>');
}
function emitters() { const L = []; for (const u of G.units) if (u.sea ? NV.hasRadar(G.sea, u) && u.depth === 0 : u.def.radar || u.def.sensor) L.push(u); for (const a of G.assets) if (a.radar && a.hp > 0) L.push(a); return L; }
function WX(kind) {   // efecto del clima sobre el alcance de detección
  const w = G && G.lv && G.lv.weather;
  if (w === 'fog') return kind === 'air' ? .9 : .75;
  if (w === 'night') return kind === 'sensor' ? .6 : kind === 'ground' ? .9 : 1;
  if (w === 'storm') return kind === 'sensor' ? .8 : kind === 'ground' ? .85 : .9;
  return 1;
}
const jamMul = e => e.jam > 0 ? .35 : 1;
function emRange(e) {
  if (e.def) { if (e.def.radar) return e.def.radar * radarMul() * WX('ground') * jamMul(e); if (e.def.sensor) return e.def.sensor * WX('sensor') * jamMul(e); return 0; }
  return e.radar * radarMul() * WX('ground') * jamMul(e);
}
const isEmitting = e => e.emit !== false && !(e.rdown > 0);
const isTargeted = e => G.threats.some(t => t.alive && t.kind === 'arm' && t.target === e);
const EM_W = { radar: 3, ship: 2.5, bmd: 2, mrad: 2, shorad: 1.5, laser: .6, gun: .5 };
function toggleEmit(e) {
  if (e.rdown > 0) { log(tr('log.radarDmg', { n: e.name, s: Math.ceil(e.rdown) }), 'warn'); return; }
  if (G && G.coach) G.tutT = (G.tutT || 0) + 1;
  e.emit = !e.emit; log(tr('log.emit', { n: e.name, st: e.emit ? 'ON' : 'OFF' }), e.emit ? '' : 'warn'); SND.ping();
  updateDetection(); refreshDock(); if (G.sel && G.sel.ref === e) renderPanel();
}
function spawnThreat(kind, s, wave, ft, ev, detectionMultiplier) {
  const D = THREAT[kind];
  let tgt = null;
  if (kind === 'arm') {
    const em = emitters().filter(isEmitting);
    if (!em.length) { log(tr('log.armAbort'), 'good'); G.stats.evaded++; return; }
    const w = e => e.def ? (EM_W[e.def.id] || 1) : 2;
    let r = Math.random() * em.reduce((a, e) => a + w(e), 0); tgt = em[0];
    for (const e of em) { r -= w(e); if (r <= 0) { tgt = e; break; } }
  } else {
    tgt = ft && ft.hp > 0 ? ft : pickTargetAsset(); if (!tgt) return;
  }
  const sp = D.spd * rnd(.92, 1.08), x = s.x + rnd(-14, 14), y = s.y + rnd(-14, 14);
  const d = dst(x, y, tgt.x, tgt.y), vx = (tgt.x - x) / d * sp, vy = (tgt.y - y) / d * sp;
  G.threats.push({ id: ++G.id, kind, D, x, y, vx, vy, spd: sp, target: tgt, alive: true, tracked: kind === 'ballistic', site: s, _surv: 1, wave, len: d, evasive: !!ev, detectionMultiplier: detectionMultiplier || 1, age: 0, ph: Math.random() * 6.28 });
  if (G.waveStat[wave]) G.waveStat[wave].total++;
  if (kind === 'ballistic') { log(tr('log.balLaunch', { s: s.name }), 'bad'); SND.ping(); }
  if (kind === 'arm') {
    log(tr('log.armLaunch', { n: tgt.name }), 'bad'); SND.ping(); buzz(70);
    banner(tr('banner.arm', { n: tgt.name }));
    if (UI.tab !== 'rad' && UI.mode === 'idle') { UI.tab = 'rad'; buildDock(); }
  }
}
function fx(x, y, col, size, dur) { G.fx.push({ x, y, col, size, dur: dur || .6, t: 0 }); }
function killThreat(t, by) {
  t.alive = false; G.credits += t.D.bounty; G.stats.kills++; G.stats.value += t.D.val;
  { const ac = G.air.find(q => q.label === by); if (ac) { G.stats.airKills = (G.stats.airKills || 0) + 1; ac.kills = (ac.kills || 0) + 1; } }
  { const kk = t.kind === 'decoy' ? 'drone' : t.kind; G.stats.killKind[kk] = (G.stats.killKind[kk] || 0) + 1; }
  const st = G.stats; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak);
  if (st.streak === 5 || st.streak === 10 || st.streak === 20 || st.streak === 35) { toast(tr('ms.streak', { n: st.streak }), 'gold'); SND.chime(); }
  fx(t.x, t.y, C.amber, t.kind === 'ballistic' ? 30 : t.kind === 'cruise' ? 22 : 14, .5);
  if (t.kind === 'ballistic') { FXS.hold = Math.max(FXS.hold, .14); FXS.shake = Math.min(1, FXS.shake + .3); SND.thud(); fx(t.x, t.y, '#fff3c4', 44, .45); } else SND.boom();
  floatTxt(t.x, t.y - 6, '+' + t.D.bounty, C.amber);
  if (t.kind === 'cruise' || t.kind === 'ballistic') log(tr('log.killed', { n: t.D.name, by }), 'good');
}
function baseLost(a) {
  const lost = G.air.filter(q => q.home === a && (q.state === 'hangar' || q.state === 'turn'));
  lost.forEach(q => loseAir(q, tr('why.ground', { b: a.name })));
}
function impactARM(t) {
  if (G.armResponse && G.armResponse.threat === t) finishArmResponse();
  t.alive = false;
  const e = t.target, isAsset = !!e.type, live = isAsset ? e.hp > 0 : G.units.includes(e);
  if (live && isEmitting(e)) {
    G.stats.leaked++; G.stats.leakKind.arm = (G.stats.leakKind.arm || 0) + 1; leakMark(t);
    FXS.shake = Math.min(1, FXS.shake + .35); FXS.flash = Math.min(.5, FXS.flash + .18); buzz(60); SND.impact();
    if (isAsset) {
      e.hp = Math.max(0, e.hp - 10 * (1 - .07 * U('armor'))); e.rdown = 45; fx(e.x, e.y, C.red, 30, .9);
      log(tr('log.armHitRadar', { n: e.name }), 'bad'); if (e.hp <= 0) { log(tr('log.destroyed', { n: e.name }), 'bad'); baseLost(e); }
    } else {
      G.units.splice(G.units.indexOf(e), 1); fx(e.x, e.y, C.red, 36, 1); if (G.sel && G.sel.ref === e) hidePanel();
      log(tr('log.destroyedArm', { n: e.name }), 'bad');
    }
  } else { G.stats.evaded++; G.stats.armLost++; if (G.stats.armLost === 1) { toast(tr('ms.armFirst'), 'gold'); SND.chime(); } fx(t.x, t.y, C.dim, 14, .5); floatTxt(t.x, t.y - 8, tr('float.armLost'), C.green); log(tr('log.armLost', { n: e.name }), 'good'); }
}
function leakMark(t) {
  const st = G.stats; st.streak = 0; if (!t.seen) st.detN++;
  const ws = G.waveStat[t.wave]; if (ws) ws.leaked++;
  if (st.leaked === 1 && G.phase === 'ops' && !G.demo && !G.hist) { toast(tr('medal.lost', { n: tr('medal.flawless') }), 'warn'); }
}
function impact(t) {
  if (t.kind === 'arm') { impactARM(t); return; }
  t.alive = false;
  if (t.target.sea && t.target.hp <= 0) return;
  const a = t.target;
  G.stats.leaked++; G.stats.leakKind[t.kind] = (G.stats.leakKind[t.kind] || 0) + 1; if (!t.tracked) G.stats.blind++; leakMark(t);
  if (t.D.dmg > 0 && a.sea) {
    log(tr('nv.bombed', { n: a.name, tag: t.D.tag }), 'bad'); fx(a.x + rnd(-8, 8), a.y + rnd(-8, 8), C.red, 26, .9); FXS.shake = Math.min(1, FXS.shake + .25); buzz(45); SND.impact(); NV.hurtOwn(G.sea, G, a, t.D.dmg * (a.def ? .8 : 1), 'air');
  } else if (t.D.dmg > 0) {
    const dmg = t.D.dmg * (1 - .07 * U('armor')); a.hp = Math.max(0, a.hp - dmg);
    floatTxt(a.x, a.y - 26, '−' + Math.round(dmg) + '%', C.red); FXS.shake = Math.min(1, FXS.shake + (t.kind === 'ballistic' ? .9 : .3)); FXS.flash = Math.min(.5, FXS.flash + .22); buzz(t.kind === 'ballistic' ? 160 : 45);
    fx(a.x + rnd(-12, 12), a.y + rnd(-12, 12), C.red, t.kind === 'ballistic' ? 46 : 26, .9); SND.impact();
    log(tr('log.hit', { tag: t.D.tag, n: a.name, hp: Math.round(a.hp) }), 'bad');
    if (a.hp <= 0) { log(tr('log.destroyed', { n: a.name }), 'bad'); FXS.slow = 1.8; if (a.type === 'airbase') baseLost(a); }
    else { if (t.kind === 'ballistic' || a.type === 'capital') FXS.slow = Math.max(FXS.slow, .9); }
  } else fx(a.x, a.y, C.dim, 12, .4);
}
function updateDetection() {
  const rad = [];
  for (const a of G.assets) if (a.radar && a.hp > 0 && isEmitting(a)) rad.push([a.x, a.y, emRange(a)]);
  for (const u of G.units) { if (u.sea) { rad.push([u.x, u.y, NV.look(G.sea, G, u)]); continue; } if (!isEmitting(u)) continue; if (u.def.radar || u.def.sensor) rad.push([u.x, u.y, emRange(u)]); }
  for (const a of G.air) if (a.state === 'out' || a.state === 'rtb') rad.push([a.x, a.y, a.def.radar * radarMul() * WX('air')]);
  G.radars = rad;
  for (const t of G.threats) {
    if (!t.alive) continue;
    if (t.kind === 'ballistic') { t.tracked = true; continue; }
    t.tracked = false; t.lost = t.kind === 'arm' && !isEmitting(t.target);
    for (const r of rad) if (dst(t.x, t.y, r[0], r[1]) <= r[2] * (t.detectionMultiplier || 1)) { t.tracked = true; break; }
  }
  for (const t of G.threats) if (t.alive && t.tracked && !t.seen) {
    t.seen = true; G.stats.detSum += clamp(dst(t.x, t.y, t.target.x, t.target.y) / (t.len || 1), 0, 1); G.stats.detN++;
    if (t.kind === 'arm' && !t.responseQueued && isEmitting(t.target) && G.phase === 'ops' && !G.demo && G.speed > 0) queueArmResponse(t);
  }
}
function armInterceptor(t) {
  return G.units.filter(u => u.ammo > 0 && u.def.range > 0 && pkOf(u.def.pk, 'arm') > 0 && dst(u.x, u.y, t.x, t.y) <= u.def.range)
    .sort((a, b) => pkOf(b.def.pk, 'arm') - pkOf(a.def.pk, 'arm'))[0] || null;
}
function queueArmResponse(t) {
  t.responseQueued = true;
  const remaining = Math.max(.08, dst(t.x, t.y, t.target.x, t.target.y) / t.spd - .12);
  G.armQueue.push({ threat: t, remaining, initial: remaining });
  beginArmResponse();
}
function beginArmResponse() {
  if (!G || G.over || G.armResponse) return;
  while (G.armQueue.length && (!G.armQueue[0].threat.alive || !isEmitting(G.armQueue[0].threat.target))) G.armQueue.shift();
  if (!G.armQueue.length) return;
  const next = G.armQueue.shift(), t = next.threat;
  next.remaining = Math.min(next.remaining, Math.max(.08, dst(t.x, t.y, t.target.x, t.target.y) / t.spd - .12)); next.initial = next.remaining;
  const hotTrack = Math.floor(Math.random() * 3), bearing = Math.floor(Math.random() * 360);
  const shutdownRanges = [0, 1, 2].map(() => Math.round(20 + Math.random() * 65));
  const shutdownPowers = [0, 1, 2].map(() => 38 + Math.floor(Math.random() * 28)); shutdownPowers[hotTrack] = 76 + Math.floor(Math.random() * 13);
  G.armResponse = Object.assign(next, { phase: 'choice', hotTrack, bearing, shutdownRanges, shutdownPowers, signalReadings: shutdownPowers.slice(), nextSignalNoise: 0, hits: 0, lock: 0, trackX: .5, trackY: .5 });
  renderArmResponse();
}
function renderArmResponse() {
  const r = G && G.armResponse; if (!r) return;
  if (!r.threat.alive) { finishArmResponse(); return; }   // el ARM ya cayó (derribado por otra defensa): no dejar el panel colgado
  const timer = '<div class="arm-timer"><span id="arm-time">' + Math.max(0, r.remaining).toFixed(1) + ' s</span><i style="--left:' + clamp(r.remaining / r.initial * 100, 0, 100) + '%"></i></div>';
  let html = '<div class="arm-minigame"><div class="tag">' + tr('armgame.alert') + ' · H-' + String(r.threat.id).padStart(3, '0') + '</div><h2>' + tr('armgame.title', { n: r.threat.target.name }) + '</h2><div class="arm-readout"><span>TACTICAL DATA LINK</span><b>TRACKED</b><span>EMISSION STATUS</span><b class="arm-live">ACTIVE</b></div>' + timer;
  if (r.phase === 'choice') {
    const sam = armInterceptor(r.threat);
    html += '<p>' + tr('armgame.choose') + '</p><button class="big go" data-arm="shutdown">' + tr('armgame.shutdown') + '<small>' + tr('armgame.shutdownSub') + '</small></button>' +
      '<button class="big arm-intercept" data-arm="intercept"' + (!sam ? ' disabled' : '') + '>' + tr('armgame.intercept') + '<small>' + (sam ? tr('armgame.interceptSub', { n: sam.label, pts: 50 }) : tr('armgame.noSam')) + '</small></button>';
  } else if (r.phase === 'identify') {
    html += '<p>' + tr('armgame.identifyHelp') + '</p><div class="arm-scope arm-scope-small" aria-hidden="true"><i class="arm-scope-ring ring-a"></i><i class="arm-scope-ring ring-b"></i><i class="arm-scope-cross"></i><i class="arm-scope-sweep"></i><i class="arm-radar-echo echo-a"></i><i class="arm-radar-echo echo-b"></i><i class="arm-radar-echo echo-c"></i><span class="arm-scope-label">PPI · 80 NM · SEARCH</span></div><div class="arm-contacts">' + [0, 1, 2].map(i => '<button class="arm-contact-row" data-arm="source" data-track="' + i + '"><b>TRK-' + String(i + 1).padStart(2, '0') + '</b><span>BRG ' + String((r.bearing + i * 37) % 360).padStart(3, '0') + '° · ' + r.shutdownRanges[i] + ' NM</span><em><i style="width:' + r.shutdownPowers[i] + '%"></i></em></button>').join('') + '</div>';
  } else if (r.phase === 'standby') {
    const i = r.hotTrack;
    html += '<p>' + tr('armgame.emconHelp') + '</p><div class="arm-console"><div><span>SELECTED TRACK</span><b>TRK-' + String(i + 1).padStart(2, '0') + '</b></div><div><span>EMITTER MODE</span><b class="arm-mode">SEARCH / CONTINUOUS</b></div><div><span>SIGNAL LEVEL</span><b class="arm-signal">' + r.shutdownPowers[i] + '%</b></div></div><button class="big arm-standby" data-arm="standby">' + tr('armgame.emcon') + '<small>' + tr('armgame.standby') + '</small></button>';
  } else {
    html += '<p>' + tr('armgame.trackHelp') + '</p><div class="arm-scope" tabindex="0" role="application" aria-label="' + tr('armgame.trackHelp') + '"><i class="arm-scope-ring ring-a"></i><i class="arm-scope-ring ring-b"></i><i class="arm-scope-cross"></i><i class="arm-scope-sweep"></i><i class="arm-contact"></i><i class="arm-track-cursor" style="left:' + (r.trackX * 100) + '%;top:' + (r.trackY * 100) + '%"><b></b></i><span class="arm-scope-label">ARM · TRACK</span></div><div class="arm-lock"><span>' + tr('armgame.lock') + '</span><b id="arm-lock-value">' + Math.round(r.lock) + '%</b><i><em id="arm-lock-bar" style="width:' + r.lock + '%"></em></i></div>';
  }
  html += '<button class="pbtn" data-a="arm-ignore">' + tr('armgame.ignore') + '</button></div>';
  const overlay = showOverlay(html);
  overlay.addEventListener('click', onArmResponseClick);
  if (r.phase === 'intercept') {
    const scope = $('.arm-scope', overlay), cursor = $('.arm-track-cursor', scope);
    const track = e => {
      const rect = scope.getBoundingClientRect();
      r.trackX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      r.trackY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      cursor.style.left = (r.trackX * 100) + '%'; cursor.style.top = (r.trackY * 100) + '%';
    };
    scope.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
      r.trackX = clamp(r.trackX + d[0] * .04, 0, 1); r.trackY = clamp(r.trackY + d[1] * .04, 0, 1); cursor.style.left = (r.trackX * 100) + '%'; cursor.style.top = (r.trackY * 100) + '%';
    });
    scope.focus({ preventScroll: true });
    scope.addEventListener('pointerdown', e => { scope.setPointerCapture(e.pointerId); track(e); });
    scope.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') track(e); });
  }
}
function onArmResponseClick(e) {
  const r = G && G.armResponse; if (!r) return;
  const b = e.target.closest('[data-arm], [data-wire-side], [data-a="arm-ignore"]'); if (!b || b.disabled) return;
  if (b.dataset.a === 'arm-ignore') { finishArmResponse(); return; }
  if (b.dataset.arm === 'shutdown') { r.phase = 'identify'; renderArmResponse(); return; }
  if (b.dataset.arm === 'intercept') { if (!armInterceptor(r.threat)) return; r.phase = 'intercept'; r.lastLockTick = performance.now(); renderArmResponse(); return; }
  if (b.dataset.arm === 'source') {
    if (Number(b.dataset.track) === r.hotTrack) { r.phase = 'standby'; renderArmResponse(); }
    else { r.remaining -= 1.8; b.classList.add('arm-wrong'); setTimeout(() => b.isConnected && b.classList.remove('arm-wrong'), 350); }
    return;
  }
  if (b.dataset.arm === 'standby') { if (isEmitting(r.threat.target)) toggleEmit(r.threat.target); SND.ping(); finishArmResponse(); return; }
}
function finishArmResponse() {
  if (!G || !G.armResponse) return;
  G.armResponse = null; $('#overlay').classList.add('hidden');
  beginArmResponse();
}
function updateArmResponse(dt) {
  if (!G || !G.armResponse) return;
  const r = G.armResponse;
  if (!r.threat.alive) { if (G.over) G.armResponse = null; else finishArmResponse(); return; }   // derribado mientras el panel estaba abierto
  r.remaining -= dt;
  if (r.phase === 'identify') {
    const now = performance.now();
    if (now >= r.nextSignalNoise) {
      r.nextSignalNoise = now + 145 + Math.random() * 115;
      const rows = $$('.arm-contact-row');
      r.signalReadings = r.signalReadings.map((value, i) => clamp(value + (r.shutdownPowers[i] - value) * .16 + (Math.random() - .5) * 26, 8, 99));
      rows.forEach((row, i) => { const signalBar = $('em i', row); if (signalBar) signalBar.style.width = r.signalReadings[i] + '%'; });
    }
  }
  if (r.phase === 'intercept') {
    const now = performance.now(), realDt = Math.min(.1, Math.max(0, (now - (r.lastLockTick || now)) / 1000)); r.lastLockTick = now;
    const scope = $('.arm-scope'), contact = scope && $('.arm-contact', scope), cursor = scope && $('.arm-track-cursor', scope);
    if (contact && cursor) {
      const a = contact.getBoundingClientRect(), b = cursor.getBoundingClientRect();
      const d = Math.hypot((a.left + a.width / 2) - (b.left + b.width / 2), (a.top + a.height / 2) - (b.top + b.height / 2));
      r.lock = clamp(r.lock + (d < 25 ? realDt * 55 : -realDt * 28), 0, 100);
      const pct = $('#arm-lock-value'), bar = $('#arm-lock-bar'); if (pct) pct.textContent = Math.round(r.lock) + '%'; if (bar) bar.style.width = r.lock + '%';
      if (r.lock >= 100) { const t = r.threat, u = armInterceptor(t); if (!u) { finishArmResponse(); return; } u.ammo--; u.cool = u.def.reload * (1 - .06 * U('reload')); G.stats.fired++; G.stats.spent += u.def.mcost; if (u.ammo === 0) { G.stats.dry++; log(tr('log.dry', { n: u.def.short + '-' + u.n }), 'bad'); } else if (!u.low && u.ammo <= u.max * .25) { u.low = true; log(tr('log.low', { n: u.def.short + '-' + u.n }), 'warn'); } G.stats.armInterceptBonus += 50; killThreat(t, u.def.short); SND.ping(); finishArmResponse(); return; }
    }
  }
  const label = $('#arm-time'); if (label) label.textContent = Math.max(0, r.remaining).toFixed(1) + ' s';
  const bar = $('.arm-timer i'); if (bar) bar.style.setProperty('--left', clamp(r.remaining / r.initial * 100, 0, 100) + '%');
  if (r.remaining <= 0) finishArmResponse();
}
function pickTarget(x, y, range, pkTab, roeSave) {
  let best = null, bs = 1e9;
  for (const t of G.threats) {
    if (!t.alive || !t.tracked || t._surv < .22) continue;
    const pk = pkOf(pkTab, t.kind); if (pk <= 0) continue;
    if (roeSave && (t.kind === 'drone' || t.kind === 'decoy')) continue;
    const d = dst(x, y, t.x, t.y); if (d > range) continue;
    const tti = dst(t.x, t.y, t.target.x, t.target.y) / t.spd;
    if (tti < bs) { bs = tti; best = t; }
  }
  return best;
}
function fire(x, y, t, pk, spd, life, by, cost) {
  if (t.evasive && t.seen) pk *= .78;
  G.missiles.push({ x, y, t, pk, spd, life, dx: 0, dy: -1, by });
  t._surv *= (1 - pk); G.stats.fired++; G.stats.spent += cost;
}
function updateUnits(dt) {
  for (const u of G.units) {
    const D = u.def; if (!D.range || u.ammo <= 0 || (u.sea && u.roe === 'hold')) continue;
    u.cool -= dt; if (u.cool > 0) continue;
    const t = pickTarget(u.x, u.y, D.range, D.pk, u.roe === 'save'); if (!t) continue;
    fire(u.x, u.y, t, pkMod(pkOf(D.pk, t.kind)), D.mspeed, D.range * 1.6 / D.mspeed + .5, D.short, D.mcost);
    u.ammo--; u.cool = D.reload * (1 - .06 * U('reload'));
    if (u.ammo === 0) { G.stats.dry++; log(tr('log.dry', { n: D.short + '-' + u.n }), 'bad'); }
    else if (!u.low && u.ammo <= u.max * .25) { u.low = true; log(tr('log.low', { n: D.short + '-' + u.n }), 'warn'); }
  }
}
function flyTo(a, x, y, dt) {
  const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), st = a.def.speed * dt * (G.lv.weather === 'storm' ? .85 : 1);
  a.hdg = Math.atan2(dy, dx);
  if (d <= st) { a.x = x; a.y = y; return true; }
  a.x += dx / d * st; a.y += dy / d * st; return false;
}
function loseAir(a, why) {
  G.air.splice(G.air.indexOf(a), 1); G.stats.airLost++;
  fx(a.x, a.y, C.red, 24, .8); SND.boom(); log(tr('log.airLost', { a: an(a), why }), 'bad'); a.dead = true;
  if (G.sel && G.sel.ref === a) hidePanel();
}
function startRTB(a) { a.state = 'rtb'; a.mission = null; }
function updateAir(a, dt) {
  const D = a.def;
  if (a.state === 'hangar') return;
  if (a.state === 'turn') {
    a.turn -= dt;
    if (a.turn <= 0) { a.bombs = D.bombs || 0; a.state = 'hangar'; a.fuel = D.fuel; a.ammo = D.ammo; a.x = a.home.x; a.y = a.home.y; log(tr('log.readyAt', { a: a.label, b: a.home.name })); }
    return;
  }
  a.fuel -= dt; a.cool -= dt;
  if (G.sea && !rtbBase(a) && a.fuel > 12) a.fuel = 12;   // sin cubierta donde aterrizar: ameriza
  if (a.fuel <= 0) { loseAir(a, tr('why.fuel')); return; }
  // zona antiaérea alrededor de rampas activas
  for (const s of G.sites) if (s.alive && dst(a.x, a.y, s.x, s.y) < SITE_AA && !(a.mission && a.mission.kind === 'strike')) {
    if (Math.random() < .22 * dt) { loseAir(a, tr('why.aa')); return; }
  }
  if (a.state === 'rtb') {
    const b = rtbBase(a);
    if (!b) { a.hdg += dt; return; }
    if (flyTo(a, b.x, b.y, dt)) { a.state = 'turn'; a.turn = D.turn; a.mission = null; if (a.home !== b) { a.home = b; log(tr('log.lands', { a: a.label, b: b.name })); } }
    return;
  }
  const m = a.mission;
  if (!m) { startRTB(a); return; }
  const rb = rtbBase(a) || a.home, need = dst(a.x, a.y, rb.x, rb.y) / D.speed + 8;
  if (a.fuel <= need || (D.ammo > 0 && a.ammo <= 0 && m.kind !== 'strike')) { log(a.label + ' RTB', ''); startRTB(a); return; }
  if (m.kind === 'strike') {
    if (!m.site.alive) { startRTB(a); return; }
    if (flyTo(a, m.site.x, m.site.y, dt)) {
      const p = strikeP(D, m.site); G.stats.strikes++;
      if (Math.random() < p) {
        m.site.alive = false; G.stats.sitesKilled++; if (G.waveIdx <= 2) G.stats.earlySite = true; G.craters.push({ x: m.site.x, y: m.site.y }); FXS.hold = Math.max(FXS.hold, .1); fx(m.site.x, m.site.y, C.amber, 40, 1.2); SND.impact(); G.credits += 60; floatTxt(m.site.x, m.site.y - 20, '+60', C.amber);
        log(tr('log.siteKilled', { s: m.site.name, a: an(a) }), 'good');
        const dropped = G.pending.filter(q => q.site === m.site).length; G.pending = G.pending.filter(q => q.site !== m.site);
        if (dropped) log(tr('log.cancelled', { n: dropped }), 'good');
        if (G.sel && G.sel.ref === m.site) hidePanel();
        startRTB(a);
      } else {
        log(tr('log.strikeFail', { a: an(a), s: m.site.name }), 'warn');
        if (Math.random() < .35) { loseAir(a, tr('why.strike')); return; }
        startRTB(a);
      }
    }
    return;
  }
  if (G.sea && D.asv && a.bombs > 0 && m.kind !== 'sea' && m.phase === 'station') {   // la patrulla ataca por su cuenta lo que detecte cerca
    const f = NV.nearest(a, G.sea.foes.filter(q => q.tracked && NV.airCan(D, q) && !G.air.some(o => o !== a && o.mission && o.mission.foe === q)), D.engage || 110); if (f) { a.mission = { kind: 'sea', foe: f, back: m }; return; }
  }
  if (m.kind === 'sea') {
    const f = m.foe, back = () => { if (a.bombs > 0 && m.back) a.mission = m.back; else startRTB(a); };
    if (!NV.airCan(D, f) || a.bombs <= 0 || (!f.tracked && G.t - (f.lk ? f.lk.t : 0) > 12)) { back(); return; }
    const p = f.tracked || !f.lk ? f : f.lk;
    if (flyTo(a, p.x, p.y, dt) && f.tracked) {
      a.bombs--; G.stats.strikes++; const r = NV.airStrike(G.sea, G, a, f);
      if (r === 'lost') { loseAir(a, tr('why.aa')); return; }
      log(tr(r === 'hit' ? 'nv.airHit' : 'nv.airMiss', { a: an(a), n: NV.label(f) }), r === 'hit' ? 'good' : 'warn'); back();
    }
    return;
  }
  if (m.kind === 'int') {
    if (!m.target.alive) { a.mission = { kind: 'cap', x: a.x - D.orbit, y: a.y, ang: 0, phase: 'station' }; }
    else flyTo(a, m.target.x, m.target.y, dt);
  } else {
    if (m.phase === 'transit') { if (flyTo(a, m.x + D.orbit, m.y, dt)) { m.phase = 'station'; m.ang = 0; } }
    else { m.ang += 1.1 * dt; a.x = m.x + Math.cos(m.ang) * D.orbit; a.y = m.y + Math.sin(m.ang) * D.orbit; a.hdg = m.ang + Math.PI / 2; }
  }
  // armamento aire-aire
  if (D.ammo > 0 && a.ammo > 0 && a.cool <= 0) {
    let t = null;
    if (m.kind === 'int' && m.target.alive && m.target.tracked && m.target._surv > .22 && dst(a.x, a.y, m.target.x, m.target.y) <= D.engage) t = m.target;
    else t = pickTarget(a.x, a.y, D.engage, D.pk, false);
    if (t) { fire(a.x, a.y, t, pkMod(pkOf(D.pk, t.kind)), D.mspeed, 3, a.label, D.mcost); a.ammo--; a.cool = D.reload; }
  }
}
function updateMissiles(dt) {
  for (let i = G.missiles.length - 1; i >= 0; i--) {
    const m = G.missiles[i], t = m.t;
    if (!t.alive) { G.missiles.splice(i, 1); continue; }
    const d = dst(m.x, m.y, t.x, t.y), tt = d / m.spd;
    const ax = t.x + t.vx * tt, ay = t.y + t.vy * tt, ang = Math.atan2(ay - m.y, ax - m.x), st = m.spd * dt;
    m.dx = Math.cos(ang); m.dy = Math.sin(ang);
    if (d <= st + 4) {
      if (Math.random() < m.pk) killThreat(t, m.by);
      else { fx(t.x, t.y, C.dim, 8, .3); }
      G.missiles.splice(i, 1); continue;
    }
    m.x += m.dx * st; m.y += m.dy * st; m.life -= dt;
    if (m.life <= 0) G.missiles.splice(i, 1);
  }
}
function resolveWaves() {
  for (let i = 0; i < G.waveIdx; i++) {
    const ws = G.waveStat[i]; if (!ws || ws.done) continue;
    if (G.pending.some(p => p.wave === i) || G.threats.some(t => t.alive && t.wave === i)) continue;
    ws.done = true; if (ws.total <= 0) continue;
    const pct = Math.round((ws.total - ws.leaked) / ws.total * 100), last = i === G.lv.waves.length - 1;
    if (ws.leaked === 0) {
      G.stats.cleanWaves++; FXS.pulse = 1;
      if (!last) { banner(tr('wave.clean') + '<small>' + tr('wave.cleanSub', { n: ws.total }) + '</small>'); SND.chime(); }
    } else if (!last && pct >= 50) toast(tr('wave.held', { i: i + 1, p: pct }), '');
  }
}
function runEvent(ev) {
  if (ev.kind === 'jam') {
    const em = emitters().filter(e => isEmitting(e) && !(e.jam > 0)); if (!em.length) return;
    const w = e => e.def ? (EM_W[e.def.id] || 1) : 2; let r = Math.random() * em.reduce((a, e) => a + w(e), 0), e0 = em[0];
    for (const e of em) { r -= w(e); if (r <= 0) { e0 = e; break; } }
    e0.jam = 16; e0.offT = 0; G.stats.jams++;
    banner(tr('banner.jam', { n: e0.name })); log(tr('log.jam', { n: e0.name }), 'bad'); SND.ping(); buzz(40);
    if (UI.tab !== 'rad' && UI.mode === 'idle') { UI.tab = 'rad'; buildDock(); }
  } else if (ev.kind === 'surprise') {
    const cand = G.assets.filter(a => a.hp > 0 && a.type !== 'capital'), tgt = cand.length ? pick(cand) : pickTargetAsset(); if (!tgt) return;
    let sx = rnd(120, WW - 120), sy = -8;
    for (let i = 0; i < 40; i++) { const side = pick(['t', 'l', 'r']), x = side === 'l' ? -8 : side === 'r' ? WW + 8 : rnd(100, WW - 100), y = side === 't' ? -8 : rnd(80, WH * .6); sx = x; sy = y; if (!onLand(clamp(x, 4, WW - 4), clamp(y, 4, WH - 4))) break; }
    const site = { x: sx, y: sy, alive: true, name: tr('surprise.name') };
    for (let i = 0; i < ev.n; i++) G.pending.push({ kind: 'drone', site, wave: -1, delay: rnd(0, 3), target: tgt, evasive: false });
    banner(tr('banner.surprise', { n: tgt.name })); log(tr('log.surprise', { n: tgt.name }), 'bad'); SND.ping(); buzz(50);
  } else if (ev.kind === 'reinforce') {
    const bs = airbases().filter(b => b.hp > 0 && baseCount(b) < baseCap());
    if (bs.length) {
      const sd = b => Math.min(...G.sites.map(s => dst(b.x, b.y, s.x, s.y))); bs.sort((a, b) => sd(b) - sd(a));
      const type = G.n >= Math.max(7, AIR.f15e.unlock) ? 'f15e' : 'f16'; G.air.push(mkAir(type, ++G.id, bs[0]));
      banner(tr('banner.reinforce', { a: AIR[type].short, b: bs[0].name })); buildDock();
    } else { G.credits += 150; banner(tr('banner.reinforceCr', { c: 150 })); }
    SND.chime();
  } else if (ev.kind === 'order') {
    const cand = G.assets.filter(a => a.hp > 0), tgt = cand.slice().sort((a, b) => b.tw - a.tw)[0]; if (!tgt || G.order) return;
    G.order = { asset: tgt, until: G.t + 40, hp0: tgt.hp };
    banner(tr('banner.order', { n: tgt.name })); log(tr('log.order', { n: tgt.name }), 'warn'); SND.ping();
  }
}
function updateEvents(dt) {
  if (G.lv.notes) while (G.noteIdx < G.lv.notes.length && G.t >= G.lv.notes[G.noteIdx][0]) { toast('<b>' + tr('h.radio') + '</b> ' + ht(G.lv.notes[G.noteIdx][1]), 'hist', 9000); G.noteIdx++; }
  while (G.evIdx < G.lv.events.length && G.t >= G.lv.events[G.evIdx].t) runEvent(G.lv.events[G.evIdx++]);
  for (const e of emitters()) if (e.jam > 0) {
    if (!isEmitting(e)) { e.offT = (e.offT || 0) + dt; if (e.offT >= 2) { e.jam = 0; log(tr('log.retuned', { n: e.name }), 'good'); } } else { e.offT = 0; e.jam = Math.max(0, e.jam - dt); }
  }
  if (G.order && (G.t >= G.order.until || G.order.asset.hp <= 0)) {
    const o = G.order; G.order = null;
    if (o.asset.hp > 0 && o.asset.hp >= o.hp0 - .01) { G.credits += 120; G.stats.ordersOk++; toast(tr('ev.orderOk', { n: o.asset.name }), 'gold'); SND.chime(); }
    else toast(tr('ev.orderFail', { n: o.asset.name }), 'warn');
  }
  // reabastecimiento en vuelo
  for (const o of G.air) o.tank = false;
  for (const t of G.air) if (t.def.refuel && t.state === 'out' && t.mission && t.mission.phase === 'station') {
    for (const o of G.air) if (o !== t && !o.def.refuel && (o.state === 'out' || o.state === 'rtb') && o.fuel < o.def.fuel && dst(o.x, o.y, t.x, t.y) <= t.def.refuel) { o.fuel = Math.min(o.def.fuel, o.fuel + 10 * dt); o.tank = true; }
  }
}
function step(dt) {
  updateArmResponse(dt);
  G.t += dt; rpRec(dt);
  G.credits += G.lv.income * dt;
  for (const a of G.assets) if (a.rdown > 0) { a.rdown = Math.max(0, a.rdown - dt); if (a.rdown === 0) log(tr('log.radarUp', { n: a.name }), 'good'); }
  if (G.lv.endless && G.phase === 'ops') while (G.lv.waves.length <= G.waveIdx + 1) G.lv.waves.push(endlessWave(G.lv.waves.length, G.lv));
  while (G.waveIdx < G.lv.waves.length && G.t >= G.lv.waves[G.waveIdx].t) { spawnWave(G.lv.waves[G.waveIdx], G.waveIdx); G.waveIdx++; }
  for (let i = G.pending.length - 1; i >= 0; i--) {
    const p = G.pending[i]; p.delay -= dt;
    if (p.delay <= 0) { if (p.site.alive) spawnThreat(p.kind, p.site, p.wave, p.target, p.evasive, p.detectionMultiplier); G.pending.splice(i, 1); }
  }
  if (G.sea) {
    NV.step(G, dt);
    for (const t of G.threats) if (t.alive) {   // los blancos navales se mueven: corregir el rumbo o cambiar de blanco si se ha hundido
      if (t.target.hp <= 0 || t.target.depth > 0) { const q = pickTargetAsset(); if (!q) { t.alive = false; continue; } t.target = q; }
      const k = Math.max(1, dst(t.x, t.y, t.target.x, t.target.y)); t.vx = (t.target.x - t.x) / k * t.spd; t.vy = (t.target.y - t.y) / k * t.spd;
    }
  }
  for (const t of G.threats) {
    if (!t.alive) continue;
    const d = dst(t.x, t.y, t.target.x, t.target.y);
    if (d <= t.spd * dt + 3) impact(t);
    else {
      t.x += t.vx * dt; t.y += t.vy * dt;
      if (t.evasive && t.seen) { t.age += dt; const lat = t.spd * .9 * Math.cos(t.age * 3.2 + t.ph) * clamp(d / 150, 0, 1); t.x += (-t.vy / t.spd) * lat * dt; t.y += (t.vx / t.spd) * lat * dt; }
    }
    t._surv = 1;
  }
  for (const m of G.missiles) if (m.t.alive) m.t._surv *= (1 - m.pk);
  updateDetection();
  for (const t of G.threats) {
    if (!t.alive) continue;
    if (t.tracked) { t.idT = (t.idT || 0) + dt; if (G.t - (t.ht || 0) >= 1) { t.ht = G.t; (t.hist = t.hist || []).push([t.x, t.y]); if (t.hist.length > 6) t.hist.shift(); } }
    else { t.idT = 0; t.hist = []; }
  }
  for (const a of G.air) if (a.state === 'out' || a.state === 'rtb') { if (G.t - (a.ht || 0) >= 1) { a.ht = G.t; (a.hist = a.hist || []).push([a.x, a.y]); if (a.hist.length > 7) a.hist.shift(); } } else a.hist = [];
  updateEvents(dt);
  updateUnits(dt);
  for (const a of G.air.slice()) updateAir(a, dt);
  updateMissiles(dt);
  G.threats = G.threats.filter(t => t.alive);
  for (let i = G.fx.length - 1; i >= 0; i--) { G.fx[i].t += dt; if (G.fx[i].t > G.fx[i].dur) G.fx.splice(i, 1); }
  for (const f of G.floats) f.t += dt; G.floats = G.floats.filter(f => f.t < 1.1);
  resolveWaves(); goalTick(dt);
  // fin de nivel
  if (G.sea) {
    const v = G.over || G.mode === 'tut' ? null : NV.verdict(G, G.waveIdx >= G.lv.waves.length && !G.pending.length && !G.threats.length);
    if (v) { G.goalFail = v.win ? null : v.why; endLevel(v.win); }
    return;
  }
  const ig = integrity();
  if (!G.over && (capital().hp <= 0 || ig < 25)) endLevel(false);
  else if (!G.over && G.goalFail) endLevel(false);
  else if (!G.over && G.waveIdx >= G.lv.waves.length && !G.pending.length && !G.threats.length) {
    if (G.mode === 'user' && G.goal && G.goal.t === 'evac' && goalProgress() < 1) G.endTimer = 0;   // nivel de jugador: se espera a que termine la evacuación
    else G.endTimer += dt;
    if (G.endTimer > 1.5) { if (G.goal && G.goal.t !== 'keep' && goalProgress() < 1) G.goalFail = G.goal.t; endLevel(!G.goalFail); }
  }
}

/* ============================ SELECCIÓN / PANEL ============================ */
function pickEntity(sx, sy) {
  let best = null, bd = 30 * (SET.targetAssist === 'extra' ? 3 : SET.targetAssist === 'forgiving' ? 2 : 1);
  const tryc = (kind, ref, x, y, bias) => {
    const d = dst(sx, sy, x * view.s + view.ox, y * view.s + view.oy) - (bias || 0);
    if (d < bd) { bd = d; best = { kind, ref }; }
  };
  for (const t of G.threats) if (t.alive && t.tracked) tryc('threat', t, t.x, t.y, 6);
  for (const a of G.air) if (a.state === 'out' || a.state === 'rtb') tryc('air', a, a.x, a.y, 4);
  if (G.sea) for (const f of G.sea.foes) if (f.tracked) tryc('foe', f, f.x, f.y, 5);
  for (const s of G.sites) if (s.alive) tryc('site', s, s.x, s.y, 2);
  for (const u of G.units) tryc('unit', u, u.x, u.y);
  for (const a of G.assets) if (!a.sea || a.hp > 0) tryc('asset', a, a.x, a.y);
  return best;
}
function radarPick(p) { return !!(p && !p.ref.sea && (p.kind === 'unit' || p.kind === 'asset') && emitters().includes(p.ref)); }
function hideRadarInfo() {
  const box = $('#radar-info'); if (!box) return;
  box.classList.add('hidden'); box.setAttribute('aria-hidden', 'true');
}
function showRadarInfo(p, cx, cy) {
  if (!radarPick(p)) return;
  const e = p.ref, box = $('#radar-info'), map = $('#mapwrap').getBoundingClientRect();
  const state = e.rdown > 0 ? 'damaged' : e.jam > 0 ? 'jam' : isEmitting(e) ? 'on' : 'off';
  $('#radar-info-name').textContent = e.name || e.def.short;
  $('#radar-info-state').textContent = emitTxt(e);
  $('#radar-info-range').textContent = tr('em.det', { r: Math.round(emRange(e)) });
  box.dataset.state = state; box.classList.remove('hidden'); box.setAttribute('aria-hidden', 'false');
  const w = box.offsetWidth, h = box.offsetHeight, x = cx - map.left, y = cy - map.top, gap = 12;
  let left = x + gap;
  if (left + w > map.width - 8) left = x - w - gap;
  if (left < 8 || (left < x + gap && left + w > x - gap)) left = (map.width - w) / 2;
  left = clamp(left, 8, Math.max(8, map.width - w - 8));
  let top = y - h - gap;
  if (top < 8) top = y + gap;
  if (top + h > map.height - 8) top = (map.height - h) / 2;
  top = clamp(top, 8, Math.max(8, map.height - h - 8));
  box.style.left = left + 'px'; box.style.top = top + 'px';
}
function pickTargetFor(D, sx, sy) {
  let best = null, bd = 32 * (SET.targetAssist === 'extra' ? 3 : SET.targetAssist === 'forgiving' ? 2 : 1);
  if (D.pk && D.pk.drone) for (const t of G.threats) if (t.alive && t.tracked && interceptPk(D, t) > 0) {
    const d = dst(sx, sy, t.x * view.s + view.ox, t.y * view.s + view.oy); if (d < bd) { bd = d; best = { kind: 'int', t }; }
  }
  if (G.sea && D.asv) for (const f of G.sea.foes) if (f.tracked && NV.airCan(D, f)) {
    const d = dst(sx, sy, f.x * view.s + view.ox, f.y * view.s + view.oy); if (d < bd) { bd = d; best = { kind: 'sea', s: f }; }
  }
  if (D.strike && !G.sea) for (const s of G.sites) if (s.alive && !s.sanct) {
    const d = dst(sx, sy, s.x * view.s + view.ox, s.y * view.s + view.oy); if (d < bd) { bd = d; best = { kind: 'strike', s }; }
  }
  return best;
}
function hidePanel() { if (G) { G.sel = null; const z = G.apz; G.apz = 0; if (z && !G.over) setSpeed(z); } UI.panelMore = false; const p = $('#panel'); if (p.contains(document.activeElement)) cv.focus({ preventScroll: true }); p.classList.add('hidden'); }
function select(sel) {
  if (SET.ap && G.speed > 0 && G.phase === 'ops' && !G.demo && !G.over) { G.apz = G.speed; setSpeed(0); }
  if (!G.sel || G.sel.ref !== sel.ref) UI.panelMore = false;
  G.sel = sel; renderPanel();
}
/* repetición de los últimos segundos: instantáneas a 10 Hz que se reproducen sobre el mapa */
const RP = { buf: [], acc: 0, HZ: 10, SEC: 14 };
function rpRec(dt) {
  RP.acc += dt; if (RP.acc < 1 / RP.HZ || G.over) return; RP.acc = 0;
  const cp = a => a.map(o => Object.assign({}, o));
  RP.buf.push({ threats: cp(G.threats.filter(t => t.alive)), air: cp(G.air), missiles: cp(G.missiles), units: cp(G.units), assets: cp(G.assets), fx: cp(G.fx), radars: G.radars, sea: G.sea && { foes: cp(G.sea.foes), torps: cp(G.sea.torps), tracers: cp(G.sea.tracers) } });
  if (RP.buf.length > RP.HZ * RP.SEC) RP.buf.shift();
}
function startReplay(done) {
  if (!G || RP.buf.length < 8) { done(); return; }
  G.rp = { i: 0, acc: 0, done, saved: { threats: G.threats, air: G.air, missiles: G.missiles, units: G.units, assets: G.assets, fx: G.fx, radars: G.radars, sel: G.sel }, seaF: G.sea && { foes: G.sea.foes, torps: G.sea.torps, tracers: G.sea.tracers } };
  G.sel = null; $('#overlay').classList.add('hidden'); $('#rpbar').classList.remove('hidden'); rpApply();
}
function rpApply() { const f = RP.buf[G.rp.i]; G.threats = f.threats; G.air = f.air; G.missiles = f.missiles; G.units = f.units; G.assets = f.assets; G.fx = f.fx; G.radars = f.radars; if (f.sea) Object.assign(G.sea, f.sea); $('#rpfill').style.width = (100 * G.rp.i / RP.buf.length) + '%'; }
function rpAdvance(dt) {
  const r = G.rp; r.acc += dt;
  while (r.acc >= 1 / RP.HZ) { r.acc -= 1 / RP.HZ; r.i++; if (r.i >= RP.buf.length) { endReplay(); return; } }
  rpApply();
}
function endReplay() {
  const r = G.rp; if (!r) return; Object.assign(G, r.saved); if (r.seaF) Object.assign(G.sea, r.seaF); G.rp = null; $('#rpbar').classList.add('hidden'); r.done();
}
const pb = (v, mx, col) => '<div class="pb"><i style="width:' + clamp(v / mx * 100, 0, 100) + '%' + (col ? ';background:' + col : '') + '"></i></div>';
const refund = u => G.phase === 'prep' ? (u.paid || u.def.cost) : Math.round(u.def.cost * .6);
const fwdDist = b => Math.round(Math.min(...G.sites.filter(q => q.alive).map(q => dst(b.x, b.y, q.x, q.y)), 9999));
function emitTxt(e) { return e.rdown > 0 ? tr('st.damaged', { s: Math.ceil(e.rdown) }) : e.jam > 0 ? tr('st.jammed', { s: Math.ceil(e.jam) }) : isEmitting(e) ? tr('st.emitting') : tr('st.off'); }
function emitterTag(e) { return e.rdown > 0 ? ['DMG', C.red] : e.jam > 0 ? ['JAM', C.amber] : isEmitting(e) ? ['ON', C.cyan] : ['OFF', '#97a6af']; }
function batteryEngagementReason(u, t) {
  if (u.ammo <= 0) return tr('p.cover.ammo');
  if (!t.tracked || t.lost) return tr('p.cover.track');
  if (t._surv < .22) return tr('p.cover.engaged');
  if (pkOf(u.def.pk, t.kind) <= 0) return tr('p.cover.type');
  if (u.roe === 'save' && (t.kind === 'drone' || t.kind === 'decoy')) return tr('p.cover.roe');
  const d = dst(u.x, u.y, t.x, t.y);
  if (d > u.def.range) return tr('p.cover.range', { d: Math.round(d), r: u.def.range });
  if (u.cool > 0) return tr('p.cover.reload', { s: Math.ceil(u.cool) });
  return tr('p.cover.ready');
}
function airUnavailableReason(type) {
  const fleet = G.air.filter(a => a.type === type);
  if (!fleet.length) return tr('p.airNone');
  if (fleet.every(a => a.home.hp <= 0)) return tr('p.baseInop');
  if (fleet.every(a => a.state === 'turn')) return tr('p.airRearming');
  if (fleet.every(a => a.state === 'out' || a.state === 'rtb')) return tr('p.airborne');
  return tr('p.airUnavailable');
}
function renderPanel() {
  const p = $('#panel'), s = G && G.sel;
  if (!s || UI.mode !== 'idle') { p.classList.add('hidden'); return; }
  let h = '';
  const r = s.ref;
  const seaP = G.sea && (s.kind === 'foe' || r.sea); p.classList.toggle('sea', !!seaP);
  if (seaP) {   // panel compacto: deja mar libre donde tocar y se aparta del buque seleccionado
    const y = r.y * view.s + view.oy; if (p.classList.contains('hidden') || p.dataset.sid !== String(r.id)) p.classList.toggle('up', y > view.h * .5); p.dataset.sid = String(r.id);
    h = seaPanel(s.kind, r); if (p.dataset.h === h && !p.classList.contains('hidden')) return;
    p.dataset.h = h; p.innerHTML = h; p.classList.remove('hidden'); $$('.pbtn', p).forEach(b => b.addEventListener('click', () => seaAction(b.dataset.a, b.dataset.t))); return;
  }
  p.classList.remove('up'); p.dataset.h = '';
  if (s.kind === 'asset') {
    h = '<h3 aria-level="2">' + r.name + '</h3><div class="sub">' + tr('asset.' + r.type) + '</div><div class="row"><span>' + tr('p.integrity') + '</span><span>' + Math.round(r.hp) + '%</span></div>' + pb(r.hp, 100, r.hp > 50 ? C.green : C.red);
    if (r.type === 'airbase') {
      const here = G.air.filter(q => q.home === r);
      h += '<div class="row"><span>' + tr('p.hangar') + '</span><span>' + here.length + '/' + baseCap() + '</span></div><div class="row"><span>' + tr('p.frontDist') + '</span><span>' + fwdDist(r) + '</span></div>';
      h += here.map(q => '<div class="row sm"><span>' + an(q) + (q.kills ? ' ' + '✦'.repeat(Math.min(q.kills, 6)) : '') + '</span><span>' + airStateTxt(q) + '</span></div>').join('');
    }
    if (r.radar) {
      h += '<div class="row"><span>' + tr('p.radarR', { r: r.radar }) + '</span><span>' + emitTxt(r) + '</span></div>';
      h += '<button class="pbtn" data-a="emit"' + (r.hp <= 0 ? ' disabled' : '') + '>' + tr('p.emitter') + ': <b>' + (r.emit ? 'ON' : 'OFF') + '</b><span class="pct">' + (isTargeted(r) ? '⚠ ARM' : '') + '</span></button>';
    }
  } else if (s.kind === 'unit') {
    const D = r.def;
    h = '<h3 aria-level="2">' + r.name + '</h3><div class="sub">' + D.name + '</div>';
    if (D.range) h += '<div class="row"><span>' + tr('p.ammo') + '</span><span>' + r.ammo + '/' + r.max + '</span></div>' + pb(r.ammo, r.max) + '<div class="row"><span>' + tr('p.range') + '</span><span>' + D.range + '</span></div>';
    else h += '<div class="row"><span>' + tr('p.detect') + '</span><span>' + D.radar + '</span></div>';
    h += '<div class="row"><span>' + tr('p.emitter') + '</span><span>' + (isTargeted(r) ? tr('p.armTargeted') : emitTxt(r)) + '</span></div>';
    h += '<button class="pbtn' + (isTargeted(r) ? ' danger' : '') + '" data-a="emit">' + tr('p.emitter') + ': <b>' + (r.emit ? tr('p.onTurnOff') : tr('p.offTurnOn')) + '</b></button>';
    if (D.range) {
      h += '<button class="pbtn" data-a="roe">ROE: <b>' + (r.roe === 'free' ? tr('roe.free') : tr('roe.save')) + '</b></button>';
      const cost = Math.round(D.restock * (1 - r.ammo / r.max));
      h += '<button class="pbtn" data-a="restock"' + (r.ammo >= r.max || G.credits < cost ? ' disabled' : '') + '>' + tr('p.restock') + ' <span class="pct">◈ ' + cost + '</span></button>';
    }
    h += '<button class="pbtn" data-a="sell">' + tr('p.sell') + ' <span class="pct">+◈ ' + refund(r) + '</span></button>';
  } else if (s.kind === 'air') {
    const D = r.def;
    h = '<h3 aria-level="2">' + r.label + '</h3><div class="sub">' + tr('p.airSub', { name: D.name, b: r.home.name, st: airStateTxt(r) }) + '</div>';
    if (r.state === 'hangar') {
      if (G.phase === 'prep') {
        h += '<div class="sub">' + tr('p.rebase') + '</div>';
        for (const b of airbases()) if (b !== r.home) h += '<button class="pbtn" data-a="rebase" data-t="' + b.id + '"' + (b.hp <= 0 || baseCount(b) >= baseCap() ? ' disabled' : '') + '>→ ' + b.name + '<span class="pct">' + baseCount(b) + '/' + baseCap() + tr('p.front', { n: fwdDist(b) }) + '</span></button>';
        if (r.home.hp > 0 && planSlots(r.type) > 0) h += '<button class="pbtn" data-a="sortie">' + tr('p.planSortie') + ' <span class="pct">' + tr('p.tapMap') + '</span></button>';
        const plans = G.plannedAir.map((p, i) => ({ p, i })).filter(q => q.p.type === r.type);
        if (plans.length) h += '<div class="sub">' + tr('p.plannedSorties') + '</div>' + plans.map(q => '<button class="pbtn" data-a="cancelPlan" data-t="' + q.i + '">' + AIR[q.p.type].short + ' → ' + (q.p.kind === 'strike' ? (G.sites.find(s => s.id === q.p.siteId) || {}).name || tr('mis.strike') : q.p.kind.toUpperCase()) + ' <span class="pct">' + tr('p.planRemove') + '</span></button>').join('');
      } else h += (r.home.hp > 0 ? '<button class="pbtn" data-a="sortie">' + tr('p.sortie') + ' <span class="pct">' + tr('p.tapMap') + '</span></button>' : '<div class="sub">' + tr('p.baseInop') + '</div>');
    } else if (r.state === 'turn') {
      h += '<div class="row"><span>' + tr('p.turn') + '</span><span>' + Math.ceil(r.turn) + 's</span></div>';
    } else {
      h += '<div class="row"><span>' + tr('p.fuel') + '</span><span>' + Math.round(r.fuel) + 's</span></div>' + pb(r.fuel, D.fuel, C.amber);
      if (D.ammo) h += '<div class="row"><span>' + tr('p.missiles') + '</span><span>' + r.ammo + '/' + D.ammo + '</span></div>' + pb(r.ammo, D.ammo);
      h += '<button class="pbtn" data-a="rtb">' + tr('p.rtb') + '</button>';
      if (r.state === 'out') h += '<button class="pbtn" data-a="retask">' + tr('p.retask') + '</button>';
    }
  } else if (s.kind === 'site') {
    h = '<h3 aria-level="2">' + r.name + '</h3><div class="sub">' + tr('p.siteSub', { aa: Math.round(r.def * 100) }) + '</div>';
    const enr = G.air.filter(a => a.mission && a.mission.kind === 'strike' && a.mission.site === r);
    if (G.phase === 'prep' && !r.sanct) h += '<div class="sub">' + tr('p.siteprep') + '</div>';
    let any = false;
    if (r.sanct) h += '<div class="sub" style="color:var(--amber)">' + tr('hist.sanct') + '</div>';
    else for (const type of ['f15e', 'f16', 'ah64', 'mq9']) {
      const D = AIR[type]; if (G.n < D.unlock || (G.lv.allow && !G.lv.allow.air.has(type))) continue;
      const rc = G.phase === 'prep' ? planSlots(type) : readyCount(type), p = strikeP(D, r), bs = bestReady(type, r.x, r.y);
      let acc = p; for (const e of enr) acc = 1 - (1 - acc) * (1 - strikeP(e.def, r));
      any = true;
      h += '<button class="pbtn danger" data-a="strike" data-t="' + type + '"' + (rc ? '' : ' disabled') + '>' + D.short + (G.phase === 'prep' ? ' ' + tr('p.planLabel') : ' ×' + rc) + (bs ? ' <small>' + Math.ceil(dst(bs.home.x, bs.home.y, r.x, r.y) / D.speed) + 's</small>' : '') + '<span class="pct">' + Math.round(p * 100) + '%' + (enr.length ? ' → ' + Math.round(acc * 100) + '%' : '') + '</span>' + (!rc ? '<small class="block-reason">' + airUnavailableReason(type) + '</small>' : '') + '</button>';
    }
    if (enr.length) h += '<div class="sub" style="margin-top:6px">' + tr('p.enroute') + enr.map(e => e.label).join(', ') + '</div>';
    if (!any && G.phase === 'ops') h += '<div class="sub">' + tr('p.noStrike') + '</div>';
  } else if (s.kind === 'threat') {
    const tgt = r.target, eta = dst(r.x, r.y, tgt.x, tgt.y) / r.spd;
    h = '<h3 aria-level="2">H-' + String(r.id).padStart(3, '0') + ' ' + r.D.tag + '</h3><div class="sub">' + tr('p.threatSub', { name: r.kind === 'decoy' ? THREAT.drone.name : r.D.name, tgt: tgt.name }) + '</div>' +
      '<div class="row"><span>' + tr('p.impactIn') + '</span><span>' + Math.ceil(eta) + 's</span></div>';
    if (r.kind === 'arm') h += '<div class="sub">' + tr('p.armHint', { n: tgt.name }) + '</div><button class="pbtn danger" data-a="emit-t">' + tgt.name + ': ' + (isEmitting(tgt) ? tr('p.turnOff') : tr('p.turnOn')) + '</button>';
    for (const type of ['f16', 'f15e', 'ah64']) {
      const D = AIR[type]; if (G.n < D.unlock || (G.lv.allow && !G.lv.allow.air.has(type))) continue;
      const pk = interceptPk(D, r), rc = readyCount(type), bs = bestReady(type, r.x, r.y);
      const t2 = bs ? dst(bs.home.x, bs.home.y, r.x, r.y) / D.speed : 0;
      const blocked = G.phase !== 'ops' ? tr('p.cover.phase') : pk <= 0 ? tr('p.cover.type') : !rc ? airUnavailableReason(type) : '';
      h += '<button class="pbtn" data-a="int" data-t="' + type + '"' + (rc && pk > 0 && G.phase === 'ops' ? '' : ' disabled') + '>' + tr('p.intercept') + ' ' + D.short + ' ×' + rc + (bs ? ' <small style="color:' + (t2 > eta ? C.red : C.dim) + '">' + Math.ceil(t2) + 's' + (t2 > eta ? ' ' + tr('p.late') : '') + '</small>' : '') + '<span class="pct">' + Math.round(pk * 100) + '%</span>' + (blocked ? '<small class="block-reason">' + blocked + '</small>' : '') + '</button>';
    }
    const batteries = G.units.filter(u => u.def.range > 0);
    if (batteries.length) h += '<section class="coverage"><b>' + tr('p.cover.title') + '</b>' + batteries.map(u => {
      const reason = batteryEngagementReason(u, r), ready = reason === tr('p.cover.ready');
      return '<div class="coverage-row ' + (ready ? 'ready' : '') + '"><span>' + (ready ? '✓' : '·') + ' ' + u.name + '</span><span>' + reason + '</span></div>';
    }).join('') + '</section>';
  }
  if (SET.infoDensity === 'focused') {
    h = h.replace('</h3>', '</h3><button class="panel-more" data-a="details">' + tr(UI.panelMore ? 'a11y.lessDetails' : 'a11y.moreDetails') + '</button>');
  }
  const same = p.dataset.k === String(s.kind) && p.__h === h, act = p.contains(document.activeElement) ? document.activeElement.dataset : null; p.dataset.k = s.kind; p.__h = h;
  if (!same) p.innerHTML = h;
  p.classList.toggle('details-open', SET.infoDensity === 'full' || UI.panelMore); p.classList.remove('hidden');
  if (same) return;
  $$('.pbtn', p).forEach(b => b.addEventListener('click', () => panelAction(b.dataset.a, b.dataset.t)));
  if (act) { const b = $$('button', p).find(q => q.dataset.a === act.a && q.dataset.t === act.t && !q.disabled) || $('button:not(:disabled)', p); if (b) b.focus({ preventScroll: true }); }
}
function seaState(u) {
  const o = u.order, d = NV.isSub(u) && u.depth ? tr('nv.d' + u.depth) + ' · ' : '';
  return d + (o === 'attack' ? tr('nv.o.attack', { n: u.foe ? NV.label(u.foe) : '' }) : tr('nv.o.' + o));
}
function seaPanel(kind, r) {
  const btn = (a, t, txt, on, off) => '<button class="pbtn' + (on ? ' sel' : '') + '" data-a="' + a + '" data-t="' + t + '"' + (off ? ' disabled' : '') + (on != null ? ' aria-pressed="' + !!on + '"' : '') + '>' + txt + '</button>';
  if (kind === 'foe') {
    const known = r.idT >= 3, f = r; let h = '<h3 aria-level="2">' + NV.label(r) + '</h3><div class="sub">' + (f.tracked ? tr(f.k === 'uboat' ? 'nv.f.sub' + Math.min(1, f.depth) : known ? 'nv.f.' + f.k : 'nv.f.ship') : tr('nv.f.lost')) + (known && f.hp < f.maxhp ? ' · ' + tr('nv.hull', { p: Math.ceil(f.hp / f.maxhp * 100) }) : '') + '</div>';
    for (const t of Object.keys(AIR)) { const D = AIR[t]; if (!D.asv || !G.lv.allow.air.has(t) || !totalCount(t)) continue; const rc = readyCount(t); h += btn('airsea', t, D.short + ' ×' + rc + '<span class="pct">' + Math.round(NV.airPk(G.sea, D, f) * 100) + '%</span>', null, !rc || !NV.airCan(D, f)); }
    return h + '<div class="sub">' + tr('nv.f.tip') + '</div>';
  }
  if (kind === 'asset') return '<h3 aria-level="2">' + r.name + '</h3><div class="sub">' + tr('nv.a.' + r.type) + ' · ' + tr('nv.hull', { p: Math.round(r.hp) }) + '</div>' + (G.phase === 'ops' ? btn('scatter', '', G.sea.scatter ? tr('nv.scattered') : tr('nv.scatter'), null, G.sea.scatter) : '') + (r.type === 'airbase' ? '<div class="sub">' + tr('nv.carrierTip') + '</div>' : '');
  const S = r.def.sea, sub = NV.isSub(r), ops = G.phase === 'ops';
  let h = '<h3 aria-level="2">' + r.name + '</h3><div class="sub">' + r.def.name + ' · ' + tr('nv.hull', { p: Math.ceil(r.hp / r.maxhp * 100) }) + (S.dc ? ' · ' + tr('nv.dc', { n: r.dc }) : '') + (S.torp ? ' · ' + tr('nv.torp', { n: r.torp }) : '') + (sub ? ' · ' + tr('nv.batt', { p: Math.round(r.batt) }) : '') + (r.max ? ' · ' + tr('nv.aa', { n: r.ammo }) : '') + '</div>';
  h += '<div class="sub ord">' + (ops ? seaState(r) + ' — ' + tr('nv.tapSea') : tr('nv.tapPrep')) + '</div>';
  if (sub) h += [0, 1, 2].map(d => btn('depth', d, tr('nv.d' + d), r.dWant === d, d > 0 && r.batt <= 5)).join('');
  if (ops && G.sea.c && !G.sea.scatter) h += btn('rejoin', '', tr('nv.rejoin'), r.order === 'escort');
  if (ops) h += btn('stop', '', tr(sub ? 'nv.silent' : 'nv.stop'), r.order === 'hold') + btn('add', '', tr('nv.route'), r.add);
  if (S.sonar) h += btn('sonar', '', tr(r.sonar === 'act' ? 'nv.sonarA' : 'nv.sonarP'), r.sonar === 'act');
  if (NV.hasRadar(G.sea, r)) h += btn('emit', '', tr('nv.radar') + ' ' + (r.emit ? 'ON' : 'OFF'), r.emit);
  h += btn('fire', '', tr(r.roe === 'free' ? 'nv.free' : 'nv.hold'), r.roe === 'free');
  if (S.dc && G.sea.c) h += btn('chase', '', tr('nv.chase') + ' ' + (r.chase ? 'ON' : 'OFF'), r.chase);
  if (r.def.range && rsLack(r) > .01) h += btn('restock', '', tr('p.restock') + ' <span class="pct">◈' + rsCost(r) + '</span>', null, G.credits < rsCost(r));
  if (!ops && r.paid) h += btn('sell', '', tr('p.sell') + ' <span class="pct">+◈' + r.paid + '</span>');
  return h;
}
function seaAction(a, t) {
  const s = G.sel; if (!s || G.over) return; const r = s.ref, N = G.sea;
  if (a === 'depth') { if (G.phase === 'prep') r.depth = r.dWant = +t; else NV.setDepth(r, +t); }
  else if (a === 'rejoin') NV.rejoin(N, r);
  else if (a === 'stop') NV.stop(r);
  else if (a === 'add') r.add = !r.add;
  else if (a === 'sonar') r.sonar = r.sonar === 'act' ? 'pas' : 'act';
  else if (a === 'fire') r.roe = r.roe === 'free' ? 'hold' : 'free';
  else if (a === 'chase') r.chase = !r.chase;
  else if (a === 'emit') { toggleEmit(r); return; }
  else if (a === 'restock') { const c = rsCost(r); if (G.credits >= c) { G.stats.spentCredits += c; rsFill(r); log(tr('log.resupplied', { n: r.name })); } }
  else if (a === 'sell') { G.credits += r.paid; G.units.splice(G.units.indexOf(r), 1); N.roster.splice(N.roster.indexOf(r), 1); hidePanel(); refreshTop(); buildDock(); return; }
  else if (a === 'scatter') { if (NV.scatter(N, G)) { banner(tr('nv.scattered')); log(tr('nv.scatterLog'), 'warn'); } }
  else if (a === 'airsea') { const af = bestReady(t, r.x, r.y); if (af && launchMission(af, { kind: 'sea', foe: r })) log(af.label + ' → ' + NV.label(r)); }
  SND.ping(); renderPanel(); refreshDock(); refreshTop();
}
/* Con un buque propio seleccionado, tocar el mapa es una orden: mar = ir allí; contacto enemigo = perseguir y atacar. Devuelve true si el toque se ha consumido. */
function seaTap(p, sx, sy) {
  const u = G.sel && G.sel.kind === 'unit' && G.sel.ref.sea ? G.sel.ref : null; if (!u || G.over) return false;
  if (p && p.ref === u) { if (dst(sx, sy, u.x * view.s + view.ox, u.y * view.s + view.oy) < 16) { hidePanel(); refreshDock(); return true; } p = null; }   // justo encima: deseleccionar; algo más allá: orden corta
  if (p && p.kind === 'foe') { NV.attack(u, p.ref); log(tr('nv.attacking', { u: u.name, n: NV.label(p.ref) }), 'warn'); SND.ping(); renderPanel(); refreshDock(); return true; }
  if (p) return false;
  const x = (sx - view.ox) / view.s, y = (sy - view.oy) / view.s, no = NV.move(G.sea, u, x, y, G.phase === 'prep');
  if (no) { log(tr(no), 'warn'); toast(tr(no), 'warn', 2200); } else { fx(clamp(x, 14, WW - 14), clamp(y, 14, WH - 14), C.cyan, 12, .5); SND.ping(); }
  renderPanel(); refreshDock(); return true;
}
function panelAction(a, type) {
  const s = G.sel; if (!s || G.over) return;
  if (a === 'details') { UI.panelMore = !UI.panelMore; renderPanel(); return; }
  const r = s.ref;
  if (a === 'roe') r.roe = r.roe === 'free' ? 'save' : 'free';
  else if (a === 'emit') { toggleEmit(r); return; }
  else if (a === 'emit-t') { toggleEmit(r.target); renderPanel(); return; }
  else if (a === 'restock') { const c = Math.round(r.def.restock * (1 - r.ammo / r.max)); if (G.credits >= c) { G.credits -= c; G.stats.spentCredits += c; r.ammo = r.max; r.low = false; log(tr('log.resupplied', { n: r.name })); } }
  else if (a === 'sell') { G.credits += refund(r); G.units.splice(G.units.indexOf(r), 1); hidePanel(); refreshTop(); refreshDock(); return; }
  else if (a === 'rtb') startRTB(r);
  else if (a === 'retask') armMode({ kind: 'air', id: r.type }, r);
  else if (a === 'sortie') { if (G.phase !== 'prep' || planSlots(r.type) > 0) armMode({ kind: 'air', id: r.type }, r); else log(tr('log.noCells', { a: r.def.short }), 'warn'); }
  else if (a === 'cancelPlan') { const i = Number(type); if (G.phase === 'prep' && Number.isInteger(i) && G.plannedAir[i]) { const [p] = G.plannedAir.splice(i, 1); log(tr('log.planCancelled', { a: AIR[p.type].short }), 'warn'); } }
  else if (a === 'rebase') { const b = G.assets.find(x => x.id === type); if (b && b.hp > 0 && baseCount(b) < baseCap()) { r.home = b; r.x = b.x; r.y = b.y; r.moved = true; log(r.label + ' → ' + b.name, 'good'); } }
  else if (a === 'strike') { if (r.sanct) return; if (G.phase === 'prep') { queueAirPlan(type, { kind: 'strike', site: r }); } else { const af = bestReady(type, r.x, r.y); if (af && launchMission(af, { kind: 'strike', site: r })) log(af.label + ' (' + af.home.name + ') → ' + r.name + ' (ATAQUE)'); } }
  else if (a === 'int') { const af = bestReady(type, r.x, r.y); if (af && launchMission(af, { kind: 'int', target: r })) log(af.label + ' (' + af.home.name + ') → H-' + r.id + ' (INTERCEPT.)'); }
  renderPanel(); refreshDock(); refreshTop();
}

/* ============================ PUNTERO EN EL MAPA ============================ */
function toWorld(cx, cy) { const r = cv.getBoundingClientRect(); return [(cx - r.left - view.ox) / view.s, (cy - r.top - view.oy) / view.s, cx - r.left, cy - r.top, r]; }
const GHOST_UP = 46;   // px que sube la unidad respecto al dedo para que no la tape
function setGhost(cx, cy, ptype, dragging) {
  const [wx, wy, sx, sy, r] = toWorld(cx, cy);
  if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) { UI.ghost = null; return; }
  const off = ptype === 'mouse' ? 0 : GHOST_UP;
  const g = { x: wx, y: wy - off / view.s, valid: true, raw: [sx, sy], target: null };
  if (UI.mode === 'place') g.valid = validPlace(g.x, g.y, SAM[UI.spec.id]);
  else if (UI.mode === 'mission') {
    const D = AIR[UI.spec.id], tg = pickTargetFor(D, sx, sy);
    if (tg) { g.target = tg; g.x = wx; g.y = wy; }
  }
  UI.ghost = g;
}
function commitGhost() {
  const g = UI.ghost; if (!g || !G || G.over) return false;
  if (UI.mode === 'place') {
    const ok = placeUnit(SAM[UI.spec.id], g.x, g.y);
    if (!ok && !g.valid) toast(SAM[UI.spec.id].naval ? tr('log.badPosSea') : tr('log.badPos'), 'warn', 2200);
    return ok;
  }
  if (UI.mode === 'mission') {
    const D = AIR[UI.spec.id];
    let m;
    if (g.target && g.target.kind === 'int') m = { kind: 'int', target: g.target.t };
    else if (g.target && g.target.kind === 'sea') m = { kind: 'sea', foe: g.target.s };
    else if (g.target && g.target.kind === 'strike') m = { kind: 'strike', site: g.target.s };
    else m = missionStation(stationKind(D), clamp(g.x, 20, WW - 20), clamp(g.y, 20, WH - 20));
    if (G.phase === 'prep') return queueAirPlan(D.id, m);
    const tp = m.kind === 'int' ? m.target : m.kind === 'sea' ? m.foe : m.kind === 'strike' ? m.site : m;
    const af = UI.spec.af || bestReady(D.id, tp.x, tp.y);
    if (!af) { log(tr('log.noCells', { a: D.short }), 'warn'); return false; }
    if (launchMission(af, m)) {
      const lbl = m.kind === 'int' ? tr('mis.int') + ' H-' + m.target.id : m.kind === 'sea' ? NV.label(m.foe) : m.kind === 'strike' ? tr('mis.strike') + ' ' + m.site.name : m.kind.toUpperCase();
      log(af.label + ' (' + af.home.name + ') → ' + lbl);
      if (m.kind === 'strike') log(tr('log.prob', { p: Math.round(strikeP(D, m.site) * 100) }));
      refreshDock(); return true;
    }
  }
  return false;
}
const PT = new Map(); let pinch = null, radarPressTimer = 0;
function startPinch() {
  const [a, b] = [...PT.values()], r = cv.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: view.zoom, wx: (mx - view.ox) / view.s, wy: (my - view.oy) / view.s };
  clearTimeout(radarPressTimer); radarPressTimer = 0; hideRadarInfo(); UI.ptr = null; UI.ghost = null;
}
function movePinch() {
  if (PT.size < 2) return; const [a, b] = [...PT.values()], r = cv.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  view.zoom = clamp(pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0, 1, view.zmax); view.s = view.fit * view.zoom;
  view.ox = mx - pinch.wx * view.s; view.oy = my - pinch.wy * view.s; clampPan(); view.dirty = true; zoomUI();   // pellizco + arrastre con dos dedos
}
function initPointer() {
  document.addEventListener('pointerdown', e => { UI.touch = e.pointerType === 'touch'; }, { capture: true, passive: true });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const lift = e => { PT.delete(e.pointerId); if (pinch && PT.size < 2) pinch = null; if (UI.pan && UI.pan.id === e.pointerId) UI.pan = null; };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('wheel', e => { if (!G) return; e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(view.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const zc = (f) => () => zoomAt(view.zoom * f, view.w / 2, view.h / 2);
  $('#zin').onclick = zc(1.5); $('#zout').onclick = zc(1 / 1.5); $('#zlvl').onclick = resetZoom; zoomUI();
  cv.addEventListener('pointerdown', e => {
    if (!G) return;
    SND.init(); if (eventLogOpen) setEventLogOpen(false); hideRadarInfo();
    PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'mouse' && e.button !== 0) { UI.pan = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ok */ } return; }
    if (PT.size === 2) { startPinch(); return; }
    if (PT.size > 2) return;
    UI.ptr = { lx: e.clientX, ly: e.clientY,  id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, moved: false, type: e.pointerType };
    if (UI.mode !== 'place') { const [, , px, py] = toWorld(e.clientX, e.clientY), ch = hitChip(px, py); if (ch) UI.ptr.chip = ch; }
    if (UI.mode === 'idle' && !UI.ptr.chip && PT.size === 1) {
      const [, , sx, sy] = toWorld(e.clientX, e.clientY), candidate = pickEntity(sx, sy);
      if (radarPick(candidate)) {
        UI.ptr.radarTarget = candidate; const id = e.pointerId, cx = e.clientX, cy = e.clientY;
        clearTimeout(radarPressTimer); radarPressTimer = setTimeout(() => {
          if (UI.ptr && UI.ptr.id === id && UI.ptr.radarTarget === candidate && !UI.ptr.moved && PT.size === 1) { UI.ptr.radarLong = true; showRadarInfo(candidate, cx, cy); }
        }, 460);
      }
    }
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
    if (UI.mode !== 'idle') setGhost(e.clientX, e.clientY, e.pointerType);
  });
  cv.addEventListener('pointermove', e => {
    if (!G) return;
    if (PT.has(e.pointerId)) PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) { movePinch(); return; }
    if (UI.pan && UI.pan.id === e.pointerId) { panBy(e.clientX - UI.pan.x, e.clientY - UI.pan.y); UI.pan.x = e.clientX; UI.pan.y = e.clientY; return; }
    if (UI.ptr && UI.ptr.id === e.pointerId) {
      UI.ptr.cx = e.clientX; UI.ptr.cy = e.clientY; if (Math.hypot(e.clientX - UI.ptr.x, e.clientY - UI.ptr.y) > 8) { UI.ptr.moved = true; clearTimeout(radarPressTimer); radarPressTimer = 0; }
      if (UI.ptr.moved && UI.mode === 'idle' && !UI.ptr.chip && view.zoom > 1.001) { panBy(e.clientX - UI.ptr.lx, e.clientY - UI.ptr.ly); UI.ptr.lx = e.clientX; UI.ptr.ly = e.clientY; }   // un dedo arrastra el mapa ampliado
    }
    if (UI.mode !== 'idle' && (e.pointerType === 'mouse' || UI.ptr)) setGhost(e.clientX, e.clientY, e.pointerType);
  });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !UI.ptr) UI.ghost = null; });
  cv.addEventListener('pointercancel', () => { clearTimeout(radarPressTimer); radarPressTimer = 0; UI.ptr = null; hideRadarInfo(); if (UI.mode !== 'idle') UI.ghost = null; });
  cv.addEventListener('pointerup', e => {
    if (!G || !UI.ptr || UI.ptr.id !== e.pointerId) return;
    const was = UI.ptr; UI.ptr = null; clearTimeout(radarPressTimer); radarPressTimer = 0;
    const [, , sx, sy] = toWorld(e.clientX, e.clientY);
    if (was.chip) {
      const ch = was.chip, a = ch.a;
      if (!was.moved) { chipTap(ch); return; }
      if ((G.phase === 'ops' || G.phase === 'prep') && a.state === 'hangar' && a.home.hp > 0 && !G.over) {   // arrastrar la ficha hasta el destino = orden directa
        if (UI.mode !== 'idle') cancelMode(); G.sel = null; hidePanel(); armMode({ kind: 'air', id: a.type }, a); setGhost(e.clientX, e.clientY, e.pointerType);
        commitGhost(); cancelMode(); renderPanel(); refreshDock(); refreshTop();
      }
      return;
    }
    if (UI.mode === 'idle') {
      if (was.radarLong) return;
      if (!was.moved) { const p = pickEntity(sx, sy); if (G.sea && seaTap(p, sx, sy)) return; if (p && was.radarTarget && p.ref === was.radarTarget.ref && radarPick(p)) { toggleEmit(p.ref); return; } if (p) select(p); else hidePanel(); }
      return;
    }
    setGhost(e.clientX, e.clientY, e.pointerType);
    const persistent = UI.mode === 'place';
    const ok = commitGhost();
    if (e.pointerType !== 'mouse') UI.ghost = null;
    if (ok) {
      if (persistent) { if (G.credits < placeCost(SAM[UI.spec.id])) cancelMode(); }
      else cancelMode();
    }
    refreshDock(); refreshTop();
  });
  addEventListener('keydown', e => {
    if (!G || !$('#overlay').classList.contains('hidden')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (uiKey(e)) return;
    const ids = Object.keys(cardRefs), norm = x => x === ' ' ? ' ' : x.length === 1 ? x.toLowerCase() : x;
    const k = norm(e.key);
    const cardAt = KEY_ACTIONS.slice(0, 8).findIndex(a => norm(actionKey(a)) === k);
    if (cardAt >= 0 && ids[cardAt]) { const id = ids[cardAt], sp = cardRefs[id].spec; if (UI.spec && UI.spec.id === id && UI.mode !== 'idle') cancelMode(); else if (canArm(sp)) armMode(sp); return; }
    if (k === norm(actionKey('tab'))) { e.preventDefault(); UI.tab = ({ def: 'air', air: 'rad', rad: 'def' })[UI.tab]; cancelMode(); buildDock(); return; }
    if (k === norm(actionKey('zoomIn')) || k === '=') { zoomAt(view.zoom * 1.4, view.w / 2, view.h / 2); return; }
    if (k === norm(actionKey('zoomOut'))) { zoomAt(view.zoom / 1.4, view.w / 2, view.h / 2); return; }
    if (k === norm(actionKey('zoomReset'))) { resetZoom(); return; }
    if (k === norm(actionKey('resupply'))) { restockAll(); return; }
    if (k === norm(actionKey('pause'))) { showPause(); return; }
    if (k === norm(actionKey('speed'))) { e.preventDefault(); setSpeed(G.speed ? 0 : 1); }
    else if (e.key === '1') setSpeed(1); else if (e.key === '2') setSpeed(2); else if (e.key === '3') setSpeed(4);
    else if (e.key === 'Escape') { if (!$('#radar-info').classList.contains('hidden')) hideRadarInfo(); else if (eventLogOpen) setEventLogOpen(false); else if (UI.mode !== 'idle' || G.sel) { cancelMode(); hidePanel(); } else showPause(); }
  });
}

/* ---- Teclado: Tab recorre la interfaz; en el mapa, flechas mueven un cursor e Intro equivale a tocar. Reutiliza los eventos de puntero, así que todo lo que se hace con el ratón se hace igual. ---- */
const KB = { x: null, y: 0, on: false };
function kbHide() { if (!KB.on) return; KB.on = false; $('#kbcur').classList.add('hidden'); }
function kbFire(type) {
  const r = cv.getBoundingClientRect();
  cv.dispatchEvent(new PointerEvent(type, { pointerId: 9001, pointerType: 'mouse', button: 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: r.left + KB.x, clientY: r.top + KB.y, bubbles: true }));
}
function kbShow() {
  if (KB.x == null) { KB.x = view.w / 2; KB.y = view.h / 2; }
  KB.x = clamp(KB.x, 4, view.w - 4); KB.y = clamp(KB.y, 4, view.h - 4); KB.on = true;
  const c = $('#kbcur'); c.classList.remove('hidden'); c.style.left = KB.x + 'px'; c.style.top = KB.y + 'px';
  if (UI.mode !== 'idle') kbFire('pointermove');
  const ch = UI.mode !== 'place' && hitChip(KB.x, KB.y), p = ch ? { ref: ch.a } : pickEntity(KB.x, KB.y), q = p && p.ref;
  const txt = q ? q.label || q.name || (p.kind === 'foe' ? NV.label(q) : 'H-' + String(q.id).padStart(3, '0')) : UI.mode === 'place' && UI.ghost ? tr(UI.ghost.valid ? 'a.placeOk' : 'a.placeBad') : '';
  if ($('#kbsay').textContent !== txt) $('#kbsay').textContent = txt;
}
function uiKey(e) {   // true = la tecla era para la interfaz, no un atajo del juego
  const a = document.activeElement, onMap = !a || a === document.body || a === cv, act = e.key === 'Enter' || e.key === ' ';
  if (e.key === 'Tab') return true;
  if (act && a && a.matches('button,summary,a,input,select,textarea')) return true;   // el navegador ya lo pulsa
  if (act && a && a.matches('[role=button]')) {
    e.preventDefault(); const c = a.dataset.id && cardRefs[a.dataset.id];
    if (!c || c.el !== a) { a.click(); return true; }
    if (UI.spec && UI.spec.id === c.spec.id && UI.mode !== 'idle') cancelMode(); else if (canArm(c.spec)) { armMode(c.spec); cv.focus({ preventScroll: true }); kbShow(); }
    return true;
  }
  if (!onMap) return false;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) {
    e.preventDefault(); if (a !== cv) cv.focus({ preventScroll: true });
    if (KB.on) { const n = e.shiftKey ? 48 : 14, nx = KB.x + d[0] * n, ny = KB.y + d[1] * n; if (nx < 24 || nx > view.w - 24 || ny < 24 || ny > view.h - 24) panBy(-d[0] * n, -d[1] * n); KB.x = nx; KB.y = ny; }
    kbShow(); return true;
  }
  if (e.key === 'Enter' && KB.on) {
    e.preventDefault(); kbFire('pointerdown'); kbFire('pointerup'); kbShow();
    const b = $('#panel:not(.hidden) button:not(:disabled)'); if (b) b.focus({ preventScroll: true });
    return true;
  }
  return false;
}
function initFocus() {
  cv.addEventListener('blur', kbHide);
  cv.addEventListener('pointerdown', e => { if (e.isTrusted) kbHide(); });
  // tras un clic real el botón suelta el foco: así Espacio sigue siendo pausa para quien juega con ratón
  $('#app').addEventListener('click', e => { const a = document.activeElement; if (e.detail > 0 && a && a !== cv && $('#app').contains(a) && a.matches('button,[role=button]')) a.blur(); });
  // con una pantalla abierta, el HUD de debajo no existe para el teclado ni para el lector
  const o = $('#overlay'), app = $('#app'), sync = () => { app.inert = !o.classList.contains('hidden'); };
  new MutationObserver(sync).observe(o, { attributes: true, attributeFilter: ['class'] }); sync();
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || o.classList.contains('hidden')) return;
    const a = document.activeElement; if (a && a.matches('input,textarea,select')) { a.blur(); return; }
    const b = overlayBack(); if (b) { e.stopImmediatePropagation(); b.click(); }
  });
}
const overlayBack = () => { const o = $('#overlay'); return $('[data-a=back]', o) || $('[data-a=no]', o) || $('[data-a=res]', o) || $('[data-a=resume]', o) || $('[data-a=menu]', o); };

/* ============================ RENDER ============================ */
/* ---- Zoom y desplazamiento del mapa: view.fit = escala que encaja todo el mapa; view.zoom = 1…zmax. Los símbolos mantienen su tamaño en píxeles. ---- */
function clampPan() {
  const mw = WW * view.s, mh = WH * view.s;
  view.ox = mw <= view.w ? (view.w - mw) / 2 : clamp(view.ox, view.w - mw, 0);
  view.oy = mh <= view.h ? (view.h - mh) / 2 : clamp(view.oy, view.h - mh, 0);
}
function fitView() { view.fit = Math.min(view.w / WW, view.h / WH) * .995; view.zoom = clamp(view.zoom || 1, 1, view.zmax); view.s = view.fit * view.zoom; clampPan(); view.dirty = true; }
function zoomAt(z, ax, ay) {   // (ax, ay) en píxeles del mapa: el punto del mundo bajo él se queda quieto
  z = clamp(z, 1, view.zmax); const wx = (ax - view.ox) / view.s, wy = (ay - view.oy) / view.s;
  view.zoom = z; view.s = view.fit * z; view.ox = ax - wx * view.s; view.oy = ay - wy * view.s; clampPan(); view.dirty = true; zoomUI();
}
function panBy(dx, dy) { view.ox += dx; view.oy += dy; clampPan(); view.dirty = true; }
function resetZoom() { view.zoom = 1; fitView(); zoomUI(); }
function zoomUI() {
  const l = $('#zlvl'); if (!l) return; l.textContent = '×' + view.zoom.toFixed(1); l.setAttribute('aria-label', 'Zoom ' + l.textContent);
  $('#zin').disabled = view.zoom >= view.zmax - .01; $('#zout').disabled = view.zoom <= 1.01;
}
function resize() {
  const wrap = $('#mapwrap'), w = wrap.clientWidth, h = wrap.clientHeight;
  if (!w || !h) return;
  view.dpr = Math.min(devicePixelRatio || 1, 2); view.w = w; view.h = h;
  cv.width = Math.round(w * view.dpr); cv.height = Math.round(h * view.dpr);
  fitView();
  view.R = clamp(5.5 + Math.min(w, h) / 100, 8, 12) * SET.scale;
  if (window.__rot) window.__rot();
  renderBG();
}
function polyPath(c, poly) { c.beginPath(); poly.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
function drawPlaceLabels(c, places, project, fontSize, radius) {
  if (!places || !places.length) return;
  c.save(); c.font = '700 ' + fontSize + 'px ui-monospace,Consolas,monospace'; c.lineWidth = Math.max(2, fontSize * .28); c.textBaseline = 'middle';
  for (const place of places) {
    const p = project(place.lat, place.lon), o = place.offset || [0, 0], q = project(place.lat + o[1], place.lon + o[0]);
    const right = o[0] >= 0; c.textAlign = right ? 'left' : 'right';
    c.strokeStyle = 'rgba(4,8,12,.95)'; c.fillStyle = place.owner === 'england' ? '#ff9a9a' : '#78c2ff';
    c.beginPath(); c.arc(p[0], p[1], radius, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0] + (right ? -3 : 3), q[1]); c.strokeStyle = 'rgba(220,235,245,.62)'; c.lineWidth = Math.max(1, fontSize * .08); c.stroke();
    const text = ht(place.key) || place.name || place.id, x = q[0] + (right ? 4 : -4);
    c.lineWidth = Math.max(2, fontSize * .28); c.strokeText(text, x, q[1]); c.fillText(text, x, q[1]);
  }
  c.restore();
}
// Relleno y borde de la tierra por bando (propio/hostil/neutral); el editor de niveles usa los mismos.
const LAND_SIDE = { f: ['#142630', 'rgba(62,166,255,.65)'], h: ['#271a1d', 'rgba(255,90,90,.5)'], n: ['#161e24', 'rgba(140,160,175,.3)'] };
function renderBG() {
  bg.width = cv.width; bg.height = cv.height;
  const c = bg.getContext('2d');
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const SK = ERA && ERA.skin;
  c.fillStyle = '#04070a'; c.fillRect(0, 0, view.w, view.h);
  c.save(); c.translate(view.ox, view.oy); c.scale(view.s, view.s);
  const g = c.createLinearGradient(0, 0, 0, WH); g.addColorStop(0, SK ? SK.sea[0] : '#0b1a27'); g.addColorStop(1, SK ? SK.sea[1] : '#09141d');
  c.fillStyle = g; c.fillRect(0, 0, WW, WH);
  c.save(); c.beginPath(); c.rect(0, 0, WW, WH); c.clip();
  if (MAP) {
    const T = MAP.T, fnt = (11 / view.s) + 'px ui-monospace,Consolas,monospace';
    c.lineWidth = 1 / view.s; c.strokeStyle = SK ? SK.grid : 'rgba(79,224,232,.08)'; c.fillStyle = SK ? SK.txt : 'rgba(140,180,205,.5)'; c.font = fnt; c.textAlign = 'left';
    const latLo = T.latC - WH / 2 / T.ky, latHi = T.latC + WH / 2 / T.ky;
    for (let la = Math.ceil(latLo / 2) * 2; la <= latHi; la += 2) { const y = MAP.proj(la, 0)[1]; c.beginPath(); c.moveTo(0, y); c.lineTo(WW, y); c.stroke(); c.fillText(Math.abs(la) + '°' + (la < 0 ? 'S' : 'N'), 4 / view.s, y - 3 / view.s); }
    for (let lo = Math.ceil((T.lonC - T.lonSpan / 2) / 2) * 2; lo <= T.lonC + T.lonSpan / 2; lo += 2) { const x = MAP.proj(0, lo)[0]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, WH); c.stroke(); c.fillText(Math.abs(lo) + '°' + (lo < 0 ? 'W' : 'E'), x + 3 / view.s, 12 / view.s); }
    const SIDE = SK ? SK.land : LAND_SIDE;
    for (const co of MAP.countries) {
      const [fill, stroke] = SIDE[co.s]; c.fillStyle = fill; c.strokeStyle = stroke; c.lineWidth = 1.4 / view.s; c.lineJoin = 'round';
      for (const r of co.rings) { polyPath(c, r); c.fill(); c.stroke(); }
    }
    if (MAP.front && MAP.front.length > 1) {   // frente aproximado: tinte rojo sobre el territorio al norte de la línea (solo las dos Coreas) y trazo discontinuo
      const pts = MAP.front.map(q => MAP.proj(q[0], q[1])), y0 = pts[0][1], y1 = pts[pts.length - 1][1];
      c.save(); c.beginPath(); for (const co of MAP.countries) if (co.k) for (const r of co.rings) { r.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); } c.clip();
      c.fillStyle = 'rgba(255,70,70,.16)'; c.beginPath(); c.moveTo(-600, y0); pts.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(WW + 600, y1); c.lineTo(WW + 600, -600); c.lineTo(-600, -600); c.closePath(); c.fill(); c.restore();
      c.save(); c.setLineDash([12 / view.s, 7 / view.s]); c.strokeStyle = 'rgba(255,120,100,.85)'; c.lineWidth = 2.2 / view.s; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore();
      const mid = pts[Math.floor(pts.length / 2)]; c.textAlign = 'center'; c.fillStyle = 'rgba(255,150,130,.9)'; c.font = '700 ' + (12 / view.s) + 'px ui-monospace,Consolas,monospace'; c.fillText(tr('hist.front'), mid[0], mid[1] - 8 / view.s);
    }
    c.textAlign = 'center'; c.font = '600 ' + (13 / view.s) + 'px ui-monospace,Consolas,monospace';
    for (const co of MAP.countries) if (co.lab && !co.noLab) { c.fillStyle = co.s === 'f' ? 'rgba(120,190,255,.38)' : co.s === 'h' ? 'rgba(255,120,120,.42)' : 'rgba(150,170,185,.3)'; c.fillText(cname(co), co.lab[0], co.lab[1]); }
    drawPlaceLabels(c, T.labels, (lat, lon) => MAP.proj(lat, lon), 11 / view.s, 2.5 / view.s);
  }
  c.restore();
  c.strokeStyle = 'rgba(120,160,190,.35)'; c.lineWidth = 1.5 / view.s; c.strokeRect(0, 0, WW, WH);
  c.restore();
  if (SK) {   // viñeta + líneas de barrido de pantalla antigua
    const vg = c.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * .35, view.w / 2, view.h / 2, Math.max(view.w, view.h) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (SK.vig || .4) + ')');
    c.fillStyle = vg; c.fillRect(0, 0, view.w, view.h);
    c.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < view.h; y += 3) c.fillRect(0, y, view.w, 1);
  }
}
function sym(x, y, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(1 / view.s, 1 / view.s); fn(); ctx.restore(); }
function label(txt, x, y, col, size) {
  const fs = size || 10; ctx.font = (fs <= 9 ? 11.5 : Math.round(fs * 1.25)) + 'px ui-monospace,Consolas,monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(4,8,12,.85)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col || '#cfe3f1'; ctx.fillText(txt, x, y);
}
function ring(x, y, r, col, dash, alpha, lw) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = (lw || 1) / view.s;
  ctx.setLineDash(dash.map(d => d / view.s)); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore();
}
/* ---- Simbología: pistas aéreas estilo NTDS (el bando por la forma, el dominio por el recorte: aire = mitad superior)
   e instalaciones/baterías en tierra estilo APP-6 / MIL-STD-2525 (marco por bando + pestaña de instalación). ---- */
const Y = '#ffd84a';
/* Glifos NTDS (fuente «NTDS Icons» de peterellisjones, OFL/MIT). Si la fuente no ha cargado se usa el dibujo vectorial de respaldo. */
let fontReady = false;
const NT = { airF: '\uE000', airE: '\uE001', airU: '\uE002', landF: '\uE014', landE: '\uE015', cmdF: '\uE010', misF: '\uE018', misE: '\uE019' };
const hdgChar = rad => String.fromCharCode(0xE022 + (Math.round((((rad * 180 / Math.PI + 90) % 360) + 360) % 360 / 5) % 72));
function ntdsGlyph(chars, col, size) {   // centrado en (0,0) del espacio sym(); el punto del glifo cae en el origen
  ctx.font = size + 'px "NTDS Icons"'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const y = size * .396;
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .14; ctx.strokeStyle = 'rgba(4,8,12,.85)'; ctx.strokeText(chars, 0, y);
  ctx.fillStyle = col; ctx.fillText(chars, 0, y);
  ctx.lineWidth = size * .018; ctx.strokeStyle = col; ctx.strokeText(chars, 0, y);
}
function loadNTDS() {
  try { document.fonts.load('32px "NTDS Icons"').then(() => { fontReady = document.fonts.check('32px "NTDS Icons"'); }).catch(() => {}); } catch (e) { /* respaldo vectorial */ }
}
function symPoly(half, col, fill) { // half: puntos del lado derecho (de arriba abajo), se espeja
  ctx.beginPath(); half.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  for (let i = half.length - 1; i >= 0; i--) ctx.lineTo(-half[i][0], half[i][1]);
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}
/* ======= aviones en hangar: fichas tocables directamente en el mapa, junto a su base =======
 * Tocar una ficha (en operación) arma la salida de ESE avión y el siguiente toque en el mapa es el destino; también se puede arrastrar la ficha al destino. */
const CHIP = { w: 68, h: 26, gap: 4 };
function airChips() {
  const out = []; if (!G || G.demo || G.rp || G.over) return out;
  for (const b of airbases()) {
    const list = G.air.filter(a => a.home === b && (a.state === 'hangar' || a.state === 'turn')); if (!list.length) continue;
    const bx = b.x * view.s + view.ox, by = b.y * view.s + view.oy, right = bx < view.w * .55, n = list.length;
    if (bx < -30 || bx > view.w + 30 || by < -30 || by > view.h + 30) continue;   // base fuera de la vista ampliada: sin fichas
    const cols = n > 3 ? 2 : 1, rows = Math.ceil(n / cols);
    list.forEach((a, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      let x = right ? bx + 20 + c * (CHIP.w + CHIP.gap) : bx - 20 - CHIP.w - c * (CHIP.w + CHIP.gap), y = by - rows * (CHIP.h + CHIP.gap) / 2 + r * (CHIP.h + CHIP.gap);
      if (G.sea) { const per = Math.max(1, Math.floor((view.w - 4) / (CHIP.w + CHIP.gap))), i = out.length; x = 4 + (i % per) * (CHIP.w + CHIP.gap); y = view.h - (Math.floor(i / per) + 1) * (CHIP.h + CHIP.gap); }   // en la mar, al pie del mapa: junto al portaaviones taparían el convoy
      x = clamp(x, 2, view.w - CHIP.w - 2); y = clamp(y, 2, view.h - CHIP.h - 2);
      out.push({ a, x, y, w: CHIP.w, h: CHIP.h });
    });
  }
  return out;
}
function drawAirChips() {
  G.chips = airChips(); if (!G.chips.length) return;
  ctx.save(); ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); ctx.font = '700 12px ui-monospace,Consolas,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const c of G.chips) {
    const a = c.a, ready = a.state === 'hangar' && a.home.hp > 0 && G.phase === 'ops', armed = UI.mode === 'mission' && UI.spec && UI.spec.af === a, sel = G.sel && G.sel.ref === a;
    const col = armed ? C.amber : sel ? C.amber : a.home.hp <= 0 ? C.red : a.state === 'turn' ? '#7f95a6' : '#3ea6ff';
    ctx.fillStyle = armed ? 'rgba(60,40,5,.92)' : 'rgba(7,22,36,.88)'; ctx.strokeStyle = col; ctx.lineWidth = armed ? 2.5 : 1.5;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(c.x, c.y, c.w, c.h, 6); else ctx.rect(c.x, c.y, c.w, c.h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ready || armed ? '#e8f2fa' : '#9fb3c2';
    ctx.fillText(a.label + (a.state === 'turn' ? ' ' + Math.ceil(a.turn) + 's' : ''), c.x + c.w / 2, c.y + c.h / 2 + 1);
    if (ready && !armed) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c.x + c.w - 6, c.y + 6, 2.6, 0, 7); ctx.fill(); }
  }
  if (UI.ptr && UI.ptr.chip && UI.ptr.moved) {   // arrastre de una ficha hacia el destino
    const c = UI.ptr.chip, r = cv.getBoundingClientRect(), px = UI.ptr.cx - r.left, py = UI.ptr.cy - r.top;
    ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(c.x + c.w / 2, c.y + c.h / 2); ctx.lineTo(px, py - 46); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(px, py - 46, 9, 0, 7); ctx.stroke();
  }
  ctx.restore();
}
function hitChip(sx, sy) {
  const L = G.chips || [], pad = 3;
  for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (sx >= c.x - pad && sx <= c.x + c.w + pad && sy >= c.y - pad && sy <= c.y + c.h + pad) return c; }
  return null;
}
function chipTap(c) {   // toque en una ficha: en operación arma la salida de ese avión; en preparación o sin base operativa, abre su ficha
  const a = c.a; if (G.over) return;
  if (G.phase === 'ops' && a.state === 'hangar' && a.home.hp > 0) { G.sel = null; hidePanel(); armMode({ kind: 'air', id: a.type }, a); SND.ping(); }
  else { if (UI.mode !== 'idle') cancelMode(); select({ kind: 'air', ref: a }); }
}
function frameFriendAir(r, col) {      // semicírculo azul
  col = col || C.blue; ctx.beginPath(); ctx.moveTo(-r, r * .5); ctx.arc(0, r * .5, r, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = 'rgba(62,166,255,.20)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
}
function frameHostileAir(r) {          // media rombo rojo
  ctx.beginPath(); ctx.moveTo(-r * 1.25, r * .5); ctx.lineTo(0, -r * .85); ctx.lineTo(r * 1.25, r * .5); ctx.closePath();
  ctx.fillStyle = 'rgba(255,77,77,.25)'; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
}
function frameUnknownAir(r) {          // media trébol amarillo
  ctx.fillStyle = 'rgba(255,216,74,.22)'; ctx.strokeStyle = Y; ctx.lineWidth = 1.8;
  for (const [cx, cy, rr] of [[-r * .62, r * .02, r * .55], [r * .62, r * .02, r * .55], [0, -r * .38, r * .62]]) {
    ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-r * 1.17, r * .5); ctx.lineTo(r * 1.17, r * .5); ctx.stroke();
}
function glyphFighter(r, col) {        // silueta de ala fija (morro arriba)
  symPoly([[0, -r * .66], [r * .1, -r * .3], [r * .68, r * .2], [r * .68, r * .32], [r * .12, r * .16], [r * .1, r * .42], [r * .32, r * .6], [r * .3, r * .68], [0, r * .6]], col);
}
function glyphPlane(r, col) { glyphFighter(r, col); }
function glyphUAV(r, col) {            // ala recta larga + cola en V
  symPoly([[0, -r * .5], [r * .07, -r * .3], [r * .8, -r * .12], [r * .8, r * .02], [r * .07, r * .06], [r * .3, r * .52], [r * .2, r * .58], [0, r * .36]], col);
}
function glyphMissile(r, col) {
  symPoly([[0, -r * .72], [r * .15, -r * .42], [r * .15, r * .28], [r * .42, r * .62], [r * .15, r * .5], [0, r * .56]], col);
}
function glyphAEW(r, col) {            // ala fija + rotodomo
  glyphFighter(r, col); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, -r * .02, r * .34, r * .16, 0, 0, 7); ctx.stroke();
}
function airSymbol(type, r, col, hdg) {     // pista aérea amiga completa
  if (fontReady) { ntdsGlyph(NT.airF + (hdg !== undefined ? hdgChar(hdg) : ''), col, r * 2.5); return; }
  frameFriendAir(r);
  ctx.save(); ctx.translate(0, r * .12);
  if (type === 'mq9') glyphUAV(r * .9, col); else if (type === 'e2') glyphAEW(r * .9, col); else glyphFighter(r * .9, col);
  ctx.restore();
}
function frameGround(r, col, w, tab) { // APP-6: rectángulo azul (+ pestaña si es instalación)
  const hw = r * (w || 1.15), hh = r * .8;
  ctx.fillStyle = 'rgba(62,166,255,.2)'; ctx.fillRect(-hw, -hh, hw * 2, hh * 2); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
  if (tab) { ctx.strokeRect(-hw * .3, -hh - r * .3, hw * .6, r * .3); }
}
function glyphAD(r, col, mod) {        // defensa aérea: arco (media elipse) en la base + modificador
  ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(0, r * .62, r * .78, r * .62, 0, Math.PI, 0); ctx.stroke();
  if (mod) { ctx.fillStyle = col; ctx.font = '700 ' + Math.round(r * .75) + 'px ui-monospace,Consolas,monospace'; ctx.textAlign = 'center'; ctx.fillText(mod, 0, -r * .05); }
}
function glyphRadar(r, col) { ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, r * .2, r * .5, Math.PI * 1.1, Math.PI * 1.9); ctx.moveTo(0, r * .2); ctx.lineTo(r * .35, -r * .4); ctx.moveTo(-r * .4, r * .55); ctx.lineTo(r * .4, r * .55); ctx.stroke(); }
const AD_MOD = { gun: 'G', shorad: 'S', mrad: 'M', bmd: 'H' };
function armPulse(e, r) {
  if (!isTargeted(e)) return;
  ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.globalAlpha = .45 + .45 * Math.sin(performance.now() / 110); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.restore();
}
function drawAsset(a) {
  if (a.sea) { if (a.hp > 0) drawMerchant(a); return; }
  const R = view.R * 1.1;
  sym(a.x, a.y, () => {
    const dead = a.hp <= 0, col = dead ? '#55606a' : cosCache.tint;
    if (fontReady) ntdsGlyph(a.type === 'capital' ? NT.cmdF : NT.landF, col, R * 2.2);
    else {
    frameGround(R, col, .9 / .8 * .8 * 1.25, true);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.8; ctx.beginPath();
    if (a.type === 'capital') { for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * 4 * Math.PI / 5; ctx.lineTo(Math.cos(an) * R * .6, Math.sin(an) * R * .6 + 1); } ctx.closePath(); ctx.stroke(); }
    else if (a.type === 'airbase') { glyphFighter(R * 1.05, col); }
    else if (a.type === 'power') { ctx.moveTo(R * .15, -R * .55); ctx.lineTo(-R * .3, R * .05); ctx.lineTo(R * .08, R * .05); ctx.lineTo(-R * .15, R * .55); ctx.stroke(); }
    else { ctx.moveTo(0, -R * .5); ctx.lineTo(0, R * .4); ctx.moveTo(-R * .35, -R * .15); ctx.lineTo(R * .35, -R * .15); ctx.stroke(); ctx.beginPath(); ctx.arc(0, R * .02, R * .42, .2, Math.PI - .2); ctx.stroke(); }
    }
    const hh = fontReady ? R * 1.0 : R * .8; ctx.fillStyle = '#0a1219'; ctx.fillRect(-R * 1.15, hh + 2, R * 2.3, 4);
    ctx.fillStyle = a.hp > 50 ? C.green : a.hp > 25 ? C.amber : C.red; ctx.fillRect(-R * 1.15, hh + 2, R * 2.3 * a.hp / 100, 4);
    label(a.name + (a.type === 'airbase' ? ' ·' + G.air.filter(q => q.home === a).length : ''), 0, hh + 15, dead ? '#667' : '#8fc3ee', 8);
    if (a.radar) { const [st, col2] = emitterTag(a); label('R·' + st, R * 1.55, 0, col2, 7); }
    if (a.type === 'airbase') armPulse(a, R * 1.7);
  });
}
function navalSym(r, col) {   // buque de superficie: círculo (NTDS/APP-6) con silueta de casco
  ctx.beginPath(); ctx.arc(0, 0, r * .95, 0, 7); ctx.fillStyle = 'rgba(62,166,255,.2)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * .6, r * .1); ctx.lineTo(r * .6, r * .1); ctx.lineTo(r * .4, r * .4); ctx.lineTo(-r * .45, r * .4); ctx.closePath(); ctx.moveTo(-r * .1, r * .1); ctx.lineTo(-r * .1, -r * .35); ctx.lineTo(r * .15, -r * .35); ctx.lineTo(r * .15, r * .1); ctx.stroke();
}
/* ---- Símbolos navales (NTDS): el recorte indica el dominio. Superficie = figura completa; submarino = mitad inferior. Propio redondo, hostil anguloso, sin identificar amarillo. ---- */
function seaMark(r, col, sub, foe, fill) {
  ctx.lineJoin = 'round'; ctx.beginPath();
  if (foe) { if (sub) { ctx.moveTo(-r, 0); ctx.lineTo(0, r * 1.1); ctx.lineTo(r, 0); } else { ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * 1.1, 0); ctx.lineTo(0, r * 1.1); ctx.lineTo(-r * 1.1, 0); ctx.closePath(); } }
  else ctx.arc(0, 0, r * .95, 0, sub ? Math.PI : 7);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = 'rgba(4,8,12,.85)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, sub ? r * .35 : 0, 2, 0, 7); ctx.fillStyle = col; ctx.fill();
}
function seaVec(e, r, col) { if (!(e.v > .3) && !(Math.hypot(e.vx, e.vy) > .3)) return; ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(Math.cos(e.hdg) * r, Math.sin(e.hdg) * r); ctx.lineTo(Math.cos(e.hdg) * r * 2.1, Math.sin(e.hdg) * r * 2.1); ctx.stroke(); }
function hullBar(r, y, k) { ctx.fillStyle = '#0a1219'; ctx.fillRect(-r, y, r * 2, 3); ctx.fillStyle = k > .5 ? C.green : k > .25 ? C.amber : C.red; ctx.fillRect(-r, y, r * 2 * k, 3); }
function drawMerchant(a) {
  const r = view.R * (a.type === 'airbase' ? .95 : .62), col = cosCache.tint;
  sym(a.x, a.y, () => {
    ctx.save(); ctx.rotate(a.hdg); ctx.beginPath(); ctx.moveTo(r * 1.3, 0); ctx.lineTo(r * .6, r * .5); ctx.lineTo(-r * 1.1, r * .5); ctx.lineTo(-r * 1.1, -r * .5); ctx.lineTo(r * .6, -r * .5); ctx.closePath();
    ctx.fillStyle = 'rgba(62,166,255,.28)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); if (a.type === 'airbase') { ctx.beginPath(); ctx.moveTo(-r * .9, 0); ctx.lineTo(r * .9, 0); ctx.stroke(); } ctx.restore();
    if (a.hp < 100 || a.type === 'airbase') hullBar(r * 1.2, r + 4, a.hp / 100);
    if (a.type === 'airbase' || (G.sel && G.sel.ref === a)) label(a.name, 0, r + 19, '#8fc3ee', 8);
  });
}
function drawShip(u) {
  const R = view.R * (u.def.id === 'bb' ? 1.1 : u.def.id === 'esc' ? .85 : .95), sel = G.sel && G.sel.ref === u, sub = NV.isSub(u);
  if (sel) {
    if (u.order === 'path') { ctx.save(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.6 / view.s; ctx.setLineDash([6 / view.s, 4 / view.s]); ctx.beginPath(); ctx.moveTo(u.x, u.y); for (const p of u.path) ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.restore(); for (const p of u.path) sym(p[0], p[1], () => { ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.stroke(); }); }
    if (u.def.sea.gun) ring(u.x, u.y, u.def.sea.gun.r, C.amber, [6, 4], .5, 1.2); if (u.def.sea.torp) ring(u.x, u.y, u.def.sea.torp.r, C.amber, [2, 5], .45, 1);
    const sr = NV.sonarR(G.sea, G, u); if (sr) ring(u.x, u.y, sr, C.cyan, u.sonar === 'act' ? [] : [3, 6], .55, 1.3); if (u.def.range) ring(u.x, u.y, u.def.range, C.blue, [5, 5], .5, 1);
    ring(u.x, u.y, NV.look(G.sea, G, u), C.dim, [2, 6], .6, 1);
  } else if (u.def.sea.dc && SET.rings && u.sonar === 'act') ring(u.x, u.y, NV.sonarR(G.sea, G, u), C.cyan, [2, 6], .16, 1);
  if (u.order === 'attack' && u.foe && u.foe.lk) { ctx.save(); ctx.strokeStyle = C.amber; ctx.globalAlpha = .7; ctx.lineWidth = 1.2 / view.s; ctx.setLineDash([4 / view.s, 4 / view.s]); ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(u.foe.lk.x, u.foe.lk.y); ctx.stroke(); ctx.restore(); }
  sym(u.x, u.y, () => {
    const below = sub && u.depth > 0; if (below) ctx.globalAlpha = u.depth === 2 ? .6 : .85;
    seaMark(R, cosCache.tint, sub, false, 'rgba(62,166,255,.22)'); seaVec(u, R, cosCache.tint); ctx.globalAlpha = 1;
    hullBar(R, R + 3, u.hp / u.maxhp); label(u.name.replace(/^HMS |^HNoMS /, '') + (below ? (u.depth === 1 ? ' ◐' : ' ●') : '') + (u.roe === 'hold' ? ' ◦' : ''), 0, R + 18, sel ? C.amber : '#8fc3ee', 8);
  });
}
function drawFoe(f) {
  const sel = G.sel && G.sel.ref === f, p = f.tracked ? f : f.lk; if (!p || (!f.tracked && G.sea.t - f.lk.t > 18)) return;
  const known = f.idT >= 3, col = !f.tracked ? C.dim : known ? C.red : Y, R = view.R * (f.k === 'raider' ? 1.2 : .95), sub = f.k === 'uboat';
  sym(p.x, p.y, () => {
    if (!f.tracked) ctx.globalAlpha = clamp(1 - (G.sea.t - f.lk.t) / 18, .15, .7);
    seaMark(R, col, sub && f.depth > 0, true, known ? 'rgba(255,77,77,.22)' : 'rgba(255,216,74,.14)'); if (f.tracked) seaVec(f, R, col);
    if (known && f.tracked && f.hp < f.maxhp) hullBar(R, R + 5, f.hp / f.maxhp); label(NV.label(f) + (f.tracked ? '' : ' ' + Math.round(G.sea.t - f.lk.t) + 's'), 0, R + 20, f.tracked ? (known ? '#ff9a9a' : Y) : '#97a6af', 8); if (sel) bracket(R * 1.8);
  });
  if (sel && f.tracked && f.D.gun) ring(f.x, f.y, f.D.gun.r, C.red, [3, 5], .5, 1);
}
function drawSea() {
  const N = G.sea;
  if (G.phase === 'prep') { if (N.c) ring(N.c.x, N.c.y, NV.ZONE, C.cyan, [8, 6], .45, 1.2); }
  if (N.c && N.c.path.length && !N.scatter) { ctx.save(); ctx.strokeStyle = C.blue; ctx.globalAlpha = .4; ctx.lineWidth = 1.5 / view.s; ctx.setLineDash([10 / view.s, 8 / view.s]); ctx.beginPath(); ctx.moveTo(N.c.x, N.c.y); for (const p of N.c.path) ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.restore(); }
  for (const d of N.datums) { ring(d.x, d.y, d.r, Y, [4, 6], .7 * (1 - d.t / 26), 1.4); sym(d.x, d.y, () => { ctx.globalAlpha = 1 - d.t / 26; label('HF/DF', 0, 4, Y, 8); }); }
  ctx.save(); ctx.lineCap = 'round';
  for (const p of N.torps) if (p.own || G.units.some(u => u.sea && dst(u.x, u.y, p.x, p.y) < 90) || N.foes.some(f => f.tracked && dst(f.x, f.y, p.x, p.y) < 60)) { ctx.strokeStyle = p.own ? '#e8f6ff' : '#ff9a6a'; ctx.globalAlpha = .85; ctx.lineWidth = 2 / view.s; ctx.beginPath(); ctx.moveTo(p.x - p.vx * .55, p.y - p.vy * .55); ctx.lineTo(p.x, p.y); ctx.stroke(); }
  for (const q of N.tracers) { const k = q.t / .35; ctx.strokeStyle = q.own ? '#fff3c4' : '#ff9a6a'; ctx.globalAlpha = 1 - k; ctx.lineWidth = 1.8 / view.s; ctx.beginPath(); ctx.moveTo(q.x + (q.tx - q.x) * k * .7, q.y + (q.ty - q.y) * k * .7); ctx.lineTo(q.x + (q.tx - q.x) * Math.min(1, k + .3), q.y + (q.ty - q.y) * Math.min(1, k + .3)); ctx.stroke(); }
  ctx.restore();
  for (const f of N.foes) drawFoe(f);
}
function drawUnit(u) {
  if (u.sea) return drawShip(u);
  const R = view.R, D = u.def, off = !isEmitting(u) && (D.radar || D.sensor);
  sym(u.x, u.y, () => {
    const bo = fontReady ? R * .85 : R * .8;
    if (off) ctx.globalAlpha = .45;
    if (D.naval) navalSym(R, cosCache.tint);
    else if (fontReady) ntdsGlyph(NT.landF, cosCache.tint, R * 2.0);
    else { frameGround(R, C.blue); if (D.radar) glyphRadar(R, C.blue); else glyphAD(R, C.blue, AD_MOD[D.id]); }
    ctx.globalAlpha = 1;
    if (D.range) {
      const f = u.ammo / u.max; ctx.fillStyle = '#0a1219'; ctx.fillRect(-R * 1.1, bo + 2, R * 2.2, 3);
      ctx.fillStyle = f > .3 ? C.cyan : C.red; ctx.fillRect(-R * 1.1, bo + 2, R * 2.2 * f, 3);
    }
    label(u.name + (u.roe === 'save' ? ' ◦' : ''), 0, bo + 13, off ? '#7f95a6' : '#8fc3ee', 8);
    if (D.radar || D.sensor) { const [st, col] = emitterTag(u); label('R·' + st, R * 1.55, 0, col, 7); }
    armPulse(u, R * 1.6);
  });
}
function drawSite(s) {
  const R = view.R;
  sym(s.x, s.y, () => {
    if (fontReady) ntdsGlyph(NT.landE, s.sanct ? C.amber : C.red, R * 2.1);
    else {
    ctx.beginPath(); ctx.moveTo(0, -R * 1.15); ctx.lineTo(R * 1.15, 0); ctx.lineTo(0, R * 1.15); ctx.lineTo(-R * 1.15, 0); ctx.closePath();
    ctx.fillStyle = 'rgba(255,77,77,.22)'; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeRect(-R * .3, -R * 1.15 - R * .3, R * .6, R * .3);   // pestaña de instalación
    glyphMissile(R * .85, C.red);
    }
    label(s.name + (s.sanct ? ' ⛔' : ''), 0, (fontReady ? R * 1.0 : R) + 13, s.sanct ? C.amber : '#ff9a9a', 8);
  });
}
function trail(o, col) {
  if (!o.hist || !o.hist.length) return;
  ctx.save(); ctx.fillStyle = col;
  o.hist.forEach((p, i) => { ctx.globalAlpha = .15 + .6 * (i + 1) / o.hist.length; ctx.beginPath(); ctx.arc(p[0], p[1], 1.9 / view.s, 0, 7); ctx.fill(); });
  ctx.restore();
}
function threatClassified(t) { return t.kind === 'ballistic' || (t.idT || 0) >= 2.5; }
function drawTrackFrame(hostile, radius, lost) {
  ctx.save(); ctx.strokeStyle = '#f2f7fb'; ctx.lineWidth = 1.6 * view.s;
  ctx.setLineDash(lost ? [3 * view.s, 2 * view.s] : []);
  ctx.beginPath();
  if (hostile) { ctx.moveTo(0, -radius); ctx.lineTo(radius, 0); ctx.lineTo(0, radius); ctx.lineTo(-radius, 0); ctx.closePath(); }
  else ctx.arc(0, 0, radius * .82, 0, Math.PI * 2);
  ctx.stroke(); ctx.restore();
}
function drawThreat(t) {
  const known = threatClassified(t), sel = G.sel && G.sel.ref === t;
  const R = view.R * (t.kind === 'ballistic' ? .8 : t.kind === 'cruise' || t.kind === 'arm' ? .7 : .58);
  const ang = Math.atan2(t.vy, t.vx);
  trail(t, known ? (t.lost ? C.dim : C.red) : Y);
  sym(t.x, t.y, () => {
    drawTrackFrame(known, view.R * 1.55, t.lost);
    if (fontReady) {
      const ch = !known ? NT.airU : (t.kind === 'drone' || t.kind === 'decoy') ? NT.airE : NT.misE;
      ntdsGlyph(ch + hdgChar(ang), known ? (t.lost ? '#8a9aa6' : C.red) : Y, view.R * (t.kind === 'ballistic' ? 2.3 : t.kind === 'cruise' || t.kind === 'arm' ? 2.0 : 1.7));
    } else {
    ctx.strokeStyle = known ? 'rgba(255,255,255,.55)' : 'rgba(255,216,74,.6)'; ctx.lineWidth = 1.2; ctx.beginPath();   // vector de velocidad
    const tl = t.kind === 'ballistic' ? 34 : t.kind === 'cruise' ? 24 : 15;
    ctx.moveTo(Math.cos(ang) * R * 1.2, Math.sin(ang) * R * 1.2); ctx.lineTo(Math.cos(ang) * (R * 1.2 + tl), Math.sin(ang) * (R * 1.2 + tl)); ctx.stroke();
    if (known) {
      frameHostileAir(R); ctx.save(); ctx.translate(0, R * .12);
      if (t.kind === 'drone' || t.kind === 'decoy') glyphUAV(R * .85, '#ffd0d0'); else glyphMissile(R * .85, '#ffd0d0');
      ctx.restore();
    } else frameUnknownAir(R);
    }
    const tag = known ? t.D.tag : 'UNK';
    if (known && (t.kind === 'cruise' || t.kind === 'ballistic' || t.kind === 'arm') || sel || !known || t.evasive) label(tag + (known && t.evasive ? '~' : '') + (t.lost ? ' ' + tr('lbl.noLock') : '') + (sel ? ' H-' + t.id : ''), 0, R * .5 + 12, known ? '#ff9a9a' : Y, 8);
    if (sel) bracket(R * 2);
  });
  if (sel) { ctx.save(); ctx.strokeStyle = 'rgba(255,176,32,.5)'; ctx.setLineDash([4 / view.s, 4 / view.s]); ctx.lineWidth = 1 / view.s; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.target.x, t.target.y); ctx.stroke(); ctx.restore(); }
}
function bracket(r) {
  ctx.strokeStyle = C.amber; ctx.lineWidth = 2; const k = r * .45; ctx.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(sx * r, sy * (r - k)); ctx.lineTo(sx * r, sy * r); ctx.lineTo(sx * (r - k), sy * r); }
  ctx.stroke();
}
function drawAir(a) {
  const R = view.R * .95, sel = G.sel && G.sel.ref === a;
  // ruta
  const m = a.mission;
  if (m) {
    let tx = m.x, ty = m.y;
    if (m.kind === 'int') { tx = m.target.x; ty = m.target.y; } else if (m.kind === 'sea') { tx = m.foe.x; ty = m.foe.y; } else if (m.kind === 'strike') { tx = m.site.x; ty = m.site.y; }
    if (tx !== undefined && !(m.phase === 'station')) {
      ctx.save(); ctx.strokeStyle = 'rgba(62,166,255,.45)'; ctx.setLineDash([6 / view.s, 5 / view.s]); ctx.lineWidth = 1.2 / view.s;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore();
    }
    if (m.phase === 'station' || m.kind === 'cap' || m.kind === 'aew' || m.kind === 'isr') {
      ring(m.x, m.y, a.def.engage || a.def.radar * .5, C.blue, [3, 5], .22, 1);
      if (a.def.refuel) ring(a.x, a.y, a.def.refuel, C.green, [3, 4], .35, 1);
      if (a.def.radar >= 180) ring(a.x, a.y, a.def.radar, C.cyan, [2, 5], .28, 1);
    }
  }
  const rb = a.state === 'rtb' ? rtbBase(a) : null;
  if (rb) { const b = rb; ctx.save(); ctx.strokeStyle = 'rgba(160,190,210,.35)'; ctx.setLineDash([3 / view.s, 5 / view.s]); ctx.lineWidth = 1 / view.s; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); }
  trail(a, cosCache.trail);
  sym(a.x, a.y, () => {
    if (!fontReady) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(Math.cos(a.hdg) * R * 1.1, Math.sin(a.hdg) * R * 1.1); ctx.lineTo(Math.cos(a.hdg) * R * 2.3, Math.sin(a.hdg) * R * 2.3); ctx.stroke(); }
    airSymbol(a.type, R, a.state === 'rtb' ? '#9fb7c8' : cosCache.tint, a.hdg);
    label(a.label, 0, R * .5 + 12, '#8fc3ee', 8);
    if (SET.infoDensity === 'full' || sel) {
      const fuelPct = Math.max(0, Math.round(a.fuel / a.def.fuel * 100));
      label(fuelPct + '%', R * 1.8, -2, fuelPct < 25 ? C.red : C.amber, 7);
      if (a.def.ammo) label('M' + Math.max(0, Math.floor(a.ammo)), R * 1.8, 10, C.cyan, 7);
    }
    if (a.tank) { ctx.strokeStyle = C.green; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * 1.7, 0, 7); ctx.stroke(); }
    if (sel) bracket(R * 1.6);
  });
}
function ghostBase(D, g) {
  const af = UI.spec.af; if (af) return af.home;
  const p = g.target ? (g.target.kind === 'int' ? g.target.t : g.target.s) : g, a = bestReady(D.id, p.x, p.y);
  return a ? a.home : (G.buyBase || G.assets[0]);
}
function drawGhost() {
  const g = UI.ghost; if (!g || UI.mode === 'idle') return;
  if (UI.mode === 'place') {
    const D = SAM[UI.spec.id], col = g.valid ? C.cyan : C.red;
    if (D.range) ring(g.x, g.y, D.range, col, [6, 4], .8, 1.4);
    if (D.radar) ring(g.x, g.y, D.radar, col, [2, 4], .8, 1.4);
    sym(g.x, g.y, () => { ctx.globalAlpha = .85; if (D.sea) seaMark(view.R, col, !!D.sea.sub, false, 'rgba(62,166,255,.2)'); else if (D.naval) navalSym(view.R, col); else if (fontReady) ntdsGlyph(NT.landF, col, view.R * 2.0); else { frameGround(view.R, col); if (D.radar) glyphRadar(view.R, col); else glyphAD(view.R, col, AD_MOD[D.id]); } });
    if (g.raw && UI.ptr && UI.ptr.type !== 'mouse') { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1 / view.s; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo((g.raw[0] - view.ox) / view.s, (g.raw[1] - view.oy) / view.s); ctx.stroke(); ctx.restore(); }
  } else {
    const D = AIR[UI.spec.id], b = ghostBase(D, g);
    if (g.target) {
      const p = g.target.kind === 'int' ? g.target.t : g.target.s;
      sym(p.x, p.y, () => bracket(view.R * 2.2));
      ctx.save(); ctx.strokeStyle = C.amber; ctx.setLineDash([6 / view.s, 4 / view.s]); ctx.lineWidth = 1.4 / view.s; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
      const pc = g.target.kind === 'int' ? interceptPk(D, p) : g.target.kind === 'sea' ? NV.airPk(G.sea, D, p) : strikeP(D, p);
      sym(p.x, p.y, () => label(Math.round(pc * 100) + '%', 0, -view.R * 2.6, C.amber, 13));
    } else {
      ctx.save(); ctx.strokeStyle = C.blue; ctx.setLineDash([6 / view.s, 4 / view.s]); ctx.globalAlpha = .6; ctx.lineWidth = 1.3 / view.s; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(g.x, g.y); ctx.stroke(); ctx.restore();
      ring(g.x, g.y, D.engage || D.radar * .5, C.blue, [3, 4], .8, 1.4);
      if (D.radar >= 180) ring(g.x, g.y, D.radar, C.cyan, [2, 4], .6, 1.2);
      sym(g.x, g.y, () => { ctx.globalAlpha = .9; airSymbol(D.id, view.R, C.blue); });
    }
  }
}
function draw() {
  if (view.dirty) { view.dirty = false; renderBG(); }
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.clearRect(0, 0, view.w, view.h);
  if (FXS.shake > 0 && !SET.reduceMotion) ctx.translate((Math.random() - .5) * FXS.shake * 7, (Math.random() - .5) * FXS.shake * 7);
  if (G && G.zoom > 1.001 && G.hl) { const zx = G.hl.x * view.s + view.ox, zy = G.hl.y * view.s + view.oy; ctx.translate(zx, zy); ctx.scale(G.zoom, G.zoom); ctx.translate(-zx, -zy); }
  ctx.drawImage(bg, 0, 0, view.w, view.h);
  if (!G) return;
  { const wm = G.lv.weather, now = performance.now();
    if (wm === 'night') { ctx.fillStyle = 'rgba(2,6,22,.4)'; ctx.fillRect(0, 0, view.w, view.h); }
    else if (wm === 'fog') {
      ctx.fillStyle = 'rgba(165,185,200,.14)'; ctx.fillRect(0, 0, view.w, view.h);
      for (let i = 0; i < 4; i++) { const x = ((now * .012 * (i + 1) + i * 250) % (view.w + 400)) - 200, y = view.h * (.15 + .22 * i), g2 = ctx.createRadialGradient(x, y, 10, x, y, 170); g2.addColorStop(0, 'rgba(190,205,215,.2)'); g2.addColorStop(1, 'rgba(190,205,215,0)'); ctx.fillStyle = g2; ctx.fillRect(x - 170, y - 170, 340, 340); }
    } else if (wm === 'storm') { ctx.fillStyle = 'rgba(10,16,30,.28)'; ctx.fillRect(0, 0, view.w, view.h); }
  }
  ctx.save(); ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
  const selU = G.sel && G.sel.kind === 'unit' ? G.sel.ref : null;
  // coberturas
  for (const u of G.units) {
    if (u.sea) continue;   // los buques dibujan sus alcances en drawShip
    if (u.def.range && (SET.rings || u === selU)) ring(u.x, u.y, u.def.range, C.blue, [5, 5], u === selU ? .85 : .26, u === selU ? 1.6 : 1);
    if (u.def.radar && isEmitting(u)) ring(u.x, u.y, emRange(u), u.jam > 0 ? C.amber : C.cyan, [2, 5], u === selU ? .8 : .22, 1);
  }
  for (const b of G.assets) if (b.radar && b.hp > 0 && isEmitting(b)) ring(b.x, b.y, emRange(b), b.jam > 0 ? C.amber : C.cyan, [2, 5], .18, 1);
  for (const s of G.sites) if (s.alive) ring(s.x, s.y, SITE_AA, C.red, [2, 5], .25, 1);
  if (G.phase === 'prep') {   // ejes de amenaza (inteligencia previa)
    ctx.save(); ctx.setLineDash([4 / view.s, 7 / view.s]); ctx.lineWidth = 1 / view.s; ctx.strokeStyle = C.red;
    for (const st of G.sites) for (const a of G.sea ? [G.sea.c || G.units[0]] : G.assets) { ctx.globalAlpha = .05 + .45 * (a.tw || .3); ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(a.x, a.y); ctx.stroke(); }
    ctx.restore();
  }
  for (const c of G.craters) sym(c.x, c.y, () => {
    if (c.sea) { ctx.strokeStyle = 'rgba(150,175,190,.6)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, 6); ctx.moveTo(6, -6); ctx.lineTo(-6, 6); ctx.stroke(); return; }   // pecio
    const r = view.R * 1.25; ctx.fillStyle = 'rgba(14,8,8,.85)'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,60,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .7, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,100,.5)'; ctx.beginPath(); ctx.moveTo(-r * .5, -r * .3); ctx.lineTo(r * .5, r * .3); ctx.moveTo(r * .5, -r * .3); ctx.lineTo(-r * .5, r * .3); ctx.stroke();
  });
  for (const s of G.sites) if (s.alive) drawSite(s);
  for (const a of G.assets) drawAsset(a);
  if (G.order) { const oa = G.order.asset; ring(oa.x, oa.y, view.R * 3.1 / view.s, C.amber, [5, 4], .55 + .25 * Math.sin(performance.now() / 250), 1.6); }
  for (const e of emitters()) if (e.jam > 0) ring(e.x, e.y, view.R * (1.8 + .3 * Math.sin(performance.now() / 60)) / view.s, C.red, [2, 3], .8, 1.4);
  if (G.victory && G.hl) sym(G.hl.x, G.hl.y, () => { bracket(view.R * 2.6); label('★ ' + tr('vic.best', { n: G.hl.name, hp: Math.round(G.hl.hp) }), 0, -view.R * 3.4, C.amber, 11); });
  if (G.sea) drawSea();
  for (const u of G.units) drawUnit(u);
  for (const t of G.threats) if (t.alive && t.tracked) drawThreat(t);
  // misiles
  ctx.lineCap = 'round';
  for (const m of G.missiles) {
    sym(m.x, m.y, () => { ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-m.dx * 14, -m.dy * 14); ctx.lineTo(0, 0); ctx.stroke(); });
  }
  for (const a of G.air) if (a.state === 'out' || a.state === 'rtb') drawAir(a);
  for (const e of G.fx) {
    const k = e.t / e.dur;
    sym(e.x, e.y, () => { ctx.globalAlpha = 1 - k; ctx.strokeStyle = e.col; ctx.lineWidth = 2.5 * (1 - k) + .5; ctx.beginPath(); ctx.arc(0, 0, e.size * (.25 + k * .85), 0, 7); ctx.stroke(); if (k < .35) { ctx.fillStyle = e.col; ctx.globalAlpha = .5 * (1 - k * 2.5); ctx.fill(); } });
  }
  if (G.sel && G.sel.kind !== 'threat' && G.sel.kind !== 'air' && G.sel.kind !== 'foe') {
    const r = G.sel.ref; sym(r.x, r.y, () => bracket(view.R * 1.9));
  }
  for (const f of G.floats) sym(f.x, f.y, () => { ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1); label(f.txt, 0, -f.t * 24, f.col, 13); });
  drawGhost();
  if (FXS.pulse > 0) { const cp = capital(); if (cp) { ctx.save(); ctx.strokeStyle = 'rgba(53,208,127,' + (.75 * FXS.pulse) + ')'; ctx.lineWidth = 3 / view.s; ctx.beginPath(); ctx.arc(cp.x, cp.y, (1 - FXS.pulse) * 1400, 0, 7); ctx.stroke(); ctx.restore(); } }
  ctx.restore();
  drawAirChips();
  if (G.lv.weather === 'storm') {
    const now = performance.now(); ctx.save(); ctx.strokeStyle = 'rgba(170,200,230,.28)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 70; i++) { const x = (i * 97 + now * .35) % (view.w + 60), y = (i * 53 + now * 1.4) % (view.h + 40); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 13); }
    ctx.stroke(); ctx.restore();
  }
  if (FXS.lt > 0 && !SET.reduceMotion) { ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); ctx.fillStyle = 'rgba(220,232,255,' + (FXS.lt * .45) + ')'; ctx.fillRect(0, 0, view.w, view.h); }
  if (FXS.flash > 0 && !SET.reduceMotion) {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const gr = ctx.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * .3, view.w / 2, view.h / 2, Math.max(view.w, view.h) * .7);
    gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(1, 'rgba(255,40,40,' + FXS.flash + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, view.w, view.h);
  }
  // oleada en curso
  if (G.phase === 'prep') { /* la píldora PREPARACIÓN del HUD ya lo indica */ } else if (G.speed === 0 && !G.over) {
    ctx.font = '600 14px ui-monospace,Consolas,monospace'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,176,32,.9)';
    ctx.fillText(tr('pause.word'), view.w / 2, view.h - 10);
  }
}

/* ============================ PANTALLAS ============================ */
/* Los menús no llevan emoji decorativos (se veían genéricos): se quitan de los textos al pintar. [data-ic] los conserva cuando son el contenido. */
const LEAD = /^[◆◈↺↻☰⛶ℹ?]\s+/u;   // adornos sueltos delante del texto de un botón (← y ✔ sí informan)
const PICTO = /(?:\p{Extended_Pictographic}|\u2691)\uFE0F?\s?/gu;
function stripPictos(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode.closest('[data-ic],.achr .ai,canvas,script') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const ns = []; while (w.nextNode()) ns.push(w.currentNode);
  for (const n of ns) { PICTO.lastIndex = 0; if (PICTO.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(PICTO, ''); }
  for (const b of $$('.big', root)) { const t = b.firstChild; if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(LEAD, ''); }
}
// Nombre y estado de los controles para lectores de pantalla, en un solo sitio.
function labelControls(box) {
  for (const s of $$('.seg', box)) {
    const n = s.previousElementSibling; s.setAttribute('role', 'group'); if (n && !s.hasAttribute('aria-label')) s.setAttribute('aria-label', n.textContent);
    for (const b of $$('.pbtn', s)) b.setAttribute('aria-pressed', String(b.classList.contains('sel')));
  }
  for (const b of $$('[data-k].pbtn,[data-ak]', box)) { const n = b.previousElementSibling, k = b.dataset.k || b.dataset.ak; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!SET[k])); if (n) b.setAttribute('aria-label', n.textContent); }
  for (const b of $$('.sw', box)) b.setAttribute('aria-pressed', String(b.classList.contains('sel')));
  for (const b of $$('.nd,.mrow2 .ms', box)) { const t = b.textContent, n = (t.match(/★/g) || []).length; if (/[★☆]/.test(t)) { if (b.classList.contains('ms')) b.setAttribute('role', 'img'); b.setAttribute('aria-label', (b.dataset.n ? b.dataset.n + ' · ' : '') + tr('lv.stars') + ' ' + n + '/3'); } }
}
// Repinta un trozo de pantalla sin que el teclado pierda el sitio.
function keepFocus(box, paint) {
  const a = document.activeElement, sig = box.contains(a) ? focusSig(a) : '', all = 'button:not(:disabled),input,select', at = sig ? $$(all, box).indexOf(a) : -1;
  paint(); if (!sig) return;
  let t = $(sig, box); if (!t || t.disabled) { const l = $$(all, box); t = l[Math.min(Math.max(at, 0), l.length - 1)]; }
  if (t) t.focus({ preventScroll: true });
}
const focusSig = e => { if (e.id && e.matches && e.matches('button,input,select,textarea')) return '#' + CSS.escape(e.id); for (const n of e.getAttributeNames ? e.getAttributeNames() : []) if (/^data-/.test(n)) return e.getAttributeNames().filter(q => /^data-/.test(q)).map(q => '[' + q + '="' + CSS.escape(e.getAttribute(q)) + '"]').join(''); return ''; };
function showOverlay(html) {
  const o = $('#overlay'), was = o.classList.contains('hidden') ? null : { t: ($('h2', o) || {}).textContent, y: ($('.box', o) || {}).scrollTop, f: o.contains(document.activeElement) ? focusSig(document.activeElement) : '' };
  o.innerHTML = '<div class="screen"><div class="box">' + html + '</div></div>';
  const box = $('.box', o), title = $('h2', box) || $('h1', box); stripPictos(box); labelControls(box);
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  if (title) { title.id = title.id || 'overlay-title'; title.tabIndex = -1; box.setAttribute('aria-labelledby', title.id); }
  o.classList.remove('hidden');
  // misma pantalla repintada (cambiar un ajuste): se conserva el sitio y el foco en vez de saltar arriba
  const again = was && was.f && !/^\[data-a=/.test(was.f) ? $(was.f, box) : null, same = was && title && was.t === title.textContent;
  if (same || again) box.scrollTop = was.y;
  const f = again || (same && was.f && $(was.f, box)) || title; if (f) f.focus({ preventScroll: true });
  return o;
}
function progress() { const s = saveGet(); s.stars = s.stars || {}; s.up = s.up || {}; s.cp = s.cp || 0; s.ach = s.ach || {}; s.life = s.life || {}; s.medals = s.medals || {}; s.rec = s.rec || {}; return s; }
function unlocked(n) {
  if (/[?&]unlock/.test(location.search)) return true;
  if (!Store.theater(theaterOf(n))) return false;                 // teatro de pago sin comprar
  if (n > 12 && (n - 13) % 4 === 0) return true;                  // el primer nivel de un pack comprado se abre directamente
  return n === 1 || progress().stars[n - 1] > 0;
}
/* ============================ TIENDA: juego completo + packs de teatro ============================ */
// Modelo: campaña de 12 niveles (3 teatros) GRATIS. De pago: «Juego completo» (todos los teatros + Sin fin + Reto diario + Misiones especiales)
// o un pack por teatro extra (4 niveles). Pago único, sin anuncios ni suscripciones.
// Estados: 'off' (config.store.enabled=false: todo desbloqueado, p. ej. la web), 'live' (hay window.C2_BILLING), 'sim' (compra simulada, SOLO pruebas:
// ?store=sim o config.store.sim) y 'nobilling' (tienda activa pero sin pasarela: no se puede comprar; falla cerrado).
// Contrato de window.C2_BILLING: { purchase(id)->Promise<bool>, restore()->Promise<string[]>, price(id)->string|undefined }.
const REDEEM_HASH = '4fc0f6f99cf181b53ed013f77ac270545c6935d828d028e12bb05f635832f2e0';   // SHA-256('c2hell:' + código de revisor); el código en claro NO está en el repo (store/REVIEWER_CODE.txt, ignorado por git)
const FULL_ID = 'c2hell_full', packId = k => 'c2hell_pack_' + THEATERS[k].id;
const Store = {
  cfg() { return (window.C2_CONFIG || {}).store || {}; },
  mode() {
    if (/[?&]store=sim/.test(location.search)) return 'sim';
    if (!this.cfg().enabled) return 'off';
    return window.C2_BILLING ? 'live' : this.cfg().sim ? 'sim' : 'nobilling';
  },
  on() { return this.mode() !== 'off'; },
  ent() { const e = saveGet().iap || {}; return { full: !!e.full, packs: e.packs || {}, camps: e.camps || {} }; },
  camp(id) { return !this.on() || !!this.ent().camps[id] || /[?&]unlock/.test(location.search); },   // las campañas históricas se venden aparte (no entran en «Juego completo»)
  full() { return !this.on() || this.ent().full; },
  modes() { return this.full() || /[?&]unlock/.test(location.search); },
  theater(k) { return k < BASE_T || this.full() || !!this.ent().packs[THEATERS[k] && THEATERS[k].id] || /[?&]unlock/.test(location.search); },
  price(id) {
    let p; try { p = window.C2_BILLING && window.C2_BILLING.price && window.C2_BILLING.price(id); } catch (e) { /* sin precio nativo */ }
    return p || (this.cfg().prices || {})[id] || (id === FULL_ID ? '2,99 €' : id.indexOf('c2hell_camp_') === 0 ? '2,99 €' : '0,99 €');
  },
  grant(id) {
    const s = saveGet(), e = s.iap = s.iap || { full: 0, packs: {} }; e.packs = e.packs || {}; e.camps = e.camps || {};
    if (id === FULL_ID) e.full = 1; else if (id.indexOf('c2hell_pack_') === 0) e.packs[id.slice(12)] = 1; else if (id.indexOf('c2hell_camp_') === 0) e.camps[id.slice(12)] = 1;
    savePut(s);
  },
  buy(id) {
    const m = this.mode();
    if (m === 'sim') { this.grant(id); return Promise.resolve(true); }
    if (m !== 'live') return Promise.reject(new Error('nobilling'));
    return Promise.resolve(window.C2_BILLING.purchase(id)).then(ok => { if (ok) this.grant(id); return !!ok; });
  },
  // Código de revisor (Google Play pide acceso completo a un revisor que no puede comprar). Solo se guarda el SHA-256 del código; desbloquea en LOCAL
  // el juego completo y todas las campañas históricas. Sin conexión ni servidor. Devuelve Promise<bool>.
  redeem(code) {
    const c = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!c || !(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve(false);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('c2hell:' + c)).then(buf => {
      const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      if (hex !== REDEEM_HASH) return false;
      this.grant(FULL_ID); for (const cid in HIST) this.grant('c2hell_camp_' + cid);
      return true;
    }, () => false);
  },
  restore() {
    if (this.mode() !== 'live') return Promise.resolve(this.mode() === 'sim' ? -1 : 0);
    return Promise.resolve(window.C2_BILLING.restore()).then(ids => { (ids || []).forEach(i => this.grant(i)); return (ids || []).length; });
  }
};
/* Pasarela nativa (Google Play Billing / StoreKit) mediante el plugin @capgo/native-purchases, solo en la app Capacitor y solo si la tienda está activada.
 * NO PROBADO en dispositivo real: sin Play Console / App Store Connect configurados no se puede verificar desde aquí. Los productos (c2hell_full,
 * c2hell_pack_<teatro>) deben existir como «producto único / no consumible» en ambas tiendas. Las compras se comprueban en el cliente (sin servidor). */
function initBilling() {
  try {
    const cap = window.Capacitor, NP = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.NativePurchases;
    if (!NP || !(Store.cfg().enabled)) return;
    // Todos los productos de la tienda: juego completo, packs de teatro y campañas históricas (los precios localizados salen de aquí).
    const ids = [FULL_ID].concat(THEATERS.map((t, k) => k >= BASE_T ? packId(k) : null).filter(Boolean), Object.keys(HIST).filter(c => campSold(HIST[c])).map(c => 'c2hell_camp_' + c)), prices = {};
    // Compra válida: en Android purchaseState '1' (comprado); '2' = pendiente (p. ej. pago en efectivo) y aún no se concede. iOS no informa de purchaseState.
    const paid = p => !p || p.purchaseState === undefined || p.purchaseState === null || String(p.purchaseState) === '1';
    NP.getProducts({ productIdentifiers: ids, productType: 'inapp' }).then(r => { ((r && r.products) || []).forEach(p => { prices[p.identifier] = p.priceString; }); }).catch(() => { /* se usan los precios de config.js */ });
    window.C2_BILLING = {
      price: id => prices[id],
      // La plataforma reconoce (acknowledge) la compra automáticamente (por defecto): Google reembolsa a los 3 días las no reconocidas. No consumible.
      purchase: id => NP.purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1, isConsumable: false, autoAcknowledgePurchases: true }).then(tx => paid(tx), e => { if (e && /cancel/i.test(String(e.message || e.code || e))) return false; throw e; }),
      restore: () => Promise.resolve(NP.restorePurchases ? NP.restorePurchases() : null).catch(() => { /* iOS sincroniza con la tienda; se sigue con getPurchases */ })
        .then(() => NP.getPurchases({ productType: 'inapp' })).then(r => ((r && r.purchases) || []).filter(p => p.isActive !== false && paid(p) && ids.indexOf(p.productIdentifier) >= 0).map(p => p.productIdentifier))
    };
    // Sincroniza en silencio al abrir: una reinstalación o un móvil nuevo recuperan lo comprado sin pulsar «Restaurar» (solo concede, nunca quita).
    Store.restore().then(n => { if (n > 0) { try { refreshCos(); } catch (e) { /* aún sin UI */ } } }).catch(() => { /* sin red/tienda: se queda lo guardado */ });
  } catch (e) { /* sin compras nativas: la tienda queda en modo «nobilling» */ }
}
/* ============================ META: medallas, logros, récords, cosmética ============================ */
const SURG = .5, EAGLE = .55;   // umbrales de las medallas «Cirujano» (ratio coste) y «Ojo de águila» (detección temprana)
const MEDALS = [
  { id: 'flawless', pm: 6, avail: () => true, ok: s => s.leaked === 0 },
  { id: 'surgeon', pm: 6, avail: () => true, ok: s => s.kills >= 6 && s.value > 0 && s.spent / s.value <= SURG },
  { id: 'eagle', pm: 6, avail: () => true, ok: s => s.detN >= 6 && s.detSum / s.detN >= EAGLE },
  { id: 'silence', pm: 8, avail: lv => lv.n >= 4, ok: s => s.armLost >= 1 && !(s.leakKind && s.leakKind.arm) },
  { id: 'mettle', pm: 10, avail: lv => lv.diff && lv.diff !== 'normal', ok: () => true },
  { id: 'preempt', pm: 8, avail: lv => lv.waves.length >= 4, ok: s => s.earlySite }
];
const medalsFor = lv => MEDALS.filter(m => m.avail(lv));
function medalLive(m) {
  const s = G.stats;
  switch (m.id) {
    case 'flawless': return s.leaked > 0 ? 'fail' : 'pend';
    case 'silence': return s.leakKind && s.leakKind.arm ? 'fail' : s.armLost >= 1 ? 'ok' : 'pend';
    case 'preempt': return s.earlySite ? 'ok' : G.waveIdx > 2 ? 'fail' : 'pend';
    default: return m.ok(s) ? 'ok' : 'pend';
  }
}
const TL = () => Math.max(1, THEATERS.length);
const levelsOf = k => { const a = []; if (k < BASE_T) { for (let n = 1; n <= 12; n++) if ((n - 1) % Math.min(BASE_T, TL()) === k) a.push(n); } else for (let i = 0; i < 4; i++) a.push(13 + 4 * (k - BASE_T) + i); return a; };
const secured = (p, k) => levelsOf(k).every(n => p.stars[n] > 0);
const securedCount = p => { let c = 0; for (let k = 0; k < TL(); k++) if (secured(p, k)) c++; return c; };
const starsTotal = p => Object.values(p.stars).reduce((a, b) => a + b, 0);
const medalCount = p => Object.values(p.medals).reduce((a, m) => a + Object.keys(m).length, 0);
function effLife(p) {   // contadores de por vida + el nivel en curso (para logros en directo)
  const L = Object.assign({ kills: 0, bal: 0, cruise: 0, drone: 0, arm: 0, armLost: 0, sites: 0, sorties: 0, cleanWaves: 0, won: 0, played: 0, flawless: 0, econ: 0, narrow: 0, bestStreak: 0, orders: 0, winVet: 0, winExp: 0, endW: 0 }, p.life);
  if (G && !G.over && !G.demo) {
    const s = G.stats; L.kills += s.kills; L.bal += s.killKind.ballistic || 0; L.armLost += s.armLost; L.sites += s.sitesKilled; L.cleanWaves += s.cleanWaves; L.bestStreak = Math.max(L.bestStreak, s.bestStreak);
  }
  return L;
}
const ACH = [
  { id: 'orders5', pm: 15, goal: 5, v: (p, L) => L.orders },
  { id: 'theaterAll', pm: 60, goal: TL(), v: p => securedCount(p) },
  { id: 'endless10', pm: 20, goal: 10, v: (p, L) => L.endW },
  { id: 'endless25', pm: 40, goal: 25, v: (p, L) => L.endW },
  { id: 'daily3', pm: 20, goal: 3, v: p => (p.daily && p.daily.done) || 0 },
  { id: 'special5', pm: 40, goal: 5, v: p => Object.keys(p.special || {}).length },
  { id: 'veteran', pm: 20, goal: 1, v: (p, L) => L.winVet + L.winExp },
  { id: 'expert', pm: 40, goal: 1, v: (p, L) => L.winExp },
  { id: 'first', pm: 10, goal: 1, v: (p, L) => L.won },
  { id: 'kills100', pm: 5, goal: 100, v: (p, L) => L.kills },
  { id: 'kills1000', pm: 30, goal: 1000, v: (p, L) => L.kills },
  { id: 'bal25', pm: 15, goal: 25, v: (p, L) => L.bal },
  { id: 'arm10', pm: 15, goal: 10, v: (p, L) => L.armLost },
  { id: 'sites20', pm: 15, goal: 20, v: (p, L) => L.sites },
  { id: 'flawless1', pm: 10, goal: 1, v: (p, L) => L.flawless },
  { id: 'flawless10', pm: 30, goal: 10, v: (p, L) => L.flawless },
  { id: 'econ', pm: 10, goal: 1, v: (p, L) => L.econ },
  { id: 'streak20', pm: 10, goal: 20, v: (p, L) => L.bestStreak },
  { id: 'clean25', pm: 15, goal: 25, v: (p, L) => L.cleanWaves },
  { id: 'narrow', pm: 10, goal: 1, v: (p, L) => L.narrow },
  { id: 'medals10', pm: 15, goal: 10, v: p => medalCount(p) },
  { id: 'medals25', pm: 30, goal: 25, v: p => medalCount(p) },
  { id: 'theater1', pm: 20, goal: 1, v: p => securedCount(p) },
  { id: 'theater3', pm: 40, goal: 3, v: p => securedCount(p) },
  { id: 'stars24', pm: 25, goal: 24, v: p => starsTotal(p) },
  { id: 'stars36', pm: 50, goal: 36, v: p => starsTotal(p) }
];
function checkAch(silent) {
  const p = progress(), L = effLife(p), out = [];
  for (const a of ACH) { if (p.ach[a.id]) continue; if (a.v(p, L) >= a.goal) { p.ach[a.id] = Date.now(); p.cp += a.pm; out.push(a); } }
  if (out.length) {
    savePut(p); refreshCos();
    if (!silent) { out.forEach(a => toast('🏆 ' + tr('ach.' + a.id + '.name') + ' · +' + a.pm + ' ' + tr('unit.pm'), 'ach')); SND.ach(); buzz(40); }
  }
  return out;
}
/* cosmética desbloqueable: estelas y tinte de los símbolos propios */
const COS = {
  trail: [{ id: 'blue', col: '#3ea6ff' }, { id: 'cyan', col: '#4fe0e8', lvl: 6 }, { id: 'amber', col: '#ffb020', ach: 'econ' }, { id: 'green', col: '#35d07f', ach: 'theater1' }, { id: 'white', col: '#e4f3ff', ach: 'stars24' }],
  tint: [{ id: 'blue', col: '#3ea6ff' }, { id: 'cyan', col: '#4fe0e8', lvl: 6 }, { id: 'aqua', col: '#3fe0b0', ach: 'flawless10' }, { id: 'violet', col: '#b69cff', ach: 'theater3' }]
};
const cosCache = { trail: '#3ea6ff', tint: '#3ea6ff', id: { trail: 'blue', tint: 'blue' } };
const cosOpen = (c, p) => (!c.lvl && !c.ach) || (c.lvl && p.stars[c.lvl] > 0) || (c.ach && p.ach[c.ach]);
function refreshCos() {
  const p = progress();
  for (const kind of ['trail', 'tint']) {
    const l = COS[kind], want = (SET.cos || {})[kind], c = l.find(x => x.id === want && cosOpen(x, p)) || l[0];
    cosCache[kind] = c.col; cosCache.id[kind] = c.id;
  }
}
/* resumen en prosa del parte de situación */
function sitrep(win, ig) {
  const kk = G.stats.killKind, parts = [];
  for (const k of ['drone', 'cruise', 'ballistic', 'arm']) if (kk[k]) parts.push(tr('sum.' + k, { n: kk[k] }));
  const sum = !parts.length ? tr('sum.none') : parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + tr('sum.and') + parts[parts.length - 1];
  const v = (G.n + G.stats.kills) % (win ? 3 : 2);
  return tr('sit.' + (win ? 'w' : 'l') + v, { city: capital().name, sum, ig, theater: tr('th.' + MAP.T.id + '.name') });
}
function unlockCards(n) {
  const nx = n + 1, c = [];
  if (nx > CAMP_N()) return c;
  for (const D of Object.values(SAM)) if (D.unlock === nx) c.push({ t: 'unit', name: D.name, desc: D.desc });
  for (const D of Object.values(AIR)) if (D.unlock === nx) c.push({ t: 'unit', name: D.name, desc: D.role });
  { const k = nx <= BASE_T ? nx - 1 : (nx >= 13 && (nx - 13) % 4 === 0 ? BASE_T + (nx - 13) / 4 : -1), T = THEATERS[k]; if (T && k < TL()) c.push({ t: 'theater', name: tr('th.' + T.id + '.name'), desc: tr('th.' + T.id + '.sub') }); }
  const thr = { 3: ['decoy'], 4: ['cruise', 'arm'], 6: ['ballistic'] }[nx];
  if (thr) thr.forEach(k => c.push({ t: 'threat', name: THREAT[k].name, desc: tr('thr.' + k + '.d') }));
  return c;
}
/* ============================ MODOS: Sin fin, Reto diario, Misiones especiales ============================ */
const SPECIALS = [
  { id: 'airOnly', L: 7, rule: 'airOnly', theater: 0, weather: 'clear', pm: 40 },
  { id: 'austerity', L: 8, rule: 'austerity', theater: 1, weather: 'night', pm: 45 },
  { id: 'storm', L: 9, rule: 'storm', theater: 2, weather: 'storm', pm: 50 },
  { id: 'swarm', L: 8, rule: 'swarm', theater: 3, weather: 'clear', pm: 45 },
  { id: 'rain', L: 10, rule: 'rain', theater: 4, weather: 'fog', pm: 55 }
];
const hashStr = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const dstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const todayStr = () => { const m = /[?&]date=(\d{4}-\d{2}-\d{2})/.exec(location.search); return m ? m[1] : dstr(new Date()); };
const dayBefore = ds => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() - 1); return dstr(d); };
function dailyConfig(date) {   // el mismo nivel para todo el mundo ese día: teatro, clima, regla, oleadas y rampas salen de la fecha
  const seed = hashStr('c2hell-' + date), r = mulberry(seed), pk = a => a[Math.floor(r() * a.length)];
  return { mode: 'daily', date, seed, L: 7 + Math.floor(r() * 6), theater: Math.floor(r() * TL()), weather: pk(['clear', 'night', 'fog', 'storm']), rule: r() < .45 ? pk(['austerity', 'storm', 'swarm', 'rain']) : null };
}
function endlessConfig() { const seed = (Math.random() * 1e9) | 0, r = mulberry(seed); return { mode: 'endless', seed, L: 7, theater: Math.floor(r() * TL()), weather: ['clear', 'night', 'fog', 'storm'][Math.floor(r() * 4)] }; }
function buildModeLevel(cfg) {
  if (cfg.mode === 'tut') return tutLevel(cfg.lesson);
  if (cfg.mode === 'hist') return histLevel(cfg);
  if (cfg.mode === 'user') return userLevel(cfg);
  if (cfg.mode === 'endless') {
    const lv = makeLevel(cfg.L || 7, { endless: true, theater: cfg.theater, weather: cfg.weather, seed: cfg.seed, name: () => tr('md.endless') });
    lv.waves.push(endlessWave(0, lv)); lv.waves.push(endlessWave(1, lv)); return lv;
  }
  if (cfg.mode === 'daily') return makeLevel(cfg.L, { theater: cfg.theater, weather: cfg.weather, rule: cfg.rule, seed: cfg.seed, name: () => tr('md.daily') + ' ' + cfg.date });
  const sp = SPECIALS.find(x => x.id === cfg.id);
  return makeLevel(sp.L, { theater: sp.theater, weather: sp.weather, rule: sp.rule, seed: 5150 + SPECIALS.indexOf(sp), name: () => tr('sp.' + sp.id + '.name') });
}
function endMode(win) {
  if (G.mode === 'hist') return endHist(win);
  if (G.mode === 'user') return endUser(win);
  if (G.mode === 'tut') { coachEnd(false); if (win) { SND.win && SND.win(); } setTimeout(() => showTutEnd(win), win ? 700 : 900); return; }
  const s = G.stats, m = G.mode, p = progress(), ig = Math.round(integrity());
  const score = Math.round(s.kills * 10 + s.armInterceptBonus + s.cleanWaves * 60 + (m === 'endless' ? G.waveIdx * 40 : win ? 500 + ig * 8 : 0));
  let pm = Math.floor(s.kills / 8), rank = 0, first = false, newBest = false;
  const L = p.life, add = (k, v) => { L[k] = (L[k] || 0) + v; };
  add('played', 1); add('kills', s.kills); add('bal', s.killKind.ballistic || 0); add('cruise', s.killKind.cruise || 0); add('drone', s.killKind.drone || 0); add('arm', s.killKind.arm || 0);
  add('armLost', s.armLost); add('sites', s.sitesKilled); add('sorties', s.sorties); add('cleanWaves', s.cleanWaves); add('orders', s.ordersOk); L.bestStreak = Math.max(L.bestStreak || 0, s.bestStreak);
  if (m === 'endless') {
    const e = p.endless = p.endless || { top: [] }, ent = { s: score, w: G.waveIdx, d: todayStr(), th: G.lv.theater };
    newBest = !e.top.length || score > e.top[0].s; e.top.push(ent); e.top.sort((a, b) => b.s - a.s); rank = e.top.indexOf(ent) + 1; e.top = e.top.slice(0, 5); if (rank > 5) rank = 0;
    L.endW = Math.max(L.endW || 0, G.waveIdx); pm += Math.floor(G.waveIdx * 1.5);
  } else if (m === 'daily') {
    const d = p.daily = p.daily || { days: {}, streak: 0, done: 0 }, key = G.cfg.date, prev = d.days[key];
    if (win) { first = !prev || !prev.win; if (first) { pm += 30; d.streak = d.last === dayBefore(key) ? (d.streak || 0) + 1 : 1; d.last = key; d.done = (d.done || 0) + 1; } newBest = !prev || !prev.win || score > prev.score; }
    if (!prev || score > prev.score || (win && !prev.win)) d.days[key] = { win: win || (prev && prev.win) || false, score: Math.max(score, prev ? prev.score : 0), ig };
    if (win) pm += 15;
  } else {
    const sp = p.special = p.special || {}, id = G.cfg.id, def = SPECIALS.find(x => x.id === id), prev = sp[id];
    if (win) { first = !prev; if (first) pm += def.pm; newBest = !prev || score > prev.score; sp[id] = { score: Math.max(score, prev ? prev.score : 0), ig: Math.max(ig, prev ? prev.ig : 0) }; pm += 10; }
  }
  pm = Math.round(pm * (DIFF[G.lv.diff] || DIFF.normal).pm * (G.lv.pmMul || 1));
  p.cp += pm; savePut(p);
  Net.event('mode_end', { m, win, score, ig, waves: G.waveIdx, diff: G.lv.diff });
  Net.score(m === 'endless' ? 'endless' : m === 'daily' ? 'daily' : 'special', m === 'endless' ? '' : m === 'daily' ? G.cfg.date : G.cfg.id, score, { waves: G.waveIdx, ig, win });
  const ach = checkAch(true), data = { win, m, score, pm, ig, rank, first, newBest, ach, waves: G.waveIdx };
  if (G.tut) endTut();
  if (win) startVictory(data, () => showModeEnd(data)); else { SND.lose(); buzz(120); setTimeout(() => showModeEnd(data), 900); }
}
function threatOutcomesHtml(stats, hidden) {
  const kk = stats.killKind || {}, lk = stats.leakKind || {};
  const rows = [['drone', '●'], ['cruise', '◆'], ['ballistic', '▲'], ['arm', '!']].map(([k, icon]) => {
    const destroyed = kk[k] || 0, impacts = (lk[k] || 0) + (k === 'drone' ? lk.decoy || 0 : 0);
    return destroyed + impacts ? '<div class="outcome-row"><span class="outcome-type"><b aria-hidden="true">' + icon + '</b>' + KIND_LBL[k] + '</span><span>' + destroyed + '</span><span>' + impacts + '</span></div>' : '';
  }).join('');
  return rows ? '<section class="outcomes' + (hidden ? ' pre' : '') + '"' + (hidden ? ' id="outcomes"' : '') + '><b class="outcomes-title">' + tr('end.outcomes') + '</b><div class="outcome-head"><span>' + tr('end.type') + '</span><span>' + tr('end.destroyed') + '</span><span>' + tr('end.impacts') + '</span></div>' + rows + '</section>' : '';
}
function showModeEnd(d) {
  const s = G.stats, p = progress(), e = p.endless;
  const head = d.m === 'endless' ? tr('end.lose') : d.win ? tr('end.win') : tr('end.lose');
  const top = d.m === 'endless' && e ? '<div class="tips"><b>' + tr('md.top') + '</b><ul>' + e.top.map((x, i) => '<li' + (d.rank === i + 1 ? ' class="amber"' : '') + '>#' + (i + 1) + ' · ' + x.s + ' pts · ' + tr('md.waveN', { n: x.w }) + ' · ' + x.d + '</li>').join('') + '</ul></div>' : '';
  const outcomes = threatOutcomesHtml(s), tipList = endTips(d.win, d.win ? (d.ig >= 90 ? 3 : d.ig >= 65 ? 2 : 1) : 0), tips = tipList.length ? '<div class="tips"><b>' + tr('end.tips') + '</b><ul>' + tipList.map(x => '<li>' + x + '</li>').join('') + '</ul></div>' : '';
  const tags = (d.newBest ? '<div class="tag gold rv">' + tr('md.newBest') + '</div>' : '') + (d.m === 'daily' && d.first ? '<div class="tag rec rv">' + tr('md.dailyDone') + '<small>' + tr('md.streak', { n: (p.daily || {}).streak || 1 }) + '</small></div>' : '') + (d.m === 'special' && d.first ? '<div class="tag rec rv">' + tr('md.specialDone') + '</div>' : '');
  const ach = d.ach.length ? '<div class="unls rv">' + d.ach.map(a => '<div class="unl gold"><span class="nb">🏆 ' + tr('end.achNew') + '</span><b>' + tr('ach.' + a.id + '.name') + '</b><small>' + tr('ach.' + a.id + '.d') + ' · +' + a.pm + ' ' + tr('unit.pm') + '</small></div>').join('') + '</div>' : '';
  const o = showOverlay('<h2 class="stamp ' + (d.win ? 'win' : 'lose') + '">' + head + '</h2><div class="tags">' + tags + '</div><div class="kv"><span>' + tr('md.score') + '</span><span class="amber">' + d.score + '</span>' +
    (d.m === 'endless' ? '<span>' + tr('md.waves') + '</span><span>' + d.waves + '</span>' : '') +
    '<span>' + tr('end.pm') + '</span><span class="amber">+' + d.pm + ' ' + tr('unit.pm') + '</span><span>' + tr('end.integ') + '</span><span>' + d.ig + '%</span><span>' + tr('end.kills') + '</span><span>' + s.kills + '</span><span>' + tr('end.leaked') + '</span><span>' + s.leaked + '</span><span>' + tr('pz.time') + '</span><span>' + mmss(G.t) + '</span></div>' + outcomes + tips + top + ach +
    '<div class="endbtns">' + (!d.win && RP.buf.length >= 8 ? '<button class="big" data-a="replay">' + tr('rp.btn') + '</button>' : '') + '<button class="big go" data-a="retry">' + tr('end.retry') + '</button><button class="big" data-a="modes">' + tr('md.title') + '</button><button class="big" data-a="menu">' + tr('back.menu') + '</button></div>');
  const cfg = G.cfg;
  $('[data-a=retry]', o).onclick = () => newGame(G.n, d.m === 'endless' ? endlessConfig() : cfg);
  $('[data-a=modes]', o).onclick = showModes; $('[data-a=menu]', o).onclick = showMenu; if ($('[data-a=replay]', o)) $('[data-a=replay]', o).onclick = () => startReplay(() => showModeEnd(d));
}
/* ============================ NIVELES DE JUGADOR (modo 'user') ============================
 * cfg = { mode:'user', level, key?, back? }: level ya saneado (C2_LEVEL.validateLevel). Gratis, sin mejoras ni dificultad, y sin PM, estrellas,
 * logros, p.life ni Net.score: solo guarda el mejor resultado local en el almacén de niveles (c2hell.levels). */
const LVL = window.C2_LEVEL, LVLS = LVL.makeStore();
const UE_KIND = [['d', 'drone'], ['x', 'decoy'], ['c', 'cruise'], ['b', 'ballistic']];
function userLevel(cfg) {
  const L = cfg.level, tobj = LVL.worldTheater(L, window.C2_WORLD, computeH()), fleet = {};
  const base = L.as.some(a => a[0] === 'airbase');
  for (const k in L.fleet) if (L.fleet[k] > 0 && base) fleet[k] = L.fleet[k];   // sin base aérea no hay dónde alojar aviones
  const naval = L.as.some(a => a[0] === 'port') && LVL.hasWater(tobj), def = L.def.filter(d => d !== 'ship' || naval);   // el DDG necesita mar y un puerto
  const waves = L.waves.map(w => ({ t: w.t, items: UE_KIND.filter(q => w[q[0]] > 0).map(q => ({ kind: q[1], count: w[q[0]] })), site: w.s, stealth: !!w.st }));
  return { diff: 'normal', weather: L.wx, evasive: 0, events: [], rule: null, endless: false, pmMul: 0, n: 99, theater: 0, tobj, name: esc(L.name), waves, spawnWin: 236,   // name va escapado: se pinta con innerHTML (pausa, victoria)
    nSites: L.sites.length, siteList: L.sites.map((p, i) => [tr('ue.site', { n: i + 1 }), p[0], p[1]]), goal: userGoal(L), lim: 1,
    credits: L.cr, income: L.inc, siteDef: .05, fleet, allow: { sam: new Set(def), air: new Set(Object.keys(fleet)) }, user: { key: cfg.key || null, name: L.name } };
}
// Evacuar: la duración (T) se ajusta a la última oleada (+40 s, entre 60 y 200 s) en vez de los 200 s por defecto,
// que en un nivel corto no daba tiempo; y la partida no se cierra mientras la evacuación siga en marcha (step).
function userGoal(L) {
  if (!L.goal) return null;
  const g = Object.assign({}, L.goal);
  if (g.t === 'evac') g.T = clamp(L.waves[L.waves.length - 1].t + 40, 60, 200);
  return g;
}
async function startUserLevel(level, opts) { await loadWorld(); newGame(1, { mode: 'user', level, ...opts }); }
function endUser(win) {
  const s = G.stats, ig = Math.round(integrity()), key = G.lv.user.key, rec = key ? LVLS.get(key) : null, o = rec && rec.best;
  const score = Math.round(s.kills * 10 + s.armInterceptBonus + s.cleanWaves * 60 + (win ? 500 + ig * 8 : 0));
  const newBest = !!rec && (!o || (win && !o.win) || (!!win === !!o.win && score > o.score));
  if (rec) {
    LVLS.recordBest(key, { win, score, t: Math.round(G.t) });
    if (win && LVL.hashLevel(rec.level) === LVL.hashLevel(G.cfg.level)) LVLS.markWon(key);   // solo si se ganó la versión guardada
  }
  const now = rec ? LVLS.get(key) : null;
  const d = { win, score, ig, newBest, best: now ? now.best : null, why: G.goalFail, share: !!win && LVLS.canShare(now) };   // ganada: Compartir se ofrece ya en el final
  if (win) startVictory(d, () => showUserEnd(d)); else { SND.lose(); buzz(120); setTimeout(() => showUserEnd(d), 900); }
}
function showUserEnd(d) {
  const s = G.stats, cfg = G.cfg;
  const o = showOverlay('<h2 class="stamp ' + (d.win ? 'win' : 'lose') + '">' + (d.win ? tr('end.win') : tr('end.lose')) + '</h2><p class="sub">' + G.lv.name + '</p>' + (d.why ? '<div class="hbox bad"><b>' + tr('goal.fail.' + d.why) + '</b></div>' : '') +
    '<div class="tags">' + (d.newBest ? '<div class="tag gold rv">' + tr('md.newBest') + '</div>' : '') + '</div><div class="kv"><span>' + tr('md.score') + '</span><span class="amber">' + d.score + '</span>' +
    (d.best ? '<span>' + tr('md.best') + '</span><span>' + d.best.score + '</span>' : '') + '<span>' + tr('end.integ') + '</span><span>' + d.ig + '%</span><span>' + tr('end.kills') + '</span><span>' + s.kills + '</span><span>' + tr('end.leaked') + '</span><span>' + s.leaked + '</span><span>' + tr('pz.time') + '</span><span>' + mmss(G.t) + '</span></div>' +
    threatOutcomesHtml(s) + '<div class="endbtns">' + (d.share ? '<button class="big" data-a="share">' + tr('ue.share') + '</button>' : '') + '<button class="big go" data-a="retry">' + tr('end.retry') + '</button><button class="big" data-a="back">' + tr('back') + '</button></div>');
  if (d.share) $('[data-a=share]', o).onclick = () => showShareLevel(cfg.key);
  $('[data-a=retry]', o).onclick = () => newGame(1, cfg);
  $('[data-a=back]', o).onclick = () => ueBack(cfg);
}
/* ============================ EDITOR: lista de niveles de jugador y armazón del editor ============================
 * Todo texto de un nivel (name, brief, author, basedOn) es ajeno: va siempre por esc() o textContent. */
const ueKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ueWaves = L => (Array.isArray(L.waves) ? L.waves.length : 0);
function ueBack(cfg) { return cfg && cfg.back === 'editor' && cfg.key ? showEditor(cfg.key, ED && ED.key === cfg.key ? ED.step : 1) : showUserLevels(); }   // vuelve al paso desde el que se probó
function showUserLevels(tab = 'mine', msg) {
  if (tab !== 'recv') tab = 'mine';
  const recs = LVLS.list()[tab];
  const row = r => {
    const L = r.level, b = r.best, share = LVLS.canShare(r), playable = !!LVL.validateLevel(L);
    const meta = tr('ue.row.meta', { a: esc(L.author || '—'), n: ueWaves(L) }) + ' · ' + (b ? tr('ue.row.best', { s: b.score }) + (b.win ? ' ✔' : '') : tr('ue.row.nobest'));
    const btn = (r2, label, dis) => '<button class="pbtn" data-r="' + r2 + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
    return '<div class="ue-row" data-key="' + esc(r.key) + '"><div class="ue-info"><b></b><small>' + meta + '</small>' + (L.basedOn ? '<small>' + tr('ue.row.based', { a: esc(L.basedOn) }) + '</small>' : '') +
      (share ? '' : '<small class="ue-lock">' + tr('ue.share.locked') + '</small>') + (playable ? '' : '<small class="ue-lock">' + tr('ue.play.incomplete') + '</small>') + '</div>' +
      '<div class="ue-acts">' + btn('play', tr('ue.play.btn'), !playable) + btn('edit', tr('ue.edit')) + btn('dup', tr('ue.dup')) + btn('share', tr('ue.share'), !share) + btn('del', tr('ue.del')) + '</div></div>';
  };
  const o = showOverlay('<h2>' + tr('ue.title') + '</h2><div class="seg ue-tabs">' + ['mine', 'recv'].map(t => '<button class="pbtn' + (t === tab ? ' sel' : '') + '" data-tab="' + t + '">' + tr('ue.tab.' + t) + '</button>').join('') + '</div>' +
    '<div class="ue-2"><button class="big go" data-a="new">' + tr('ue.new') + '</button><button class="big" data-a="imp">' + tr('ue.import') + '</button></div>' +
    '<p class="sub" id="ue-msg"></p><div class="ue-list">' + (recs.length ? recs.map(row).join('') : '<p class="sub">' + tr(tab === 'mine' ? 'ue.empty.mine' : 'ue.empty.recv') + '</p>') + '</div>' +
    '<button class="big" data-a="back">' + tr('back.menu') + '</button>');
  if (msg) $('#ue-msg', o).textContent = msg;
  const fail = () => { $('#ue-msg', o).textContent = tr('ue.err.store'); };
  $$('.ue-row', o).forEach((el, i) => {
    const r = recs[i], k = r.key; $('b', el).textContent = r.level.name || '—';
    $('[data-r=play]', el).onclick = () => { const L = LVL.validateLevel(r.level); if (L) startUserLevel(L, { key: k, back: 'list' }); };
    $('[data-r=edit]', el).onclick = () => { if (r.origin === 'mine') return showEditor(k); const c = LVLS.editCopy(k, SET.nick || ''); if (c) showEditor(c.key); else fail(); };
    $('[data-r=dup]', el).onclick = () => { if (LVLS.duplicate(k)) showUserLevels('mine'); else fail(); };
    $('[data-r=share]', el).onclick = () => { if (LVLS.canShare(LVLS.get(k))) showShareLevel(k); };
    $('[data-r=del]', el).onclick = () => {
      const c = showOverlay('<h2>' + tr('ue.del.title') + '</h2><p class="ue-q"></p><div class="ue-2"><button class="big" data-a="no">' + tr('ue.cancel') + '</button><button class="big ue-danger" data-a="yes">' + tr('ue.del') + '</button></div>');
      $('.ue-q', c).textContent = tr('ue.del.q', { name: r.level.name || '—' });   // textContent: el nombre es ajeno
      $('[data-a=no]', c).onclick = () => showUserLevels(tab);
      $('[data-a=yes]', c).onclick = () => { LVLS.remove(k); if (ED && ED.key === k) ED = null; showUserLevels(tab); };
    };
  });
  $$('[data-tab]', o).forEach(b => b.onclick = () => showUserLevels(b.dataset.tab));
  $('[data-a=new]', o).onclick = () => showEditor();
  $('[data-a=imp]', o).onclick = () => showImportLevel();
  $('[data-a=back]', o).onclick = showMenu;
}
/* Compartir e importar: todo local y sin red. El código (C2L1.…) va como texto o QR; el QR (vendor/qrcode.js) se carga bajo demanda. */
let qrP = null;
function loadQR() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return qrP || (qrP = new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'vendor/qrcode.js';
    s.onload = () => window.qrcode ? ok(window.qrcode) : (qrP = null, ko(new Error('qr')));
    s.onerror = () => { qrP = null; ko(new Error('qr')); };
    document.head.appendChild(s);
  }));
}
function ueQR(cv, code) {   // corrección M, módulos negros sobre blanco con margen de 4 módulos
  const q = window.qrcode(0, 'M'); q.addData(code); q.make();
  const n = q.getModuleCount(), m = n + 8, k = Math.max(2, Math.floor(264 / m)), c = cv.getContext('2d');
  cv.width = cv.height = m * k; c.fillStyle = '#fff'; c.fillRect(0, 0, m * k, m * k); c.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let x = 0; x < n; x++) if (q.isDark(r, x)) c.fillRect((x + 4) * k, (r + 4) * k, k, k);
}
// Hoja de compartir del sistema con un texto: en la app, el plugin @capacitor/share (el WebView de Android no tiene
// navigator.share); en la web, navigator.share; si no hay ninguno, noShare(). Cancelar no es un error.
function shareText(text, noShare) {
  const C = window.Capacitor, S = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Share;
  const quiet = () => { /* cancelado */ };
  if (S) { try { Promise.resolve(S.share({ title: 'C2 HELL', text })).catch(quiet); } catch (e) { quiet(); } return; }
  if (navigator.share) { navigator.share({ title: 'C2 HELL', text }).catch(quiet); return; }
  noShare();
}
async function showShareLevel(key) {
  const rec = LVLS.get(key);
  if (!LVLS.canShare(rec)) return;
  const L = rec.level;
  let code;
  try { code = await LVL.encodeLevel(L); } catch (e) {   // sin deflate-raw (navegador antiguo) no hay código posible
    const u = showOverlay('<h2>' + tr('ue.share.title') + '</h2><p class="sub ue-sname"></p><p class="sub" id="ue-smsg" style="color:var(--red)">' + tr(e && e.err === 'unsupported' ? 'ue.err.unsupported' : 'ue.err.bad') + '</p><button class="big" data-a="back">' + tr('back') + '</button>');
    $('.ue-sname', u).textContent = L.name;
    $('[data-a=back]', u).onclick = () => showUserLevels(rec.origin);
    return;
  }
  const o = showOverlay('<h2>' + tr('ue.share.title') + '</h2><p class="sub ue-sname"></p><p>' + tr('ue.share.intro') + '</p><textarea id="ue-code" readonly rows="4"></textarea>' +
    '<div class="ue-2"><button class="big" data-a="copy">' + tr('sv.copy') + '</button><button class="big" data-a="share">' + tr('sv.share') + '</button></div>' +
    '<div class="ue-qr"><canvas id="ue-qr" width="0" height="0" role="img" aria-label="' + tr('ue.qr') + '"></canvas></div><p class="sub" id="ue-smsg"></p><button class="big" data-a="back">' + tr('back') + '</button>');
  $('.ue-sname', o).textContent = L.name;   // texto ajeno
  const ta = $('#ue-code', o), cv = $('#ue-qr', o); ta.value = code;
  const msg = (t, bad) => { const m = $('#ue-smsg', o); m.textContent = t; m.style.color = bad ? 'var(--red)' : 'var(--green)'; };
  const byHand = () => { let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* queda seleccionado */ } msg(ok ? tr('sv.copied') : tr('sv.copyManual'), !ok); };
  $('[data-a=copy]', o).onclick = () => {
    ta.focus(); ta.select();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => msg(tr('sv.copied')), byHand); else byHand();
  };
  $('[data-a=share]', o).onclick = () => shareText(tr('ue.share.msg', { name: L.name }) + '\n' + code, () => msg(tr('sv.noShare'), true));
  $('[data-a=back]', o).onclick = () => showUserLevels(rec.origin);
  const qrFail = () => { if (cv.isConnected) { cv.remove(); msg(tr('ue.qr.fail'), true); } };
  loadQR().then(() => { if (!cv.isConnected) return; try { ueQR(cv, code); } catch (e) { qrFail(); } }, qrFail);
}
// Mini-mapa del encuadre para la vista previa: bandos propio/hostil (LAND_SIDE), bases y rampas, con la proyección de loadTheater.
function ueMiniMap(cv, L) {
  const W = window.C2_WORLD;
  if (!W || !cv.isConnected) return;
  const H = computeH(), T = LVL.worldTheater(L, W, H), proj = (lat, lon) => [500 + (lon - T.lonC) * T.kx, H / 2 - (lat - T.latC) * T.ky];
  const dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 300, s = Math.min(cw / 1000, 220 / H), ch = Math.round(H * s), ox = (cw - 1000 * s) / 2;
  cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const c = cv.getContext('2d'), X = p => ox + p[0] * s, Y = p => p[1] * s;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#04070a'; c.fillRect(0, 0, cw, ch);
  c.save(); c.beginPath(); c.rect(ox, 0, 1000 * s, ch); c.clip();
  c.fillStyle = '#0b1a27'; c.fillRect(ox, 0, 1000 * s, ch); c.lineJoin = 'round'; c.lineWidth = 1;
  for (const co of T.countries) {
    const st = LAND_SIDE[co.s] || LAND_SIDE.n;
    c.fillStyle = st[0]; c.strokeStyle = st[1]; c.beginPath();
    for (const r of co.r) { r.forEach((q, i) => { const p = proj(q[1], q[0]); if (i) c.lineTo(X(p), Y(p)); else c.moveTo(X(p), Y(p)); }); c.closePath(); }
    c.fill(); c.stroke();
  }
  const dot = (lat, lon, col, r) => { const p = proj(lat, lon); c.fillStyle = col; c.beginPath(); c.arc(X(p), Y(p), r, 0, Math.PI * 2); c.fill(); };
  L.sites.forEach(q => dot(q[0], q[1], '#ff5a5a', 3));
  L.as.forEach(a => dot(a[1], a[2], a[0] === 'capital' ? '#ffb020' : '#3ea6ff', a[0] === 'capital' ? 4 : 3));
  c.restore(); c.strokeStyle = 'rgba(255,190,80,.9)'; c.lineWidth = 1.5; c.strokeRect(ox, 0, 1000 * s, ch);
}
function ueImportCard(box, L, say) {
  const base = L.as.some(a => a[0] === 'airbase');   // como userLevel: sin base aérea no hay aviones
  const units = L.def.map(d => SAM[d].short).concat(base ? LVL.FLEET.filter(f => L.fleet[f] > 0).map(f => AIR[f].short + ' ×' + L.fleet[f]) : []);
  box.innerHTML = '<div class="ue-card"><b class="ue-pname"></b><small class="ue-pmeta"></small>' + (L.basedOn ? '<small class="ue-pbased"></small>' : '') + (L.brief ? '<p class="ue-pbrief"></p>' : '') +
    '<canvas class="ue-mini" role="img" aria-label="' + tr('ue.imp.map') + '"></canvas><div class="ue-sec">' + tr('ue.imp.units') + '</div><div class="ue-chips">' + (units.length ? units.map(u => '<span class="tag">' + esc(u) + '</span>').join('') : '—') + '</div>' +
    '<div class="ue-2"><button class="big" data-a="save">' + tr('ue.imp.save') + '</button><button class="big go" data-a="play">' + tr('ue.imp.play') + '</button></div></div>';
  $('.ue-pname', box).textContent = L.name;   // todo el texto del nivel es ajeno: textContent
  $('.ue-pmeta', box).textContent = tr('ue.row.meta', { a: L.author || '—', n: ueWaves(L) });
  if (L.basedOn) $('.ue-pbased', box).textContent = tr('ue.row.based', { a: L.basedOn });
  if (L.brief) $('.ue-pbrief', box).textContent = L.brief;
  const cv = $('.ue-mini', box);
  loadWorld().then(() => ueMiniMap(cv, L), () => cv.remove());
  let key = null;
  const save = $('[data-a=save]', box);
  save.onclick = () => { const r = LVLS.importLevel(L); if (!r) return say(tr('ue.err.store'), true); key = r.key; save.disabled = true; say(tr('ue.imp.saved')); };
  $('[data-a=play]', box).onclick = () => startUserLevel(L, key ? { key, back: 'list' } : { back: 'list' }).catch(() => say(tr('ue.area.fail'), true));   // sin Guardar: se juega sin almacenar nada
}
function showImportLevel() {
  const o = showOverlay('<h2>' + tr('ue.imp.title') + '</h2><p>' + tr('ue.imp.intro') + '</p><textarea id="ue-in" rows="4" placeholder="C2L1.…" autocomplete="off" spellcheck="false"></textarea>' +
    '<button class="big go" data-a="read">' + tr('ue.imp.read') + '</button><p class="sub" id="ue-imsg"></p><div id="ue-prev"></div><button class="big" data-a="back">' + tr('back') + '</button>');
  const m = $('#ue-imsg', o), prev = $('#ue-prev', o);
  const say = (t, bad) => { m.textContent = t; m.style.color = bad ? 'var(--red)' : 'var(--green)'; };
  let seq = 0;
  $('[data-a=read]', o).onclick = async () => {
    const my = ++seq; say(''); prev.replaceChildren();
    const r = await LVL.decodeLevel($('#ue-in', o).value);
    if (my !== seq || !prev.isConnected) return;   // otra lectura más reciente, o ya se salió de la pantalla
    if (!r.ok) return say(tr(r.err === 'newer' ? 'ue.err.newer' : r.err === 'unsupported' ? 'ue.err.unsupported' : 'ue.err.bad'), true);
    ueImportCard(prev, r.level, say);
  };
  $('[data-a=back]', o).onclick = () => showUserLevels('recv');
}
// Editor: copia de trabajo en ED; cada paso se pinta con su propia función edStepN(body) (las Tareas 7–10 las sustituyen).
let ED = null;
const ED_STEPS = 4;
function edSave() {
  if (!ED) return true;
  const rec = LVLS.get(ED.key);
  if (rec && !ED.dirty) return true;
  // Se guarda la versión canónica (la misma que juega la lista): así una victoria desde la lista marca este mismo hash.
  // Un borrador aún no válido se guarda tal cual. ED.level no se toca: el editor sigue con lo que se está escribiendo.
  const level = LVL.validateLevel(ED.level) || ED.level;
  const ok = LVLS.put(rec ? Object.assign(rec, { level }) : { key: ED.key, origin: 'mine', level, wonHash: null, best: null });
  if (ok) ED.dirty = false;
  return ok;
}
// Motivo (clave de texto) por el que no se puede avanzar ni probar; null si se puede.
function edBlock() { return String(ED.level.name || '').trim() ? null : 'ue.name.need'; }
// ¿Está lat/lon dentro del encuadre seguro? (el mismo criterio para colocar, tocar países y exigir que todo quede dentro)
// Se mide a LVL.MIN_H, no a computeH(): así lo que está dentro en este dispositivo está dentro en todos.
function edInFrame(lat, lon) { const f = LVL.frameBox(ED.level.view, LVL.MIN_H); return lon >= f[0] && lon <= f[2] && lat >= f[1] && lat <= f[3]; }
const edOutside = () => ED.level.as.some(a => !edInFrame(a[1], a[2])) || ED.level.sites.some(q => !edInFrame(q[0], q[1]));
// ¿Hay mar en el encuadre seguro? Se memoriza junto al teatro (≈ 5–8 ms en el peor caso con span 14). null mientras no hay mapa mundial.
function edWater() { if (!window.C2_WORLD) return null; edTheater(); if (edTc.water === undefined) edTc.water = LVL.hasWater(edTc.T); return edTc.water; }
// El DDG necesita mar y un puerto (true/false; null si aún no se sabe). Si deja de cumplirse, la partida lo ignora (userLevel).
function edNaval() { if (!ED.level.as.some(a => a[0] === 'port')) return false; return edWater(); }
const edDefs = () => ED.level.def.filter(d => d !== 'ship' || edNaval() === true);   // defensas que de verdad estarán en la partida (sin mapa aún, el DDG no cuenta)
// Requisito propio de cada paso para pulsar Siguiente. Paso 1: al menos un país propio y uno hostil dentro del encuadre.
function edStepBlock(s) {
  if (s === 2) return !(ED.level.as.some(a => a[0] === 'capital') && ED.level.sites.length) ? 'ue.bases.need' : edOutside() ? 'ue.bases.outside' : null;   // paso 2: cuartel general y sitio, todo dentro del encuadre
  if (s === 3) return ED.level.waves.some(w => !(w.d || w.x || w.c || w.b)) ? 'ue.wave.empty' : null;   // paso 3: ninguna oleada vacía
  if (s === 4) return edDefs().length ? null : 'ue.def.need';   // paso 4: al menos una defensa
  if (s !== 1) return null;
  const n = LVL.sidesInFrame(ED.level, window.C2_WORLD, LVL.MIN_H);   // en el encuadre seguro
  return n.f && n.h ? null : 'ue.area.needSides';
}
// Probar exige los mínimos de todos los pasos (el del paso 1 solo se puede comprobar con el mapa mundial cargado).
function edTestBlock() {
  return edBlock() || (window.C2_WORLD ? edStepBlock(1) : null) || edStepBlock(2) || edStepBlock(3) || edStepBlock(4) || (LVL.validateLevel(ED.level) ? null : 'ue.test.incomplete');
}
let edRefresh = null;   // repinta el estado de Siguiente/Probar del editor en pantalla (agrupado por fotograma)
const edPing = () => { ED.dirty = true; if (edRefresh) edRefresh(); };
/* Paso 1: área. El mundo (equirectangular, con la misma escala vertical que el juego) se mueve bajo un encuadre fijo
 * del aspecto del mapa de juego (1000 × computeH()). Arrastrar desplaza, rueda/pellizco cambian span (vía clampView);
 * un toque sobre un país dentro del encuadre rota neutral → propio → hostil → neutral. Nunca se dibujan nombres. */
/* Teclado en los mapas del editor: flechas, Intro = toque en el cursor. onArrow(dx, dy, paso) devuelve la nueva posición del cursor en px. */
const edCanvas = id => '<canvas id="' + id + '" tabindex="0" role="application" aria-label="' + tr('a.edmap') + '" aria-describedby="ue-say"></canvas><i class="ue-cur" aria-hidden="true"></i><span class="vh" id="ue-say" role="status"></span>';
const edSay = t => { const e = $('#ue-say'); if (e) e.textContent = t; };
function edKeys(cv, start, onArrow, onZoom) {
  const cur = $('.ue-cur', cv.parentNode); let p = null;
  const put = q => { p = q; cur.style.left = p[0] + 'px'; cur.style.top = p[1] + 'px'; };
  cv.addEventListener('focus', () => put(p || start()));
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], z = { '+': 1, '=': 1, '-': -1 }[e.key];
    if (d) { e.preventDefault(); put(onArrow(d[0], d[1], e.shiftKey ? 40 : 12, p || start())); }
    else if (z && onZoom) { e.preventDefault(); onZoom(z); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); put(p || start()); const r = cv.getBoundingClientRect();
      for (const t of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { pointerId: 9001, pointerType: 'mouse', isPrimary: true, button: 0, clientX: r.left + p[0], clientY: r.top + p[1], bubbles: true }));
    }
  });
}
let EDM = null;   // { cv, draw } del mapa del paso 1 mientras está en pantalla
const ED_CYCLE = { f: 'h', h: undefined };
function edSetView(v) { if (!ED) return null; ED.level.view = LVL.clampView(v); edPing(); if (EDM) EDM.draw(); return ED.level.view; }
function edTapLatLon(lat, lon) {
  if (!ED || !window.C2_WORLD) return null;
  if (!edInFrame(lat, lon)) return null;   // solo dentro del encuadre
  const id = LVL.countryAt(window.C2_WORLD, lat, lon);
  if (id === null) return null;
  const sides = ED.level.sides || (ED.level.sides = {}), nx = id in sides ? ED_CYCLE[sides[id]] : 'f';
  if (nx) sides[id] = nx; else delete sides[id];
  edPing(); if (EDM) EDM.draw(); edSay(tr(nx === 'f' ? 'map.own' : nx === 'h' ? 'map.hostile' : 'ue.area.neutral'));
  return nx || null;
}
function edStep1(body) {
  const wx = ['clear', 'night', 'fog', 'storm'], sw = s => '<i style="background:' + LAND_SIDE[s][0] + ';border-color:' + LAND_SIDE[s][1] + '"></i>';
  body.innerHTML = '<div class="ue-map">' + edCanvas('ue-cv') + '<p class="sub ue-map-msg">' + tr('ue.area.loading') + '</p></div>' +
    '<div class="ue-legend"><span>' + sw('f') + tr('map.own') + '</span><span>' + sw('h') + tr('map.hostile') + '</span><span>' + sw('n') + tr('ue.area.neutral') + '</span></div>' +
    '<p class="sub ue-help">' + tr('ue.area.help') + '</p>' +
    '<div class="opt"><span>' + tr('br.weather') + '</span><div class="seg ue-wx">' + wx.map(w => '<button class="pbtn' + (ED.level.wx === w ? ' sel' : '') + '" data-wx="' + w + '">' + tr('wx.' + w).replace(PICTO, '') + '</button>').join('') + '</div></div>';
  $$('[data-wx]', body).forEach(b => b.onclick = () => { ED.level.wx = b.dataset.wx; ED.dirty = true; $$('[data-wx]', body).forEach(q => { q.classList.toggle('sel', q === b); q.setAttribute('aria-pressed', String(q === b)); }); });
  const cv = $('#ue-cv', body), msg = $('.ue-map-msg', body);
  EDM = null;
  const fail = () => {
    if (!cv.isConnected) return;
    msg.innerHTML = tr('ue.area.fail') + ' <button class="pbtn" data-a="wretry">' + tr('ue.area.retry') + '</button>';
    $('[data-a=wretry]', msg).onclick = () => { msg.textContent = tr('ue.area.loading'); loadWorld().then(start, fail); };
  };
  const start = W => { if (cv.isConnected && ED) { msg.remove(); ED.level.view = LVL.clampView(ED.level.view); EDM = edMap(cv, W); } };   // vista siempre válida antes de dibujar
  loadWorld().then(start, fail);
}
function edMap(cv, W) {
  const c = cv.getContext('2d');
  let cw = 0, ch = 0, fw = 0, fh = 0, raf = 0;
  const OFFS = [0, -360, 360], LR = new WeakMap();
  const lonRange = u => { let q = LR.get(u); if (!q) { q = [Infinity, -Infinity]; for (const p of u) { if (p[0] < q[0]) q[0] = p[0]; if (p[0] > q[1]) q[1] = p[0]; } LR.set(u, q); } return q; };
  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), H = computeH();
    cw = cv.clientWidth || 300; ch = Math.round(Math.min(cw * 1.15, Math.max(220, innerHeight * 0.5)));
    cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    fh = ch * 0.86; fw = fh * 1000 / H;
    if (fw > cw * 0.86) { fw = cw * 0.86; fh = fw * H / 1000; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // Escala del juego: kx px por grado de longitud, ky = kx / cos(latC) por grado de latitud.
  const scale = v => { const kx = fw / v[2]; return [kx, kx / Math.cos(v[0] * Math.PI / 180)]; };
  const toLL = (x, y) => { const v = ED.level.view, [kx, ky] = scale(v); return [v[0] - (y - ch / 2) / ky, v[1] + (x - cw / 2) / kx]; };
  const paint = () => {
    raf = 0;
    if (!cv.isConnected || !ED) return;
    const v = ED.level.view, [kx, ky] = scale(v), sides = ED.level.sides || {};
    const lo0 = v[1] - cw / 2 / kx, lo1 = v[1] + cw / 2 / kx, la0 = v[0] - ch / 2 / ky, la1 = v[0] + ch / 2 / ky;
    const g = c.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#0b1a27'); g.addColorStop(1, '#09141d');
    c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    c.lineJoin = 'round'; c.lineWidth = 1.2;
    const vis = (a, b) => OFFS.some(k => b + k >= lo0 && a + k <= lo1);
    for (const co of W.c) {
      const b = co.b;
      if (b[3] < la0 || b[1] > la1 || !vis(b[0], b[2])) continue;   // fuera de la ventana visible
      const st = LAND_SIDE[sides[co.id] || 'n'];
      c.fillStyle = st[0]; c.strokeStyle = st[1]; c.beginPath();
      for (const r of co.r) {   // anillos desenrollados: los que cruzan el antimeridiano se dibujan continuos (y con su copia a ±360°), sin barrer el mapa
        const u = LVL.unwrapRing(r), lr = lonRange(u);
        for (const k of OFFS) {
          if (lr[1] + k < lo0 || lr[0] + k > lo1) continue;
          u.forEach((p, i) => { const x = cw / 2 + (p[0] + k - v[1]) * kx, y = ch / 2 - (p[1] - v[0]) * ky; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
          c.closePath();
        }
      }
      c.fill(); c.stroke();
    }
    // Encuadre fijo: fuera se oscurece, dentro un marco ámbar
    const fx = (cw - fw) / 2, fy = (ch - fh) / 2;
    c.fillStyle = 'rgba(2,5,8,.55)';
    c.fillRect(0, 0, cw, fy); c.fillRect(0, fy + fh, cw, ch - fy - fh); c.fillRect(0, fy, fx, fh); c.fillRect(fx + fw, fy, cw - fx - fw, fh);
    const sh = Math.min(fh, fw * LVL.MIN_H / 1000), sy = ch / 2 - sh / 2;   // banda segura (alto MIN_H): lo único que se puede tocar
    if (sh < fh) { c.fillStyle = 'rgba(2,5,8,.35)'; c.fillRect(fx, fy, fw, sy - fy); c.fillRect(fx, sy + sh, fw, fy + fh - sy - sh); c.save(); c.setLineDash([5, 4]); c.strokeStyle = 'rgba(255,190,80,.6)'; c.lineWidth = 1; c.strokeRect(fx, sy, fw, sh); c.restore(); }
    c.strokeStyle = 'rgba(255,190,80,.9)'; c.lineWidth = 2; c.strokeRect(fx, fy, fw, fh);
  };
  const draw = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const set = v => { ED.level.view = LVL.clampView(v); ED.dirty = true; draw(); };
  // Punteros: uno arrastra (o toca), dos pellizcan. Cada gesto parte de la vista inicial para que el redondeo de clampView no se acumule.
  const pts = new Map();
  let g0 = null;   // { v, x, y, d, moved, multi }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const mid = () => { const a = [...pts.values()]; return a.length > 1 ? [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])] : [a[0][0], a[0][1], 0]; };
  const begin = () => { const m = mid(); g0 = { v: ED.level.view.slice(), x: m[0], y: m[1], d: m[2], moved: g0 ? g0.moved : false, multi: (g0 && g0.multi) || pts.size > 1 }; };
  cv.onpointerdown = e => { if (e.pointerType === 'mouse' && e.button !== 0) return; pts.set(e.pointerId, pos(e)); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* sin captura */ } if (pts.size === 1) g0 = null; begin(); e.preventDefault(); };
  cv.onpointermove = e => {
    if (!pts.has(e.pointerId) || !g0) return;
    pts.set(e.pointerId, pos(e));
    const m = mid(), dx = m[0] - g0.x, dy = m[1] - g0.y;
    if (Math.hypot(dx, dy) > 8 || pts.size > 1) g0.moved = true;
    if (!g0.moved) return;
    const span = pts.size > 1 && g0.d > 0 && m[2] > 0 ? g0.v[2] * g0.d / m[2] : g0.v[2];
    const [kx, ky] = scale([g0.v[0], g0.v[1], span]);
    set([g0.v[0] + dy / ky, g0.v[1] - dx / kx, span]);
  };
  const end = e => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId); pts.delete(e.pointerId);
    if (pts.size) { begin(); return; }   // queda un dedo: sigue arrastrando desde ahí
    const tap = g0 && !g0.moved && !g0.multi && e.type === 'pointerup';
    g0 = null;
    if (!tap) return;
    const fx = (cw - fw) / 2, fy = (ch - fh) / 2;
    if (p[0] < fx || p[0] > fx + fw || p[1] < fy || p[1] > fy + fh) return;
    const ll = toLL(p[0], p[1]); edTapLatLon(ll[0], ll[1]);
  };
  cv.onpointerup = end; cv.onpointercancel = end;
  cv.addEventListener('wheel', e => {   // deltaMode 1 = líneas (Firefox): ~40 px por línea
    e.preventDefault(); const v = ED.level.view, d = e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    set([v[0], v[1], v[2] * Math.exp(clamp(d, -300, 300) * 0.0015)]);
  }, { passive: false });
  const centre = () => [cw / 2, ch / 2];   // teclado: el cursor es el centro y lo que se mueve es el mapa
  edKeys(cv, centre, (dx, dy, n) => { const v = ED.level.view, [kx, ky] = scale(v); set([v[0] - dy * n / ky, v[1] + dx * n / kx, v[2]]); return centre(); }, z => { const v = ED.level.view; set([v[0], v[1], v[2] * (z > 0 ? .85 : 1.18)]); });
  fit(); paint();
  return { cv, draw, fit: () => { fit(); paint(); } };
}
addEventListener('resize', () => { if (EDM && EDM.cv.isConnected) EDM.fit(); if (EDB && EDB.cv && EDB.cv.isConnected) EDB.fit(); });
/* Paso 2: bases y objetivo. El teatro encuadrado se dibuja como lo pinta el juego: worldTheater + la proyección de loadTheater
 * sobre un mapa de 1000 × computeH(), escalado al lienzo. Un toque coloca la herramienta elegida; Borrar quita el símbolo más cercano.
 * Borrar una base o un sitio corrige los índices que lo apuntan (goal.a, waves[].s, strike.n). */
let EDB = null;   // { cv, draw, fit, goal } del paso 2 mientras está en pantalla
let edTool = 'capital';
let edTc = null;   // caché del teatro: se rehace solo si cambian la vista, los bandos, el alto del mapa o el mundo
const ED_TOOLS = [['capital', '★'], ['airbase', '✈'], ['port', '⚓'], ['site', '◆'], ['erase', '✕']];
const ED_GLYPH = { capital: '★', airbase: '✈', port: '⚓' };
const ED_GOALS = ['survive', 'keep', 'evac', 'strike', 'ace'];
const ED_ERASE_R = 55;   // radio de Borrar, en unidades de mapa (1000 de ancho): ~15–20 px de dedo en un móvil
function edTheater() {
  const H = computeH(), k = H + '|' + JSON.stringify(ED.level.view) + '|' + JSON.stringify(ED.level.sides || {});
  if (!edTc || edTc.k !== k || edTc.W !== window.C2_WORLD) edTc = { k, W: window.C2_WORLD, H, T: LVL.worldTheater(ED.level, window.C2_WORLD, H) };
  const T = edTc.T;
  return { T, H, proj: (lat, lon) => [500 + (lon - T.lonC) * T.kx, H / 2 - (lat - T.latC) * T.ky] };   // misma fórmula que loadTheater
}
// Los avisos del editor usan los toasts del juego. #app (fixed) es su propio contexto de apilamiento y queda bajo el overlay,
// así que mientras duran se lleva #toasts al <body> y luego vuelve a su sitio.
let edToastAt = null;   // { home, next, timer } mientras #toasts está fuera de #mapwrap
function edToast(key, p) {
  const box = $('#toasts'); if (!box) return;
  if (!edToastAt) { edToastAt = { home: box.parentNode, next: box.nextSibling }; document.body.appendChild(box); box.classList.add('ue-top'); }
  toast(esc(tr(key, p)), 'warn ue');
  clearTimeout(edToastAt.timer);
  edToastAt.timer = setTimeout(() => { const h = edToastAt; edToastAt = null; box.classList.remove('ue-top'); h.home.insertBefore(box, h.next && h.next.parentNode === h.home ? h.next : null); }, 4000);   // el toast dura 3,8 s
}
function edDelAsset(i) {
  const L = ED.level, g = L.goal;
  L.as.splice(i, 1);
  if (g && (g.t === 'keep' || g.t === 'evac')) { if (g.a === i) L.goal = { t: 'survive' }; else if (g.a > i) g.a--; }
}
function edDelSite(j) {
  const L = ED.level, g = L.goal;
  L.sites.splice(j, 1);
  for (const w of L.waves || []) { if (w.s === j) w.s = -1; else if (w.s > j) w.s--; }
  if (g && g.t === 'strike') { if (!L.sites.length) L.goal = { t: 'survive' }; else g.n = Math.min(g.n, L.sites.length); }
}
// Coloca (o borra con 'erase') en lat/lon. Devuelve true si cambió el nivel.
function edPlace(tool, lat, lon) {
  if (!ED || !window.C2_WORLD || !isFinite(lat) || !isFinite(lon)) return false;
  lat = Math.round(lat * 100) / 100; lon = Math.round(lon * 100) / 100;   // la misma precisión que guarda validateLevel
  const { T, H, proj } = edTheater(), L = ED.level, LM = LVL.LIMITS, p = proj(lat, lon);
  if (tool !== 'erase' && !edInFrame(lat, lon)) return false;   // solo dentro del encuadre
  if (tool === 'erase') {   // Borrar también alcanza lo que quedó fuera al mover la vista: se dibuja (y se toca) en el borde del encuadre
    let best = null, bd = ED_ERASE_R;
    const edge = q => [clamp(q[0], 0, 1000), clamp(q[1], 0, H)], pe = edge(p);
    const near = (q, hit) => { q = edge(q); const d = Math.hypot(q[0] - pe[0], q[1] - pe[1]); if (d <= bd) { bd = d; best = hit; } };
    L.as.forEach((a, i) => near(proj(a[1], a[2]), ['a', i]));
    L.sites.forEach((s, i) => near(proj(s[0], s[1]), ['s', i]));
    if (!best) return false;
    if (best[0] === 'a') edDelAsset(best[1]); else edDelSite(best[1]);
  } else if (tool === 'site') {
    if (L.sites.length >= LM.maxSites) { edToast('ue.err.full', { n: LM.maxSites }); return false; }
    L.sites.push([lat, lon]);
    if (LVL.pointSide(T, lat, lon) === 'f') edToast('ue.warn.side');   // sitio enemigo en tierra propia: se permite, pero avisa
  } else if (ED_GLYPH[tool]) {
    if (L.as.length >= LM.maxAssets) { edToast('ue.err.full', { n: LM.maxAssets }); return false; }
    const s = LVL.pointSide(T, lat, lon);
    if (s === null) { edToast('ue.err.land'); return false; }
    if (tool === 'port' && !LVL.isCoast(T, lat, lon)) { edToast('ue.err.coast'); return false; }
    L.as.push([tool, lat, lon]);
    if (s === 'h') edToast('ue.warn.side');   // base propia en tierra hostil: se permite, pero avisa
  } else return false;
  edPing();
  if (EDB) { EDB.draw(); EDB.goal(); }
  return true;
}
function edGoalHtml() {
  const L = ED.level, g = L.goal || { t: 'survive' }, dis = { keep: !L.as.length, evac: !L.as.length, strike: !L.sites.length }, num = {};
  let h = '<div class="ue-goalrow"><span>' + tr('ue.goal') + '</span><div class="ue-goals">' + ED_GOALS.map(t => '<button class="pbtn' + (g.t === t ? ' sel' : '') + '" aria-pressed="' + (g.t === t) + '" data-goal="' + t + '"' + (dis[t] ? ' disabled' : '') + '>' + tr('ue.goal.' + t) + '</button>').join('') + '</div></div>' +
    '<p class="sub ue-help">' + tr('ue.goal.d.' + g.t) + '</p>' +
    ((g.t === 'strike' || g.t === 'ace') && !L.as.some(a => a[0] === 'airbase') ? '<p class="sub ue-warn" id="ue-needair">' + tr('ue.goal.needAir') + '</p>' : '');   // sin base aérea no hay aviones (userLevel)
  const field = (id, label, min, max, step, v) => '<label class="opt ue-gf"><span>' + label + '</span><input id="' + id + '" type="number" inputmode="numeric" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
  if (g.t === 'keep' || g.t === 'evac') h += '<label class="opt ue-gf"><span>' + tr('ue.goal.asset') + '</span><select id="ue-goal-a">' + L.as.map((a, i) => { num[a[0]] = (num[a[0]] || 0) + 1; return '<option value="' + i + '"' + (i === g.a ? ' selected' : '') + '>' + ED_GLYPH[a[0]] + ' ' + tr('ue.as.' + a[0], { n: num[a[0]] }) + '</option>'; }).join('') + '</select></label>';
  if (g.t === 'keep') h += field('ue-goal-min', tr('ue.goal.min'), LVL.LIMITS.keepMin, LVL.LIMITS.keepMax, 5, g.min);
  if (g.t === 'strike') h += field('ue-goal-n', tr('ue.goal.n.strike'), 1, L.sites.length, 1, g.n);
  if (g.t === 'ace') h += field('ue-goal-n', tr('ue.goal.n.ace'), LVL.LIMITS.aceMin, LVL.LIMITS.aceMax, 1, g.n);
  return h;
}
function edGoalBind(box, redo) {
  const L = ED.level;
  $$('[data-goal]', box).forEach(b => b.onclick = () => {
    const t = b.dataset.goal; if (L.goal && L.goal.t === t) return;
    const cap = Math.max(0, L.as.findIndex(a => a[0] === 'capital'));
    L.goal = t === 'keep' ? { t, a: cap, min: 50 } : t === 'evac' ? { t, a: cap } : t === 'strike' ? { t, n: 1 } : t === 'ace' ? { t, n: 5 } : { t: 'survive' };
    ED.dirty = true; redo();
  });
  const sel = $('#ue-goal-a', box);
  if (sel) sel.onchange = () => { L.goal.a = +sel.value; ED.dirty = true; };
  for (const [id, k] of [['ue-goal-min', 'min'], ['ue-goal-n', 'n']]) {
    const inp = $('#' + id, box); if (!inp) continue;
    const lo = +inp.min, hi = +inp.max, val = () => clamp(Math.round(+inp.value) || lo, lo, hi);
    inp.oninput = () => { if (inp.value !== '') { L.goal[k] = val(); ED.dirty = true; } };
    inp.onchange = () => { L.goal[k] = val(); inp.value = L.goal[k]; ED.dirty = true; };   // al salir del campo, el número mostrado queda acotado
  }
}
function edStep2(body) {
  body.innerHTML = '<div class="seg ue-tools">' + ED_TOOLS.map(([t, g]) => '<button class="pbtn' + (t === edTool ? ' sel' : '') + '" data-tool="' + t + '"><b>' + g + '</b><span>' + tr('ue.tool.' + t) + '</span></button>').join('') + '</div>' +
    '<div class="ue-map">' + edCanvas('ue-cv2') + '<p class="sub ue-map-msg">' + tr('ue.area.loading') + '</p></div>' +
    '<p class="sub ue-help">' + tr('ue.bases.help') + '</p><div id="ue-goal"></div>';
  $$('[data-tool]', body).forEach(b => b.onclick = () => { edTool = b.dataset.tool; $$('[data-tool]', body).forEach(q => { q.classList.toggle('sel', q === b); q.setAttribute('aria-pressed', String(q === b)); }); });
  const gbox = $('#ue-goal', body), cv = $('#ue-cv2', body), msg = $('.ue-map-msg', body);
  const goal = () => { if (!gbox.isConnected || !ED) return; keepFocus(gbox, () => { gbox.innerHTML = edGoalHtml(); edGoalBind(gbox, goal); }); };
  EDB = null; goal();
  const fail = () => {
    if (!cv.isConnected) return;
    msg.innerHTML = tr('ue.area.fail') + ' <button class="pbtn" data-a="wretry">' + tr('ue.area.retry') + '</button>';
    $('[data-a=wretry]', msg).onclick = () => { msg.textContent = tr('ue.area.loading'); loadWorld().then(start, fail); };
  };
  const start = () => { if (cv.isConnected && ED) { msg.remove(); EDB = Object.assign(edBasesMap(cv), { goal }); } };
  loadWorld().then(start, fail);
}
function edBasesMap(cv) {
  const c = cv.getContext('2d');
  let cw = 0, ch = 0, s = 1, ox = 0, raf = 0;
  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), H = computeH();
    cw = cv.clientWidth || 300; s = cw / 1000; ch = H * s;
    const mx = Math.max(240, innerHeight * 0.55); if (ch > mx) { s = mx / H; ch = mx; }   // mapa alto: se ajusta por altura y se centra
    ox = (cw - 1000 * s) / 2; ch = Math.round(ch);
    cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const paint = () => {
    raf = 0;
    if (!cv.isConnected || !ED || !window.C2_WORLD) return;
    const { T, H, proj } = edTheater(), L = ED.level, X = p => ox + p[0] * s, Y = p => p[1] * s;
    c.fillStyle = '#04070a'; c.fillRect(0, 0, cw, ch);
    c.save(); c.beginPath(); c.rect(ox, 0, 1000 * s, H * s); c.clip();
    const g = c.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#0b1a27'); g.addColorStop(1, '#09141d');
    c.fillStyle = g; c.fillRect(ox, 0, 1000 * s, H * s);
    c.lineJoin = 'round'; c.lineWidth = 1.2;
    for (const co of T.countries) {
      const st = LAND_SIDE[co.s] || LAND_SIDE.n;
      c.fillStyle = st[0]; c.strokeStyle = st[1]; c.beginPath();
      for (const r of co.r) { r.forEach((q, i) => { const p = proj(q[1], q[0]); if (i) c.lineTo(X(p), Y(p)); else c.moveTo(X(p), Y(p)); }); c.closePath(); }
      c.fill(); c.stroke();
    }
    const b0 = Math.max(0, (H - LVL.MIN_H) / 2) * s;   // fuera de la banda segura (alto MIN_H) no se coloca: se oscurece
    if (b0 > 0) { c.fillStyle = 'rgba(2,5,8,.5)'; c.fillRect(ox, 0, 1000 * s, b0); c.fillRect(ox, H * s - b0, 1000 * s, b0); c.save(); c.setLineDash([5, 4]); c.strokeStyle = 'rgba(255,190,80,.6)'; c.lineWidth = 1; c.strokeRect(ox, b0, 1000 * s, H * s - 2 * b0); c.restore(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const sym = (p, glyph, col, lab) => {
      const m = 9, x = clamp(X(p), ox + m, ox + 1000 * s - m), y = clamp(Y(p), m, H * s - m);   // fuera del encuadre: en el borde, con aro discontinuo
      if (x !== X(p) || y !== Y(p)) { c.save(); c.setLineDash([3, 3]); c.lineWidth = 1.5; c.strokeStyle = '#ff5a5a'; c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.stroke(); c.restore(); }
      c.font = '700 17px ' + getComputedStyle(document.body).fontFamily; c.lineWidth = 3; c.strokeStyle = 'rgba(2,5,8,.9)';
      c.strokeText(glyph, x, y); c.fillStyle = col; c.fillText(glyph, x, y);
      if (lab) { c.font = '700 10px monospace'; c.strokeText(lab, x + 11, y - 9); c.fillText(lab, x + 11, y - 9); }
    };
    L.sites.forEach((q, i) => sym(proj(q[0], q[1]), '◆', '#ff5a5a', String(i + 1)));
    L.as.forEach(a => sym(proj(a[1], a[2]), ED_GLYPH[a[0]], a[0] === 'capital' ? '#ffb020' : '#3ea6ff'));
    c.restore();
    c.strokeStyle = 'rgba(255,190,80,.9)'; c.lineWidth = 2; c.strokeRect(ox + 1, 1, 1000 * s - 2, H * s - 2);
  };
  const draw = () => { if (!raf) raf = requestAnimationFrame(paint); };
  // Solo toques: el teatro está fijo (se encuadra en el paso 1). Más de 8 px de recorrido no cuenta como toque.
  let t0 = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { if (e.pointerType === 'mouse' && e.button !== 0) return; t0 = e.isPrimary ? { id: e.pointerId, p: pos(e) } : null; };
  cv.onpointermove = e => { if (t0 && t0.id === e.pointerId) { const p = pos(e); if (Math.hypot(p[0] - t0.p[0], p[1] - t0.p[1]) > 8) t0 = null; } };
  cv.onpointercancel = () => { t0 = null; };
  cv.onpointerup = e => {
    if (!t0 || t0.id !== e.pointerId) return;
    const p = pos(e); t0 = null;
    if (!ED || !window.C2_WORLD) return;
    const { T, H } = edTheater(), mx = (p[0] - ox) / s, my = p[1] / s;
    if (edTool !== 'erase' && (mx < 0 || mx > 1000 || my < 0 || my > H)) return;   // Borrar admite los márgenes (símbolos en el borde)
    if (edPlace(edTool, T.latC - (my - H / 2) / T.ky, T.lonC + (mx - 500) / T.kx)) edSay(tr('ue.tool.' + edTool) + ' ✓');   // proyección inversa de loadTheater
  };
  edKeys(cv, () => [cw / 2, ch / 2], (dx, dy, n, p) => [clamp(p[0] + dx * n, ox, cw - ox), clamp(p[1] + dy * n, 0, ch)]);
  fit(); paint();
  return { cv, draw, fit: () => { fit(); paint(); } };
}
/* Paso 3: oleadas. Una barra por oleada (altura = puntos de amenaza); tocar una la selecciona y la ficha la edita.
 * Cambiar la hora reordena y la selección sigue a la oleada editada. */
const ED_PTS = { drone: 1, decoy: .5, cruise: 4, ballistic: 8 };
const ED_KINDS = [['d', 'drone'], ['x', 'decoy'], ['c', 'cruise'], ['b', 'ballistic']];
let EDW = null;   // { render } del paso 3 mientras está en pantalla
function edWavePts(w) { return ED_KINDS.reduce((a, [k, n]) => a + (w[k] || 0) * ED_PTS[n], 0); }
function edWaveSel() { const n = ED.level.waves.length; ED.wi = clamp(Math.round(+ED.wi) || 0, 0, n - 1); return ED.wi; }
// Aplica un parche a la oleada i (valores acotados), reordena por hora y deja seleccionada la oleada editada.
function edWave(i, patch) {
  if (!ED) return false;
  const W = ED.level.waves, w = W[i], LM = LVL.LIMITS;
  if (!w || !patch) return false;
  for (const k of ['d', 'x', 'c', 'b']) if (k in patch) w[k] = clamp(Math.round(+patch[k]) || 0, LM.kindMin, LM.kindMax);
  if ('t' in patch) w.t = clamp(Math.round(+patch.t) || 0, LM.tMin, LM.tMax);
  if ('s' in patch) { const s = Math.round(+patch.s); w.s = s >= 0 && s < ED.level.sites.length ? s : -1; }
  if ('st' in patch) w.st = patch.st ? 1 : 0;
  W.sort((a, b) => a.t - b.t);   // estable: a igual hora conserva el orden
  ED.wi = W.indexOf(w); edPing();
  if (EDW) EDW.render();
  return true;
}
function edWaveAdd(copy, dt) {
  const W = ED.level.waves, LM = LVL.LIMITS;
  if (W.length >= LM.maxWaves) return false;
  const src = copy || W[W.length - 1], w = Object.assign({}, src, { t: clamp(src.t + dt, LM.tMin, LM.tMax) });
  W.push(w); W.sort((a, b) => a.t - b.t); ED.wi = W.indexOf(w); edPing();
  if (EDW) EDW.render();
  return true;
}
function edWaveDel() {
  const W = ED.level.waves;
  if (W.length <= 1) return false;
  W.splice(edWaveSel(), 1); edPing();
  if (EDW) EDW.render();
  return true;
}
function edStep3(body) {
  const LM = LVL.LIMITS;
  body.innerHTML = '<div class="ue-tl" role="group" aria-label="' + esc(tr('ue.wave.tl')) + '"></div><div class="ue-wcard"></div>' +
    '<div class="ue-3"><button class="big" data-w="add">' + tr('ue.wave.add') + '</button><button class="big" data-w="dup">' + tr('ue.wave.dup') + '</button><button class="big ue-danger" data-w="del">' + tr('ue.wave.del') + '</button></div>';
  const tl = $('.ue-tl', body), card = $('.ue-wcard', body);
  const step = (id, label, v, min, max) => '<div class="opt ue-wrow"><span>' + label + '</span><div class="ue-stp"><button class="pbtn" data-st="' + id + '" data-d="-1" aria-label="' + label + ' −"' + (v <= min ? ' disabled' : '') + '>‹</button><b>' + v + '</b><button class="pbtn" data-st="' + id + '" data-d="1" aria-label="' + label + ' +"' + (v >= max ? ' disabled' : '') + '>›</button></div></div>';
  const render = () => keepFocus(body, paint);   // cada pulsación repinta: el foco sigue en el mismo control
  function paint() {
    const W = ED.level.waves, i = edWaveSel(), w = W[i], mx = Math.max(1, ...W.map(edWavePts));
    tl.innerHTML = W.map((q, j) => '<button class="ue-bar' + (j === i ? ' sel' : '') + '" data-i="' + j + '" title="' + esc(tr('ue.wave.pts', { n: edWavePts(q) })) + '" aria-pressed="' + (j === i) + '"><i style="height:' + Math.max(4, Math.round(100 * edWavePts(q) / mx)) + '%"></i><small>' + q.t + '</small></button>').join('');
    card.innerHTML = '<div class="ue-wh"><b>' + tr('ue.wave.n', { n: i + 1 }) + '</b><span>' + tr('ue.wave.pts', { n: edWavePts(w) }) + '</span></div>' +
      step('t', tr('ue.wave.t'), w.t, LM.tMin, LM.tMax) + ED_KINDS.map(([k, n]) => step(k, tr('thr.' + n), w[k], LM.kindMin, LM.kindMax)).join('') +
      '<label class="opt ue-gf"><span>' + tr('ue.wave.src') + '</span><select id="ue-w-s"><option value="-1"' + (w.s < 0 ? ' selected' : '') + '>' + tr('ue.wave.any') + '</option>' +
      ED.level.sites.map((_, j) => '<option value="' + j + '"' + (w.s === j ? ' selected' : '') + '>' + tr('ue.site', { n: j + 1 }) + '</option>').join('') + '</select></label>' +
      '<div class="opt"><span>' + tr('ue.wave.stealth') + '</span><button class="pbtn' + (w.st ? ' sel' : '') + '" id="ue-w-st" aria-pressed="' + !!w.st + '">' + tr(w.st ? 'ue.wave.on' : 'ue.wave.off') + '</button></div>';
    $('[data-w=add]', body).disabled = W.length >= LM.maxWaves;
    $('[data-w=dup]', body).disabled = W.length >= LM.maxWaves;
    $('[data-w=del]', body).disabled = W.length <= 1;
    $$('[data-st]', card).forEach(b => b.onclick = () => { const k = b.dataset.st, d = +b.dataset.d; edWave(ED.wi, { [k]: W[ED.wi][k] + d * (k === 't' ? 10 : 1) }); });
    $('#ue-w-s', card).onchange = e => edWave(ED.wi, { s: +e.target.value });
    $('#ue-w-st', card).onclick = () => edWave(ED.wi, { st: !W[ED.wi].st });
    $$('.ue-bar', tl).forEach(b => b.onclick = () => { ED.wi = +b.dataset.i; render(); });
  }
  $('[data-w=add]', body).onclick = () => edWaveAdd(null, 30);
  $('[data-w=dup]', body).onclick = () => edWaveAdd(ED.level.waves[edWaveSel()], 10);
  $('[data-w=del]', body).onclick = () => edWaveDel();
  EDW = { render };
  render();
}
/* Paso 4: arsenal. Créditos (de 20 en 20), ingresos (de 0,2 en 0,2), defensas permitidas y aviones (0..6 por tipo).
 * El DDG necesita mar en el encuadre y un puerto; los aviones, una base aérea. Si falta, se desactivan con su aviso
 * y lo guardado se conserva pero la partida lo ignora (userLevel). */
function edStep4(body) {
  const LM = LVL.LIMITS;
  const stp = (attr, id, label, v, min, max, off, txt) => '<div class="opt ue-wrow"><span>' + label + '</span><div class="ue-stp"><button class="pbtn" data-' + attr + '="' + id + '" data-d="-1" aria-label="' + label + ' −"' + (off || v <= min ? ' disabled' : '') + '>‹</button><b>' + (txt || v) + '</b><button class="pbtn" data-' + attr + '="' + id + '" data-d="1" aria-label="' + label + ' +"' + (off || v >= max ? ' disabled' : '') + '>›</button></div></div>';
  const render = () => keepFocus(body, paint);   // cada pulsación repinta: el foco sigue en el mismo control
  function paint() {
    if (!body.isConnected || !ED) return;
    const L = ED.level, base = L.as.some(a => a[0] === 'airbase'), naval = edNaval();   // naval: null mientras carga el mapa mundial
    body.innerHTML = stp('ar', 'cr', tr('br.credits'), L.cr, LM.crMin, LM.crMax) + stp('ar', 'inc', tr('ue.ar.inc'), L.inc, LM.incMin, LM.incMax, false, L.inc.toFixed(1)) +
      '<div class="ue-sec">' + tr('tab.def') + '</div><div class="ue-chips">' + LVL.DEFS.map(d => { const off = d === 'ship' && naval !== true, on = !off && L.def.includes(d); return '<button class="pbtn' + (on ? ' sel' : '') + '" data-def="' + d + '" aria-pressed="' + on + '"' + (off ? ' disabled' : '') + '>' + SAM[d].short + '</button>'; }).join('') + '</div>' +
      (naval === false ? '<p class="sub ue-warn" id="ue-nowater">' + tr('ue.ddg.noWater') + '</p>' : '') +
      '<div class="ue-sec">' + tr('tab.air') + '</div>' + (base ? '' : '<p class="sub ue-warn" id="ue-nobase">' + tr('ue.air.noBase') + '</p>') +
      LVL.FLEET.map(f => stp('fl', f, AIR[f].short, L.fleet[f], LM.fleetMin, LM.fleetMax, !base)).join('');
    $$('[data-ar]', body).forEach(b => b.onclick = () => {
      const L = ED.level, d = +b.dataset.d;
      if (b.dataset.ar === 'cr') L.cr = clamp(Math.round(L.cr + 20 * d), LM.crMin, LM.crMax);
      else L.inc = Math.round(clamp(L.inc + .2 * d, LM.incMin, LM.incMax) * 10) / 10;
      edPing(); render();
    });
    $$('[data-def]', body).forEach(b => b.onclick = () => {
      const L = ED.level, on = new Set(L.def), d = b.dataset.def;
      if (on.has(d)) on.delete(d); else on.add(d);
      L.def = LVL.DEFS.filter(x => on.has(x));   // orden fijo: activar y desactivar deja el mismo nivel (y el mismo hash)
      edPing(); render();
    });
    $$('[data-fl]', body).forEach(b => b.onclick = () => { const L = ED.level, f = b.dataset.fl; L.fleet[f] = clamp(L.fleet[f] + +b.dataset.d, LM.fleetMin, LM.fleetMax); edPing(); render(); });
  }
  render();
  if (edNaval() === null) loadWorld().then(render, () => {});
}
function showEditor(key, step = 1) {
  if (!ED || !key || ED.key !== key) {
    const rec = key ? LVLS.get(key) : null;
    if (rec && rec.origin === 'mine') ED = { key, level: rec.level, step: 1, dirty: false };
    else {
      const L = LVL.blankLevel(); L.name = tr('ue.new.name').slice(0, LVL.LIMITS.name); L.author = String(SET.nick || '').slice(0, LVL.LIMITS.author);
      ED = { key: ueKey(), level: L, step: 1, dirty: true };
    }
  }
  ED.step = clamp(Math.round(+step) || 1, 1, ED_STEPS);
  const s = ED.step;
  const o = showOverlay('<h2>' + tr('ue.ed.title') + '</h2><div class="ue-head"><label class="ue-name"><span>' + tr('ue.name') + '</span><input id="ue-name" type="text" maxlength="' + LVL.LIMITS.name + '" autocomplete="off" spellcheck="false"></label>' +
    '<button class="pbtn" data-a="brief" aria-expanded="false">' + tr('ue.brief') + '</button></div>' +
    '<textarea id="ue-brief" aria-label="' + tr('ue.brief') + '" class="hidden" rows="3" maxlength="' + LVL.LIMITS.brief + '" placeholder="' + tr('ue.brief.ph') + '"></textarea>' +
    '<div class="ue-step"><b>' + s + ' / ' + ED_STEPS + '</b> · ' + tr('ue.step.' + s) + '</div><div id="ue-body"></div><p class="sub" id="ue-hint"></p>' +
    '<div class="row3"><button class="big" data-a="back">' + tr('back') + '</button><button class="big" data-a="test">' + tr('ue.test') + '</button><button class="big go" data-a="next">' + tr(s < ED_STEPS ? 'ue.next' : 'ue.done') + '</button></div>');
  o.firstChild.classList.add('ue-ed');
  const name = $('#ue-name', o), brief = $('#ue-brief', o), hint = $('#ue-hint', o);
  name.value = ED.level.name || ''; brief.value = ED.level.brief || '';
  const tbtn = $('[data-a=test]', o);
  let hk = null;   // clave del aviso mostrado: los avisos de requisitos se apagan solos al dejar de cumplirse
  const say = k => { hk = k; hint.textContent = k ? tr(k) : ''; };
  const refresh = () => {
    if (!hint.isConnected || !ED) return;
    const why = edBlock(), tw = why || edTestBlock();
    $('[data-a=next]', o).disabled = !!why; tbtn.disabled = !!why;
    tbtn.setAttribute('aria-disabled', String(!!tw)); tbtn.classList.toggle('off', !!tw); tbtn.title = tw ? tr(tw) : '';   // pulsarlo explica qué falta
    if (why) say(why); else if (hk && hk !== 'ue.err.store' && hk !== 'ue.area.fail' && hk !== tw && hk !== edStepBlock(s)) say(null);
  };
  let rq = 0;
  edRefresh = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; refresh(); }); };
  const leave = then => { if (!edSave()) { say('ue.err.store'); return; } then(); };   // entre pasos: si no se guarda, se queda aquí y avisa
  const exit = () => showUserLevels('mine', edSave() ? '' : tr('ue.err.store'));   // salir nunca queda bloqueado por el almacenamiento
  name.oninput = () => { ED.level.name = name.value.slice(0, LVL.LIMITS.name); ED.dirty = true; refresh(); };   // al momento: el aviso del nombre no espera al fotograma
  brief.oninput = () => { ED.level.brief = brief.value.slice(0, LVL.LIMITS.brief); ED.dirty = true; };
  $('[data-a=brief]', o).onclick = e => { const open = brief.classList.toggle('hidden') === false; e.currentTarget.setAttribute('aria-expanded', String(open)); if (open) brief.focus(); };
  EDW = null;
  [edStep1, edStep2, edStep3, edStep4][s - 1]($('#ue-body', o)); labelControls($('#ue-body', o));
  $('[data-a=back]', o).onclick = () => s > 1 ? leave(() => showEditor(ED.key, s - 1)) : exit();
  const next = () => {
    if (!hint.isConnected) return;   // el editor ya no está en pantalla (p. ej. el mundo tardó en cargar)
    const why = edStepBlock(s); if (why) { say(why); return; }
    if (s < ED_STEPS) leave(() => showEditor(ED.key, s + 1)); else exit();
  };
  const withWorld = go => { if (window.C2_WORLD) go(); else loadWorld().then(go, () => { if (hint.isConnected) say('ue.area.fail'); }); };   // el requisito del área necesita el mapa mundial
  $('[data-a=next]', o).onclick = () => {
    if (edBlock()) return refresh();
    if (s === 1 || s === 4) withWorld(next); else next();   // paso 4: el DDG cuenta solo si se sabe que hay mar
  };
  // Probar: desde cualquier paso, con los mínimos de todos. Guarda la versión saneada (canónica) y juega exactamente esa,
  // para que una victoria tenga el mismo hash que lo guardado (markWon) y cualquier edición posterior lo cambie.
  tbtn.onclick = () => {
    if (edBlock()) return refresh();
    withWorld(() => {
      if (!hint.isConnected || !ED) return;
      const why = edTestBlock(); if (why) { say(why); return; }
      ED.level = LVL.validateLevel(ED.level); ED.dirty = true;
      edSave();   // sin almacenamiento se juega igual desde memoria
      startUserLevel(JSON.parse(JSON.stringify(ED.level)), { key: ED.key, back: 'editor' });   // copia: la partida no comparte objeto con el editor
    });
  };
  refresh();
  if (!window.C2_WORLD) loadWorld().then(edRefresh, () => {});   // Probar comprueba el área y el mar con el mapa mundial
}
function showModeBrief(cfg) {
  const lv = buildModeLevel(cfg), p = progress();
  const diffSeg = '<div class="opt"><span>' + tr('br.diff') + '</span><div class="seg">' + ['normal', 'veteran', 'expert'].map(d => '<button class="pbtn' + (SET.diff === d ? ' sel' : '') + '" data-d="' + d + '">' + tr('diff.' + d) + '</button>').join('') + '</div></div>';
  const T = THEATERS[lv.theater], rule = lv.rule ? '<span>' + tr('md.rule') + '</span><span class="amber">' + tr('rule.' + lv.rule + '.n') + '</span>' : '';
  const ruleD = lv.rule ? '<p class="sub">' + tr('rule.' + lv.rule + '.d') + '</p>' : '';
  const e = p.endless;
  const extra = cfg.mode === 'endless' ? '<p>' + tr('md.endless.long') + '</p>' + (e && e.top.length ? '<div class="kv"><span>' + tr('md.best') + '</span><span class="amber">' + e.top[0].s + ' · ' + tr('md.waveN', { n: e.top[0].w }) + '</span></div>' : '') :
    cfg.mode === 'daily' ? '<p>' + tr('md.daily.long') + '</p>' : '<p>' + tr('sp.' + cfg.id + '.d') + '</p>';
  const o = showOverlay('<h2>' + lv.name.toUpperCase() + '</h2>' + extra +
    '<div class="kv"><span>' + tr('br.theater') + '</span><span>' + tr('th.' + T.id + '.name') + '</span><span>' + tr('br.weather') + '</span><span>' + tr(lv.weather === 'clear' ? 'wx.clear' : 'wx.' + lv.weather) + '</span>' + rule +
    (cfg.mode === 'endless' ? '' : '<span>' + tr('br.waves') + '</span><span>' + lv.waves.length + '</span>') + '<span>' + tr('br.credits') + '</span><span>' + lv.credits + '</span></div>' + ruleD + diffSeg +
    '<button class="big go" data-a="go">' + tr('br.go') + '</button><button class="big" data-a="back">' + tr('br.back') + '</button>');
  $('[data-a=go]', o).onclick = () => newGame(lv.n, cfg); $('[data-a=back]', o).onclick = showModes;
  $$('[data-d]', o).forEach(b => b.onclick = () => { SET.diff = b.dataset.d; saveSet(); showModeBrief(cfg); });
}
function showModes() {
  const p = progress(), e = p.endless || { top: [] }, d = p.daily || { days: {}, streak: 0 }, today = todayStr(), dd = d.days[today], sp = p.special || {};
  const dc = dailyConfig(today), liveStreak = d.last === today || d.last === dayBefore(today) ? d.streak || 0 : 0;
  const lockM = !Store.modes();
  const card = (m, cls, t, desc, meta) => '<button class="big mcard ' + (lockM ? '' : cls) + (lockM ? ' lk' : '') + '" data-m="' + m + '"><b>' + (lockM ? '🔒 ' : '') + t + '</b><small>' + desc + '</small><em>' + meta + '</em></button>';
  let h = '<h2>' + tr('md.title') + '</h2>' + (lockM ? '<p class="sub">' + tr('st.modesLock') + '</p><button class="big go" data-a="store">' + tr('st.unlockFull', { p: Store.price(FULL_ID) }) + '</button>' : '') +
    card('endless', 'go', tr('md.endless'), tr('md.endless.d'), e.top.length ? tr('md.best') + ': ' + e.top[0].s + ' · ' + tr('md.waveN', { n: e.top[0].w }) : tr('md.none')) +
    card('daily', '', tr('md.daily') + ' · ' + today, tr('md.daily.d'), (dd && dd.win ? '✔ ' + tr('md.done') + ' · ' + dd.score + ' pts' : tr('md.todo')) + ' · ' + tr('md.streak', { n: liveStreak })) +
    '<div class="sub">' + tr('md.special') + '</div>' + SPECIALS.map(x => card('sp:' + x.id, '', (sp[x.id] ? '✔ ' : '◇ ') + tr('sp.' + x.id + '.name'), tr('sp.' + x.id + '.d'), sp[x.id] ? tr('md.best') + ': ' + sp[x.id].score + ' pts' : '+' + x.pm + ' ' + tr('unit.pm'))).join('');
  if (Net.active()) h += '<div class="row3"><button class="big" data-b="endless">🌐 ' + tr('md.endless') + '</button><button class="big" data-b="daily">🌐 ' + tr('md.daily') + '</button></div>';
  const o = showOverlay(h + '<button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $$('[data-b]', o).forEach(b => b.onclick = () => showBoard(b.dataset.b, b.dataset.b === 'daily' ? today : '', showModes));
  if (lockM) $('[data-a=store]', o).onclick = () => showStore(showModes);
  $$('[data-m]', o).forEach(b => b.onclick = () => { const m = b.dataset.m; if (lockM) return showStore(showModes); showModeBrief(m === 'endless' ? endlessConfig() : m === 'daily' ? dc : { mode: 'special', id: m.slice(3) }); });
  $('[data-a=back]', o).onclick = showMenu;
}
/* ============================ RED OPCIONAL: marcadores, telemetría anónima y guardado en la nube ============================ */
// Todo esto está APAGADO por defecto: hace falta (1) un endpoint en config.js y (2) que el jugador active «Funciones online».
const Net = {
  base: () => String((window.C2_CONFIG || {}).endpoint || '').replace(/\/+$/, ''),
  avail() { return !!this.base(); },
  active() { return this.avail() && !!SET.online; },
  cid() { const s = saveGet(); if (!s.cid) { s.cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); savePut(s); } return s.cid; },
  req(method, path, body) {
    return fetch(this.base() + path, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined, keepalive: method === 'POST' })
      .then(r => r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)));
  },
  event(name, d) { if (!this.active()) return; this.req('POST', '/event', { id: this.cid(), ev: name, v: (window.C2_CONFIG || {}).version, lang: I18N.lang, d }).catch(() => { /* sin red: se ignora */ }); },
  score(mode, key, score, extra) { if (!this.active()) return; this.req('POST', '/score', { id: this.cid(), nick: SET.nick || '', mode, key, score, extra }).catch(() => { /* sin red */ }); },
  top(mode, key) { return this.req('GET', '/scores?mode=' + encodeURIComponent(mode) + '&key=' + encodeURIComponent(key || '') + '&limit=20'); }
};
const SAVE_KEYS = ['stars', 'up', 'cp', 'ach', 'life', 'medals', 'rec', 'endless', 'daily', 'special', 'hist'];
function exportSave() { const s = saveGet(), o = { v: SAVE_V }; for (const k of SAVE_KEYS) if (s[k] !== undefined) o[k] = s[k]; return 'C2H1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
function importSave(txt) {
  try {
    txt = String(txt || '').trim(); if (txt.slice(0, 5) !== 'C2H1.') return false;
    const o = JSON.parse(decodeURIComponent(escape(atob(txt.slice(5))))); if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    if (Number.isInteger(o.v) && o.v > SAVE_V) return false;   // código de una versión más nueva del juego
    const inc = saveMigrate(Object.assign({}, o)), s = saveGet(); for (const k of SAVE_KEYS) if (inc[k] !== undefined) s[k] = inc[k]; savePut(s); return true;
  } catch (e) { return false; }
}
function showSaveTools(back) {
  const code = exportSave(), net = Net.avail();
  const o = showOverlay('<h2>' + tr('sv.title') + '</h2><p>' + tr('sv.intro') + '</p><div class="sub">' + tr('sv.export') + '</div><textarea id="sv-out" aria-label="' + tr('sv.export') + '" readonly rows="3">' + code + '</textarea>' +
    '<div class="row3"><button class="big" data-a="copy">' + tr('sv.copy') + '</button><button class="big" data-a="share">' + tr('sv.share') + '</button><button class="big" data-a="file">' + tr('sv.file') + '</button></div>' +
    '<div class="sub">' + tr('sv.import') + '</div><textarea id="sv-in" aria-label="' + tr('sv.import') + '" rows="3" placeholder="C2H1.…"></textarea><button class="big" data-a="imp">' + tr('sv.importBtn') + '</button>' +
    (net ? '<div class="sub">' + tr('sv.cloud') + '</div><div class="row3"><button class="big" data-a="up">' + tr('sv.up') + '</button><input id="sv-code" aria-label="' + tr('sv.code') + '" placeholder="' + tr('sv.code') + '" maxlength="12"><button class="big" data-a="down">' + tr('sv.down') + '</button></div>' : '') +
    '<p class="sub" id="sv-msg" role="status"></p><button class="big" data-a="back">' + tr('back') + '</button>');
  const msg = (t, bad) => { const m = $('#sv-msg', o); m.textContent = t; m.style.color = bad ? 'var(--red)' : 'var(--green)'; };
  $('[data-a=copy]', o).onclick = () => { const ta = $('#sv-out', o); ta.select(); let ok = false; try { if (navigator.clipboard) { navigator.clipboard.writeText(code); ok = true; } else ok = document.execCommand('copy'); } catch (e) { /* se queda seleccionado */ } msg(ok ? tr('sv.copied') : tr('sv.copyManual'), !ok); };
  $('[data-a=share]', o).onclick = () => shareText(code, () => msg(tr('sv.noShare'), true));
  $('[data-a=file]', o).onclick = () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = 'c2hell-save.txt'; document.body.appendChild(a); a.click(); a.remove(); msg(tr('sv.saved')); } catch (e) { msg(tr('sv.copyManual'), true); } };
  confirmBtn($('[data-a=imp]', o), () => { if (importSave($('#sv-in', o).value)) { checkAch(true); msg(tr('sv.ok')); } else msg(tr('sv.bad'), true); }, tr('sv.confirm'));
  if (net) {
    $('[data-a=up]', o).onclick = () => Net.req('POST', '/save', { code: ($('#sv-code', o).value || '').trim() || undefined, data: code }).then(r => { $('#sv-code', o).value = r.code; msg(tr('sv.upOk', { c: r.code })); }).catch(() => msg(tr('sv.netErr'), true));
    $('[data-a=down]', o).onclick = () => { const c = ($('#sv-code', o).value || '').trim(); if (!c) return msg(tr('sv.code'), true); Net.req('GET', '/save/' + encodeURIComponent(c)).then(r => { if (importSave(r.data)) { checkAch(true); msg(tr('sv.ok')); } else msg(tr('sv.bad'), true); }).catch(() => msg(tr('sv.netErr'), true)); };
  }
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showBoard(mode, key, back) {
  const o = showOverlay('<h2>' + tr('board.title') + '</h2><p class="sub">' + (mode === 'daily' ? tr('md.daily') + ' · ' + key : mode === 'endless' ? tr('md.endless') : tr('sp.' + key + '.name')) + '</p><div id="bd">…</div><button class="big" data-a="back">' + tr('back') + '</button>');
  $('[data-a=back]', o).onclick = back || showModes;
  Net.top(mode, key).then(r => { const l = (r && r.top) || []; $('#bd', o).innerHTML = l.length ? '<div class="kv">' + l.map((x, i) => '<span>#' + (i + 1) + ' ' + String(x.nick || '—').replace(/[<>&]/g, '') + '</span><span class="amber">' + x.score + '</span>').join('') + '</div>' : '<p>' + tr('board.empty') + '</p>'; }).catch(() => { $('#bd', o).textContent = tr('sv.netErr'); });
}
function showStore(back) {
  const m = Store.mode(), ent = Store.ent();
  const row = (id, name, desc, owned) => '<div class="prod' + (owned ? ' own' : '') + '"><div><b>' + name + '</b><small>' + desc + '</small></div>' +
    (owned ? '<span class="own">✔ ' + tr('st.owned') + '</span>' : '<button class="big go" data-id="' + id + '">' + tr('st.buy', { p: Store.price(id) }) + '</button>') + '</div>';
  let h = '<h2>' + tr('st.title') + '</h2><p>' + tr('st.intro') + '</p>' + (m === 'sim' ? '<p class="sub" style="color:var(--amber)">' + tr('st.sim') + '</p>' : '') +
    row(FULL_ID, tr('st.full.n'), tr('st.full.d'), Store.full());
  for (let k = BASE_T; k < THEATERS.length; k++) h += row(packId(k), tr('th.' + THEATERS[k].id + '.name'), tr('st.pack.d', { t: tr('th.' + THEATERS[k].id + '.sub') }), Store.full() || !!ent.packs[THEATERS[k].id]);
  for (const cid in HIST) if (campSold(HIST[cid])) h += row('c2hell_camp_' + cid, '🎖 ' + ht(HIST[cid].name) + ' · ' + HIST[cid].years, tr('st.camp.d', { n: HIST[cid].missions.length, f: HIST[cid].free }), Store.camp(cid));
  h += '<p class="sub" id="st-msg" role="status"></p><button class="big" data-a="restore">' + tr('st.restore') + '</button><div class="redeem"><input id="st-code" aria-label="' + tr('st.code.ph') + '" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32" placeholder="' + tr('st.code.ph') + '"><button class="big" data-a="redeem">' + tr('st.code.btn') + '</button></div><button class="big" data-a="back">' + tr('back') + '</button>';
  const o = showOverlay(h), msg = (t, bad) => { const e = $('#st-msg', o); e.textContent = t; e.style.color = bad ? 'var(--red)' : 'var(--green)'; };
  $$('[data-id]', o).forEach(b => b.onclick = () => {
    b.disabled = true;
    Store.buy(b.dataset.id).then(ok => { if (ok) { Net.event('purchase', { id: b.dataset.id }); showStore(back); setTimeout(() => { const e = $('#st-msg'); if (e) { e.textContent = tr('st.thanks'); e.style.color = 'var(--green)'; } }, 0); } else { b.disabled = false; } })
      .catch(e => { b.disabled = false; msg(e && e.message === 'nobilling' ? tr('st.noBilling') : tr('st.err'), true); });
  });
  $('[data-a=restore]', o).onclick = () => Store.restore().then(n => { if (n > 0) { showStore(back); setTimeout(() => { const e = $('#st-msg'); if (e) { e.textContent = tr('st.restoreOk'); e.style.color = 'var(--green)'; } }, 0); } else msg(n < 0 ? tr('st.sim') : tr('st.restoreNone'), n === 0); }).catch(() => msg(tr('st.err'), true));
  $('[data-a=redeem]', o).onclick = () => Store.redeem($('#st-code', o).value).then(ok => { if (ok) { showStore(back); setTimeout(() => { const e = $('#st-msg'); if (e) { e.textContent = tr('st.code.ok'); e.style.color = 'var(--green)'; } }, 0); } else msg(tr('st.code.bad'), true); });
  $('[data-a=back]', o).onclick = back || showMenu;
}
/* ============================ CAMPAÑAS HISTÓRICAS ============================
 * Cada campaña (window.C2_HIST[id]) es independiente: su mapa, su orden de batalla de época (C.era sustituye a SAM/AIR/THREAT mientras dura la misión),
 * 24 misiones de ~5 min con briefing y debriefing educativos, un archivo de fichas y su propio progreso (save.hist[id]). */
const HIST = window.C2_HIST || {}, HMAPS = window.C2_HMAPS || {};
const MONTHS = { es: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'], en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
  fr: ['JANV.', 'FÉVR.', 'MARS', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'], de: ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'], pt: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'] };
const ht = o => o == null ? '' : typeof o === 'string' ? o : (o[I18N.lang] || o.en || o.es || '');
const hdate = d => (d[2] ? d[2] + ' ' : '') + (d[1] ? (MONTHS[I18N.lang] || MONTHS.en)[d[1] - 1] + ' ' : '') + d[0];
const histOpen = () => /[?&]unlock/.test(location.search);
function histGet(id) { const p = progress(); p.hist = p.hist || {}; const h = p.hist[id] = p.hist[id] || {}; h.stars = h.stars || {}; h.best = h.best || {}; h.up = h.up || {}; h.outcomes = h.outcomes || {}; h.cp = h.cp || 0; return { p, h }; }
// Una campaña se vende solo si declara C.free (< nº de misiones) y no es ficticia; sin C.free es gratis entera (p. ej. Corea).
function campSold(C) { return !!C && !C.fictional && typeof C.free === 'number' && C.free < C.missions.length; }
const histPaid = (C, m) => campSold(C) && m > C.free && !Store.camp(C.id);   // las primeras C.free misiones son gratis; el resto es de pago
const histUnlocked = (C, m, h) => {
  if (histPaid(C, m)) return false;
  if (histOpen()) return true;
  const ms = C.missions[m - 1];
  if (!C.fictional) return m === 1 || (h.stars[m - 1] || 0) > 0;
  if (!ms) return false;
  return (ms.requires || []).every(n => (h.stars[n] || 0) > 0) && (!ms.requiresAny || ms.requiresAny.some(n => (h.stars[n] || 0) > 0)) && (!ms.route || (h.outcomes[ms.route.from] || []).includes(ms.route.tag));
};
function histLevel(cfg) {
  const C = HIST[cfg.camp], ms = cfg.ms || C.missions[cfg.m - 1], mapId = ms.map || (ms.view[0] < 31 ? (C.side === 'england' ? 'iberia_canary_england' : 'iberia_canary_spain') : C.map), base = HMAPS[mapId], DF = DIFF[SET.diff] || DIFF.normal;
  const [latC, lonC, span] = ms.view, kx = 1000 / span, ky = kx / Math.cos(latC * Math.PI / 180);
  const tobj = Object.assign({}, base, { latC, lonC, lonSpan: span, kx, ky, front: ms.front, labels: C.landmarks || [], sites: [], assets: (ms.as || []).map((a, i) => ({ id: 'a' + i, name: a[0], type: a[1], lat: a[2], lon: a[3], owner: a[4] || C.side || null })) });
  const w = ms.w || { n: 0, mix: [1, 0, 0, 0], ramp: [1, 1], pts: 0 }, pts = { drone: 1, decoy: .5, cruise: 4, ballistic: 8 }, kinds = ['drone', 'decoy', 'cruise', 'ballistic'], sum = w.mix.reduce((a, b) => a + b, 0), waves = [], old = LRND;
  LRND = mulberry(7000 + cfg.m * 31);
  try {
    for (let k = 0; k < w.n; k++) {
      const prog = w.n > 1 ? k / (w.n - 1) : 0, P = w.pts * (w.ramp[0] + (w.ramp[1] - w.ramp[0]) * prog) * DF.thr, items = [];
      kinds.forEach((kd, i) => { if (w.mix[i] > 0) { const c = sround(P * w.mix[i] / sum / pts[kd]); if (c > 0) items.push({ kind: kd, count: c }); } });
      if (!items.length) items.push({ kind: kinds[w.mix.findIndex(x => x > 0)], count: 1 });
      waves.push({ t: 4 + (w.last || 232) * prog, items, focus: w.n >= 8 && k % 3 === 2 });
    }
  } finally { LRND = old; }
  const m = cfg.m, events = (ms.sea && ms.ev || []).map(e => Object.assign({}, e));
  if (ms.sea) { /* las misiones navales declaran sus propios sucesos */ } else {
  if (m >= 3) events.push({ t: 110, kind: 'reinforce' });
  if (m >= 5) events.push({ t: 70, kind: 'order' });
  if (m >= 7) events.push({ t: 165, kind: 'surprise', n: 2 + Math.floor(m / 5) });
  if (m >= 13) events.push({ t: 125, kind: 'jam' });
  if (m >= 19) events.push({ t: 205, kind: 'jam' });
  }
  events.sort((a, b) => a.t - b.t);
  return { diff: SET.diff, weather: ms.wx, evasive: 0, events, rule: null, endless: false, pmMul: 1, n: m, theater: 0, tobj, get name() { return ht(ms.name); }, waves, spawnWin: 236, nSites: ms.sites.length, siteList: ms.sites,
    notes: ms.notes, goal: ms.goal || null, lim: ms.lim || 1, credits: Math.round(ms.cr * DF.cred), income: ms.inc, siteDef: ms.def, fleet: Object.assign({}, ms.fleet), stealth: ms.stealth || null, hist: { camp: cfg.camp, m }, ...(ms.sea ? { sea: Object.assign({}, ms.sea, { foes: ms.sea.foes.map(f => { const o = Object.assign({}, f[5]); if (DF.thr > 1 && f[0] !== 'uboat') o.hp = Math.round((o.hp || NV.FOES[f[0]].hp) * (1 + (DF.thr - 1) * .5)); if (DF.thr > 1 && f[0] === 'uboat') o.torp = Math.round(NV.FOES.uboat.torp * DF.thr); return [f[0], f[1], f[2], f[3], f[4], o]; }) }), allow: { sam: new Set(ms.sea.buy || []), air: new Set(Object.keys(ms.fleet || {})) } } : {}) };
}
function histIntro() {
  const C = HIST[G.hist.camp], ms = C.missions[G.hist.m - 1];
  banner(hdate(ms.date) + ' · ' + ht(ms.place).toUpperCase() + '<small>' + ht(ms.name) + '</small>');
  setHint('<b>' + tr('h.obj') + '</b> ' + ht(ms.obj), 'plan');
}
/* Foto opcional de una ficha: hist/img/<campaña>_<ficha>.jpg (+ crédito en C.photos[ficha]). Si el archivo no existe la imagen se descarta sin dejar hueco. */
const histImg = (C, k) => { const cr = (window.C2_PHOTOS && C2_PHOTOS[C.id] && C2_PHOTOS[C.id][k]) || (C.photos && C.photos[k]); return cr ? '<figure class="himg" hidden><img alt="" src="hist/img/' + C.id + '_' + k + '.jpg" onload="this.parentNode.hidden=false" onerror="this.parentNode.remove()"><figcaption>' + cr + '</figcaption></figure>' : ''; };
const histEraName = (C, k) => ht(C.era.str[k]) || k;
/* Foto de época de una misión: hist/img/<campaña>_mNN.jpg con pie (ms.photo.c, traducible) y crédito/fuente (ms.photo.cr). Si falta el archivo, no deja hueco. */
const histMPhoto = (C, ms) => { if (!ms.photo) return ''; const cap = ht(ms.photo.c); return '<figure class="hphoto"><img src="hist/img/' + C.id + '_m' + String(ms.n).padStart(2, '0') + '.jpg" alt="' + esc(cap) + '" decoding="async" onerror="this.parentNode.remove()"><figcaption>' + cap + '<i>' + esc(ms.photo.cr || '') + '</i></figcaption></figure>'; };
const histSkin = C => document.body.classList.toggle('s50', !!(C && C.era && C.era.skin));
function drawMiniH(cv2, C, ms) {   // mapa del briefing: costas, frente, activos propios (azul) y aeródromos hostiles (rojo; ámbar si es santuario)
  const mapId = ms.map || (ms.view[0] < 31 ? (C.side === 'england' ? 'iberia_canary_england' : 'iberia_canary_spain') : C.map), base = HMAPS[mapId], [latC, lonC, span] = ms.view, kx = 1000 / span, ky = kx / Math.cos(latC * Math.PI / 180);
  const T = Object.assign({}, base, { latC, lonC, kx, ky, labels: C.landmarks || [], sites: [] });
  drawMini(cv2, T, '');
  const c = cv2.getContext('2d'), W = cv2.width, H = cv2.height, sx = W / 1000, sy = H / 600;
  const pr = (lat, lon) => [(500 + (lon - lonC) * kx) * sx, (300 - (lat - latC) * ky) * sy];
  if (ms.front) { c.save(); c.setLineDash([6, 4]); c.strokeStyle = 'rgba(255,120,100,.9)'; c.lineWidth = 1.6; c.beginPath(); ms.front.forEach((q, i) => { const p = pr(q[0], q[1]); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); c.restore(); }
  c.font = '10px ui-monospace,monospace'; c.textAlign = 'center';
  if (ms.sea) {   // convoy (derrota), fuerzas propias y contactos previstos; posiciones [x, dy] sobre un mapa de 1000 × 600
    const q = (x, dy) => [x * sx, (300 + dy) * sy], dot = (p, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); };
    if (ms.sea.conv) { c.save(); c.setLineDash([6, 4]); c.strokeStyle = '#3ea6ff'; c.lineWidth = 2; c.beginPath(); ms.sea.conv.path.forEach((p, i) => { const z = q(p[0], p[1]); i ? c.lineTo(z[0], z[1]) : c.moveTo(z[0], z[1]); }); c.stroke(); c.restore(); dot(q(...ms.sea.conv.path[0]), '#ffd84a', 5); }
    for (const o of ms.sea.own) dot(q(o[2], o[3]), '#3ea6ff', 3.5);
    for (const f of ms.sea.foes) { const p = q(clamp(f[2], 12, 988), clamp(f[3], -285, 285)); c.strokeStyle = '#ff5a5a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p[0] - 5, p[1]); c.lineTo(p[0], p[1] + 5); c.lineTo(p[0] + 5, p[1]); if (f[0] !== 'uboat') { c.lineTo(p[0], p[1] - 5); c.closePath(); } c.stroke(); }
  }
  for (const a of ms.as || []) { const p = pr(a[2], a[3]); c.fillStyle = a[4] === 'england' ? '#ff7777' : a[4] === 'spain' ? '#3ea6ff' : (a[1] === 'capital' ? '#ffd84a' : '#3ea6ff'); c.beginPath(); c.arc(p[0], p[1], a[1] === 'capital' ? 5 : 3.5, 0, 7); c.fill(); }
  for (const s of ms.sites) { const p = pr(s[1], s[2]); if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue; c.strokeStyle = s[3] ? '#ffb020' : '#ff5a5a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p[0], p[1] - 5); c.lineTo(p[0] + 5, p[1]); c.lineTo(p[0], p[1] + 5); c.lineTo(p[0] - 5, p[1]); c.closePath(); c.stroke(); }
}
function showHist() {
  if (G) G.speed = 0; histSkin(null);
  const ids = Object.keys(HIST).filter(id => !HIST[id].fictional && !HIST[id].naval);
  const o = showOverlay('<h2>' + tr('h.title') + '</h2><p>' + tr('h.sub') + '</p>' + ids.map(id => {
    const C = HIST[id], { h } = histGet(id), done = Object.values(h.stars).filter(v => v > 0).length, st = Object.values(h.stars).reduce((a, b) => a + b, 0);
    return '<button class="big mcard go" data-c="' + id + '"><b>' + ht(C.name) + ' · ' + C.years + '</b><small>' + ht(C.sub) + '</small><em>' + tr('h.done', { a: done, b: C.missions.length, s: st, t: C.missions.length * 3 }) + '</em></button>';
  }).join('') + '<p class="sub">' + tr('h.soon') + '</p><button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $$('[data-c]', o).forEach(b => b.onclick = () => showCamp(b.dataset.c)); $('[data-a=back]', o).onclick = showMenu;
}
function showIberia() {
  const label = I18N.lang === 'es' ? 'Elige tu mando' : 'Choose your command';
  const o = showOverlay('<h2>' + tr('iberia.title') + '</h2><p class="sub">' + label + '</p><div class="hbox">' + tr('iberia.fictionNotice') + '</div>' +
    '<button class="big go" data-c="iberia_spain"><b>🇪🇸 ' + tr('iberia.spain') + '</b><small>' + tr('iberia.spainSub') + '</small></button>' +
    '<button class="big" data-c="iberia_england"><b>🇬🇧 ' + tr('iberia.england') + '</b><small>' + tr('iberia.englandSub') + '</small></button><button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $$('[data-c]', o).forEach(b => b.onclick = () => showCamp(b.dataset.c)); $('[data-a=back]', o).onclick = showMenu;
}
/* Primera visita a la campaña naval: ofrece la lección una sola vez (después queda en la propia campaña y en el menú de lecciones). */
function openNaval() {
  if (SET.navalOffer || SET.tutorialProgress.naval) return showCamp('atlantic');
  SET.navalOffer = true; saveSet();
  const o = showOverlay('<h2>' + tr('nt.offer.t') + '</h2><p>' + tr('nt.offer.d') + '</p><button class="big go" data-a="lesson">' + tr('nt.offer.go') + '</button><button class="big" data-a="camp">' + tr('nt.offer.no') + '</button>');
  $('[data-a=lesson]', o).onclick = () => startTutorial('naval'); $('[data-a=camp]', o).onclick = () => showCamp('atlantic');
}
function showCamp(id) {
  histSkin(HIST[id]); const C = HIST[id], { h } = histGet(id), done = Object.values(h.stars).filter(v => v > 0).length, st = Object.values(h.stars).reduce((a, b) => a + b, 0);
  let nextM = 0; for (let m = 1; m <= C.missions.length; m++) if (histUnlocked(C, m, h) && !(h.stars[m] > 0)) { nextM = m; break; }
  let html = '<h2>' + ht(C.name) + ' · ' + C.years + '</h2><div class="hbox">' + ht(C.intro) + '</div><div class="kv"><span>' + tr('h.missions') + '</span><span class="amber">' + done + '/' + C.missions.length + '</span><span>' + tr('lv.stars') + '</span><span>' + st + '/' + C.missions.length * 3 + '</span></div>' +
    (C.fictional ? '<div class="hbox">' + tr('iberia.fictionNotice') + '</div>' : (C.naval ? '<button class="big" data-a="lesson">' + tr('nt.replay') + '</button>' : '') + '<button class="big" data-a="arch">📖 ' + tr('h.arch') + '</button><button class="big" data-a="hupg">🛠 ' + tr('h.upg') + ' · ' + h.cp + ' ' + tr('unit.pm') + '</button>' + (Store.camp(id) || !campSold(C) ? '' : '<button class="big go" data-a="buy">🔒 ' + tr('h.buy', { p: Store.price('c2hell_camp_' + id), f: C.free }) + '</button>'));
  { const ac = Object.entries(h.aces || {}).sort((a, b) => b[1] - a[1]).slice(0, 6); if (ac.length) html += '<div class="hbox"><b>' + tr('h.aces') + '</b><br>' + ac.map(([n, k]) => '«' + n + '» ' + k + (k >= 5 ? ' ★ ' + tr('h.ace') : '')).join(' · ') + '</div>'; }
  if (C.ribbons) html += '<div class="hbox"><b>🎖 ' + tr('h.ribbons') + '</b>' + C.ribbons.map(r => ribbonHtml(C, r, !!(h.rib || {})[r.id])).join('') + '</div>';
  C.chapters.forEach((ch, ci) => {
    html += '<div class="chap"><b>' + ht(ch.n) + '</b><small>' + ht(ch.d) + '</small></div>';
    C.missions.filter(ms => ms.ch === ci).forEach(ms => {
      const lock = !histUnlocked(C, ms.n, h), s = h.stars[ms.n] || 0, paid = histPaid(C, ms.n);
      html += '<button class="big mrow2' + (lock ? ' lk' : '') + (ms.n === nextM ? ' go' : '') + '" data-m="' + ms.n + '"><span class="mn">' + ms.n + '</span><span class="mtt"><b>' + ht(ms.name) + '</b><small>' + hdate(ms.date) + ' · ' + ht(ms.place) + '</small></span><span class="ms">' + (paid ? '<i class="lockg" aria-hidden="true"></i> ' + Store.price('c2hell_camp_' + id) : lock ? '<i class="lockg" role="img" aria-label="' + tr('h.locked') + '"></i>' : '★'.repeat(s) + '☆'.repeat(3 - s)) + '</span></button>';
    });
  });
  html += '<button class="big" data-a="back">' + tr('back') + '</button>';
  const o = showOverlay(html);
  $$('[data-m]', o).forEach(b => b.onclick = () => { const m = +b.dataset.m; if (histPaid(C, m)) return showStore(() => showCamp(id)); if (!histUnlocked(C, m, h)) return toast(tr('h.locked'), 'warn'); showHistBrief(id, m); });
  if ($('[data-a=hupg]', o)) $('[data-a=hupg]', o).onclick = () => showUpgrades(() => showCamp(id), id); if ($('[data-a=buy]', o)) $('[data-a=buy]', o).onclick = () => showStore(() => showCamp(id));
  if ($('[data-a=lesson]', o)) $('[data-a=lesson]', o).onclick = () => startTutorial('naval');
  if ($('[data-a=arch]', o)) $('[data-a=arch]', o).onclick = () => showArchive(id); $('[data-a=back]', o).onclick = C.naval ? showCampaigns : C.fictional ? showIberia : showHist;
  const nb = $('.mrow2.go', o); if (nb && nb.scrollIntoView) setTimeout(() => nb.scrollIntoView({ block: 'center' }), 30);
}
function showHistBrief(id, m) {
  histSkin(HIST[id]); const C = HIST[id], ms = C.missions[m - 1], lv = histLevel({ camp: id, m }), c = briefCounts(lv), ch = C.chapters[ms.ch], first = m === 1 || C.missions[m - 2].ch !== ms.ch;
  const diffSeg = '<div class="opt"><span>' + tr('br.diff') + '</span><div class="seg">' + ['normal', 'veteran', 'expert'].map(d => '<button class="pbtn' + (SET.diff === d ? ' sel' : '') + '" data-d="' + d + '">' + tr('diff.' + d) + '</button>').join('') + '</div></div>';
  const enemy = [['thr.drone', c.drone], ['thr.decoy', c.decoy], ['thr.cruise', c.cruise], ['thr.ballistic', c.ballistic]].filter(r => r[1] > 0).map(r => '<span>' + histEraName(C, r[0]) + '</span><span>' + r[1] + '</span>').join('');
  const nw = (ms.nw || []).map(ht), nF = k => ms.sea ? ms.sea.foes.filter(f => f[0] === k).length : 0, foesH = ['uboat', 'raider', 'escort'].filter(nF).map(k => '<span>' + tr('nv.f.' + (k === 'uboat' ? 'sub0' : k)) + '</span><span>' + nF(k) + '</span>').join('');
  for (const k in C.era.sam) { const D = C.era.sam[k]; if (D.unlock === m) nw.push(histEraName(C, 'sam.' + k + '.name')); }
  for (const k in C.era.air) { const D = C.era.air[k]; if (D.unlock === m) nw.push(D.name); }
  const o = showOverlay('<h2>' + tr('h.mission', { n: m }) + ' · ' + ht(ms.name).toUpperCase() + '</h2><div class="hdate">' + hdate(ms.date) + ' · ' + ht(ms.place) + '</div>' + histMPhoto(C, ms) +
    (first ? '<div class="hbox chapb"><b>' + ht(ch.n) + '</b> <small>' + ht(ch.d) + '</small><br>' + (m === 1 ? ht(C.intro) + '<br>' : '') + ht(ch.t) + '</div>' : '') +
    '<div class="hbox"><b>' + tr('h.sit') + '</b><br>' + ht(ms.ctx) + '</div><div class="hbox obj"><b>' + tr('h.obj') + '</b><br>' + ht(ms.obj) + (ms.goal && ms.goal.t !== 'survive' ? '<br><b class="amber">★ ' + tr('goal.b.' + ms.goal.t, { n: ms.goal.n, m: ms.goal.min, x: ms.goal.x, a: ms.goal.a != null ? ht(tr('pl.' + ms.as[ms.goal.a][0], null, ms.as[ms.goal.a][0])) : '' }) + '</b>' : '') + '</div><canvas id="hmini" width="520" height="300"></canvas>' +
    '<div class="kv"><span>' + tr('br.dur') + '</span><span>~' + (ms.sea ? mmss(Math.round(ms.sea.T / 30) * 30) : '5:00') + '</span><span>' + tr('br.waves') + '</span><span>' + lv.waves.length + '</span><span>' + tr('br.sites') + '</span><span>' + lv.nSites + '</span><span>' + tr('br.credits') + '</span><span>' + lv.credits + '</span><span>' + tr('br.weather') + '</span><span>' + tr(lv.weather === 'clear' ? 'wx.clear' : 'wx.' + lv.weather) + '</span></div>' +
    (ms.sea ? '<details class="arc"><summary>' + tr('nv.how') + '</summary><p>' + tr('nv.howT') + '</p></details>' : '') + '<div class="sub">' + tr('h.enemy') + '</div><div class="kv">' + foesH + enemy + '</div>' + (nw.length ? '<div class="unls"><div class="unl"><span class="nb">' + tr('h.newunit') + '</span><b>' + nw.join(' · ') + '</b></div></div>' : '') +
    diffSeg + '<p class="sub">' + (C.fictional ? tr('iberia.fictionNotice') : tr('h.disc')) + '</p><button class="big go" data-a="go">' + tr('h.start') + '</button><button class="big" data-a="back">' + tr('h.back') + '</button>');
  drawMiniH($('#hmini', o), C, ms);
  $('[data-a=go]', o).onclick = () => newGame(m, { mode: 'hist', camp: id, m }); $('[data-a=back]', o).onclick = () => showCamp(id);
  $$('[data-d]', o).forEach(b => b.onclick = () => { SET.diff = b.dataset.d; saveSet(); showHistBrief(id, m); });
}
function endHist(win) {
  const s = G.stats, { camp: id, m } = G.hist, C = HIST[id], ig = Math.round(integrity()), st = win ? (ig >= 90 ? 3 : ig >= 65 ? 2 : 1) : 0, first = win && !(histGet(id).h.stars[m] > 0);
  const { p, h } = histGet(id);
  if (win && ERA && ERA.callsigns) { h.aces = h.aces || {}; for (const q of G.air) if (q.call && q.kills) h.aces[q.call] = (h.aces[q.call] || 0) + q.kills; }
  const prevSt = h.stars[m] || 0, gain = win ? (prevSt ? 5 * Math.max(0, st - prevSt) : 10 + 10 * st) : 0; h.cp += gain;
  if (win) { h.stars[m] = Math.max(h.stars[m] || 0, st); const b = h.best[m]; if (!b || ig > b.ig) h.best[m] = { ig, time: Math.round(G.t) }; if (C.fictional && C.missions[m - 1].outcomes) { const tags = C.missions[m - 1].outcomes.filter(q => (q.minStars == null || st >= q.minStars) && (q.maxStars == null || st <= q.maxStars)).map(q => q.tag); h.outcomes[m] = Array.from(new Set([...(h.outcomes[m] || []), ...tags])); } }
  const fresh = win ? ribbonsNew(C, h) : []; savePut(p); Net.event('hist_end', { camp: id, m, win, st, ig, t: Math.round(G.t) });
  const top = G.air.filter(q => q.call && q.kills).sort((a, b) => b.kills - a.kills)[0], d = { win, st, ig, first, id, m, gain, why: G.goalFail, rib: fresh.map(r => r.id), top: top && { n: top.call, k: top.kills, l: top.label }, lost: G.air.filter(q => q.dead && q.call).map(q => q.call) };
  if (win) startVictory(d, () => showHistEnd(d)); else { SND.lose(); buzz(120); setTimeout(() => showHistEnd(d), 900); }
}
/* ---- Condecoraciones de campaña: C.ribbons = [{id, name, desc, st:[[color,peso]...], c:{t,n}}]; c.t = wins|chapter|stars3|ace|all. Se evalúan sobre el progreso guardado. ---- */
function ribbonOk(C, h, r) {
  const w = Object.values(h.stars).filter(v => v > 0).length, c = r.c;
  if (c.t === 'wins') return w >= c.n;
  if (c.t === 'chapter') return C.missions.filter(ms => ms.ch < c.n).every(ms => h.stars[ms.n] > 0);
  if (c.t === 'stars3') return Object.values(h.stars).filter(v => v >= 3).length >= c.n;
  if (c.t === 'ace') return Object.values(h.aces || {}).some(k => k >= 5);
  if (c.t === 'all') return w >= C.missions.length;
  return false;
}
const ribbonCss = r => { const tot = r.st.reduce((a, q) => a + q[1], 0); let acc = 0; return 'linear-gradient(90deg,' + r.st.map(q => { const a = acc / tot * 100; acc += q[1]; return q[0] + ' ' + a + '% ' + acc / tot * 100 + '%'; }).join(',') + ')'; };
const ribbonHtml = (C, r, on) => '<div class="rib' + (on ? ' on' : '') + '"><i style="background:' + ribbonCss(r) + '"></i><span><b>' + ht(r.name) + '</b><small>' + ht(r.desc) + '</small></span></div>';
function ribbonsNew(C, h) { h.rib = h.rib || {}; const fresh = []; for (const r of C.ribbons || []) if (!h.rib[r.id] && ribbonOk(C, h, r)) { h.rib[r.id] = 1; fresh.push(r); } return fresh; }
/* ---- Tarjeta de informe de misión (PNG 1080×1350) para compartir ---- */
function reportCard(d) {
  const C = HIST[d.id], ms = C.missions[d.m - 1], cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d');
  const sepia = !!(C.era && C.era.skin), mono = 'ui-monospace,Menlo,Consolas,"Courier New",monospace';
  const g = c.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, sepia ? '#241d10' : '#0b1a27'); g.addColorStop(1, sepia ? '#0f0d08' : '#05080c'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = sepia ? 'rgba(214,170,90,.5)' : 'rgba(79,224,232,.4)'; c.lineWidth = 3; c.strokeRect(36, 36, 1008, 1278);
  const acc = sepia ? '#d9b45a' : '#4fe0e8', wrap = (txt, x, y, w, lh, max) => { const ws = txt.split(' '); let ln = '', n = 0; for (const wd of ws) { const t = ln ? ln + ' ' + wd : wd; if (c.measureText(t).width > w && ln) { c.fillText(ln, x, y); y += lh; ln = wd; if (++n >= max) return y; } else ln = t; } c.fillText(ln, x, y); return y + lh; };
  c.textAlign = 'left'; c.fillStyle = acc; c.font = '700 40px ' + mono; c.fillText('C2 HELL · ' + ht(C.name).toUpperCase(), 80, 120);
  c.fillStyle = '#d3e6f2'; c.font = '700 56px ' + mono; let y = wrap(tr('h.mission', { n: d.m }) + ' · ' + ht(ms.name).toUpperCase(), 80, 215, 920, 66, 3);
  c.fillStyle = acc; c.font = '600 34px ' + mono; c.fillText(hdate(ms.date) + ' · ' + ht(ms.place), 80, y + 8);
  c.font = '700 120px ' + mono; c.fillStyle = '#ffb020'; c.fillText('★'.repeat(d.st) + '☆'.repeat(3 - d.st), 80, y + 150);
  c.font = '600 38px ' + mono; c.fillStyle = '#d3e6f2'; const rows = [[tr('end.integ'), d.ig + '%'], [tr('end.kills'), String(G.stats.kills)], [tr('end.airLost'), String(G.stats.airLost)]]; if (d.top) rows.push([tr('h.top'), d.top.n + ' ✦' + d.top.k]);
  rows.forEach((r, i) => { c.fillStyle = '#7390a3'; c.fillText(r[0], 80, y + 240 + i * 58); c.fillStyle = '#d3e6f2'; c.textAlign = 'right'; c.fillText(r[1], 1000, y + 240 + i * 58); c.textAlign = 'left'; });
  const y2 = y + 260 + rows.length * 58;
  c.fillStyle = acc; c.font = '700 30px ' + mono; c.fillText((C.fictional ? tr('iberia.outcome') : tr('h.real')).toUpperCase(), 80, y2);
  c.fillStyle = '#cfe3f1'; c.font = '30px Georgia,serif'; const y3 = wrap(ht(ms.out), 80, y2 + 50, 920, 42, 6);
  c.fillStyle = acc; c.font = '700 30px ' + mono; c.fillText(tr('h.fact').toUpperCase(), 80, y3 + 30); c.fillStyle = '#cfe3f1'; c.font = '30px Georgia,serif'; wrap(ht(ms.fact), 80, y3 + 80, 920, 42, 4);
  c.fillStyle = '#7390a3'; c.font = '26px ' + mono; c.fillText('C2 HELL · ' + '#C2HELL', 80, 1290);
  return cv;
}
function shareReport(d) {
  const cv = reportCard(d), name = 'c2hell_' + d.id + '_m' + d.m + '.png';
  cv.toBlob(async blob => {
    try { const f = new File([blob], name, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'C2 HELL', text: ht(HIST[d.id].name) + ' · ' + tr('h.mission', { n: d.m }) }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }, 'image/png');
}
function showHistEnd(d) {
  const s = G.stats, C = HIST[d.id], ms = C.missions[d.m - 1], U = ms.unit && C.units[ms.unit], { h } = histGet(d.id);
  let nextM = 0; if (C.fictional && d.win) for (let n = 1; n <= C.missions.length; n++) if (histUnlocked(C, n, h) && !(h.stars[n] > 0)) { nextM = n; break; }
  const last = C.fictional ? !nextM : d.m === C.missions.length;
  const starsH = d.win ? '<div class="stars">' + [0, 1, 2].map(i => '<span class="sx' + (i < d.st ? ' fill on' : '') + '">★</span>').join('') + '</div>' : '';
  const card = d.win && U ? '<div class="unls"><div class="unl gold"><span class="nb">📖 ' + tr('h.card') + '</span><b>' + ht(U.name) + '</b><small>' + (U.sp && U.sp !== '—' ? ht(U.sp) + '<br>' : '') + ht(U.d) + '</small>' + histImg(C, ms.unit) + '</div></div>' : '';
  const outcomes = (G.sea ? '<div class="kv"><span>' + tr('nv.e.sunk') + '</span><span>' + G.sea.sunk + '</span><span>' + tr('nv.e.lost') + '</span><span>' + G.sea.lost.length + '</span></div>' : '') + threatOutcomesHtml(s), tipList = G.sea ? (d.win && d.st === 3 ? [] : seaTips(d)) : endTips(d.win, d.st), tips = tipList.length ? '<div class="tips"><b>' + tr('end.tips') + '</b><ul>' + tipList.map(x => '<li>' + x + '</li>').join('') + '</ul></div>' : '';
  const o = showOverlay('<h2 class="stamp ' + (d.win ? 'win' : 'lose') + '">' + (d.win ? tr('end.win') : tr('end.lose')) + '</h2>' + (d.why ? '<div class="hbox bad"><b>' + tr('goal.fail.' + d.why) + '</b></div>' : '') + starsH +
    '<div class="kv"><span>' + tr('end.integ') + '</span><span>' + d.ig + '%</span><span>' + tr('end.kills') + '</span><span>' + s.kills + '</span><span>' + tr('end.leaked') + '</span><span>' + s.leaked + '</span><span>' + tr('end.airLost') + '</span><span>' + s.airLost + '</span><span>' + tr('pz.time') + '</span><span>' + mmss(G.t) + '</span></div>' +
    outcomes + tips + (d.gain ? '<div class="hbox cpg"><b>+' + d.gain + ' ' + tr('h.cp') + '</b></div>' : '') + (d.rib && d.rib.length ? '<div class="hbox gold"><b>🎖 ' + tr('h.ribNew') + '</b>' + d.rib.map(id => ribbonHtml(C, C.ribbons.find(r => r.id === id), true)).join('') + '</div>' : '') + (d.top ? '<div class="hbox"><b>' + tr('h.top') + '</b><br>' + d.top.l + ' «' + d.top.n + '» · ' + '✦'.repeat(Math.min(d.top.k, 10)) + ' ' + d.top.k + (d.lost.length ? '<br><span class="dim">' + tr('h.lost') + ': ' + d.lost.join(', ') + '</span>' : '') + '</div>' : '') + '<div class="hbox"><b>' + (C.fictional ? tr('iberia.outcome') : tr('h.real')) + ' · ' + hdate(ms.date) + '</b><br>' + ht(ms.out) + '</div><div class="hbox fact"><b>' + tr('h.fact') + '</b><br>' + ht(ms.fact) + '</div>' + card +
    '<div class="endbtns">' + (d.win ? '<button class="big" data-a="share">📤 ' + tr('h.share') + '</button>' : '') + (d.win ? '<button class="big go" data-a="next">' + (C.fictional ? (last ? tr('iberia.complete') : tr('h.next')) : (last ? tr('h.epi') : tr('h.next'))) + '</button>' : '') + '<button class="big' + (d.win ? '' : ' go') + '" data-a="retry">' + tr('end.retry') + '</button><button class="big" data-a="camp">' + tr('h.back') + '</button></div>');
  const q = a => $('[data-a=' + a + ']', o);
  if (q('next')) q('next').onclick = () => C.fictional ? (nextM ? showHistBrief(d.id, nextM) : showCamp(d.id)) : (last ? showHistEpi(d.id) : showHistBrief(d.id, d.m + 1));
  if (q('share')) q('share').onclick = () => shareReport(d);
  q('retry').onclick = () => newGame(d.m, G.cfg); q('camp').onclick = () => showCamp(d.id);
}
function showHistEpi(id) {
  const C = HIST[id], { h } = histGet(id), st = Object.values(h.stars).reduce((a, b) => a + b, 0);
  const o = showOverlay('<h2>' + ht(C.name) + ' · ' + C.years + '</h2><div class="hbox"><b>' + tr('h.epiT') + '</b><br>' + ht(C.epi) + '</div><div class="kv"><span>' + tr('lv.stars') + '</span><span class="amber">' + st + '/' + C.missions.length * 3 + '</span></div>' +
    '<button class="big go" data-a="arch">📖 ' + tr('h.arch') + '</button><button class="big" data-a="camp">' + tr('h.back') + '</button>');
  $('[data-a=arch]', o).onclick = () => showArchive(id); $('[data-a=camp]', o).onclick = () => showCamp(id);
}
function showArchive(id) {
  const C = HIST[id], { h } = histGet(id), got = m => histOpen() || (h.stars[m] || 0) > 0;
  let html = '<h2>📖 ' + tr('h.arch') + '</h2><p class="sub">' + ht(C.name) + ' · ' + C.years + '</p><div class="sub">' + tr('h.timeline') + '</div>';
  C.missions.forEach(ms => {
    html += got(ms.n) ? '<details class="arc"><summary><b>' + hdate(ms.date) + '</b> · ' + ht(ms.name) + '</summary>' + histMPhoto(C, ms) + '<p>' + ht(ms.ctx) + '</p><p><b>' + tr('h.real') + ':</b> ' + ht(ms.out) + '</p><p class="fact">' + ht(ms.fact) + '</p></details>'
      : '<div class="arc lk"><b>' + hdate(ms.date) + '</b> · ???</div>';
  });
  html += '<div class="sub">' + tr('h.cards') + '</div>';
  const seen = new Set(); C.missions.forEach(ms => { if (ms.unit && !seen.has(ms.unit)) { seen.add(ms.unit); const U = C.units[ms.unit]; html += got(ms.n) && U ? '<details class="arc"><summary><b>' + ht(U.name) + '</b></summary><p>' + (U.sp && U.sp !== '—' ? '<small>' + ht(U.sp) + '</small><br>' : '') + ht(U.d) + '</p>' + histImg(C, ms.unit) + '</details>' : '<div class="arc lk">' + tr('h.cardLocked') + '</div>'; } });
  html += '<div class="sub">' + tr('h.gloss') + '</div>' + C.gloss.map(g => '<details class="arc"><summary>' + ht(g[0]) + '</summary><p>' + ht(g[1]) + '</p></details>').join('') + '<button class="big" data-a="back">' + tr('back') + '</button>';
  const o = showOverlay(html); $('[data-a=back]', o).onclick = () => showCamp(id);
}
/* Radar animado del menú principal: mismos glifos NTDS que el mapa (amigo/hostil/desconocido, bases, sitios), con barrido y fundido por pasada. */
function menuRadar(o) {
  const scr = o.firstChild, c = document.createElement('canvas'); c.className = 'mradar'; c.setAttribute('aria-hidden', 'true'); scr.insertBefore(c, scr.firstChild);
  const g = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), still = SET.reduceMotion;
  let W = 0, H = 0, last = performance.now(), T = still ? 6 : 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hostile = (kind) => { const a = rnd(0, 7), r = 1.08, sp = rnd(.035, .06); return { k: kind, x: Math.cos(a) * r, y: Math.sin(a) * r, vx: -Math.cos(a + rnd(-.25, .25)) * sp, vy: -Math.sin(a + rnd(-.25, .25)) * sp, sweep: true, col: C.red }; };
  const P = [
    { k: 'cmdF', x: 0, y: 0, col: C.blue, s: 1.25 },
    { k: 'landF', x: -.42, y: .3, col: C.blue }, { k: 'landF', x: .38, y: .42, col: C.blue }, { k: 'landF', x: .12, y: -.46, col: C.blue },
    { k: 'landE', x: .72, y: -.52, col: C.red, sweep: true }, { k: 'landE', x: -.7, y: -.4, col: C.red, sweep: true },
    { k: 'airF', x: -.2, y: -.2, vx: .03, vy: -.012, col: C.blue, loop: true }, { k: 'airF', x: .25, y: .15, vx: -.025, vy: .02, col: C.blue, loop: true },
    hostile('airE'), hostile('airE'), hostile('misE'), hostile('airE'), { ...hostile('airU'), col: Y }
  ];
  P.slice(8).forEach((p, i) => { const k = i * .35; p.x += p.vx * k * 40; p.y += p.vy * k * 40; });
  const chars = { cmdF: NT.cmdF, landF: NT.landF, landE: NT.landE, airF: NT.airF, airE: NT.airE, misE: NT.misE, airU: NT.airU };
  const tick = now => {
    if (!c.isConnected || $('#overlay').classList.contains('hidden')) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!still) T += dt;
    if (scr.clientWidth !== W || scr.clientHeight !== H) { W = scr.clientWidth; H = scr.clientHeight; c.width = W * dpr; c.height = H * dpr; }
    const cx = W / 2, cy = H * .4, R = Math.min(W * .46, H * .27), th = (T * 2 * Math.PI / 9) % (2 * Math.PI);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(79,224,232,.16)'; g.lineWidth = 1;
    for (const f of [.33, .66, 1]) { g.beginPath(); g.arc(cx, cy, R * f, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
    if (g.createConicGradient) { const gr = g.createConicGradient(th - Math.PI * .55, cx, cy); gr.addColorStop(0, 'rgba(53,208,127,0)'); gr.addColorStop(.15, 'rgba(53,208,127,.3)'); gr.addColorStop(.151, 'rgba(53,208,127,0)'); gr.addColorStop(1, 'rgba(53,208,127,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(53,208,127,.7)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(th) * R, cy + Math.sin(th) * R); g.stroke();
    if (fontReady) {
      const old = ctx; ctx = g;
      try {
        for (const p of P) {
          if (p.vx !== undefined && !still) {
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.loop && Math.hypot(p.x, p.y) > .6) { p.vx = -p.vx; p.vy = -p.vy; p.x += p.vx * dt * 2; p.y += p.vy * dt * 2; }
            if (!p.loop && (Math.hypot(p.x, p.y) < .1 || Math.hypot(p.x, p.y) > 1.2)) Object.assign(p, hostile(p.k), p.k === 'airU' ? { col: Y } : {});
          }
          const ang = Math.atan2(p.y, p.x), d = (((th - ang) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          g.globalAlpha = p.sweep ? .18 + .82 * (1 - d / (2 * Math.PI)) : .92;
          g.save(); g.translate(cx + p.x * R, cy + p.y * R);
          const hd = p.vx !== undefined ? hdgChar(Math.atan2(p.vy, p.vx)) : '';
          ntdsGlyph(chars[p.k] + (p.k.startsWith('air') && p.k !== 'airU' || p.k === 'misE' ? hd : ''), p.col, 26 * (p.s || 1)); g.restore();
        }
      } finally { ctx = old; g.globalAlpha = 1; }
    }
    if (!still) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function showMenu() {
  if (!(G && !G.over && (G.hist || G.sea)) && ERA) applyEra(null);   // al salir de una misión histórica se restaura el orden de batalla y la piel moderna
  if (!(G && !G.over && (G.hist || G.sea))) histSkin(null);
  if (G) { G.speed = 0; }
  const tile = (a, label, cls, desc) => {
    const name = label.replace(/^[^\p{L}\p{N}]+\s/u, '');   // los textos traen un icono suelto que el menú no usa
    return '<button class="mt ' + (cls || '') + '" data-a="' + a + '"><span class="mt-copy"><span class="lb">' + name + '</span>' + (desc ? '<small class="mt-sub">' + desc + '</small>' : '') + '</span><span class="mt-arrow" aria-hidden="true">›</span></button>';
  };
  const first = !SET.tutDone && !starsTotal(progress()), hasRes = G && !G.over && !G.demo, hasStore = Store.on() && !Store.full();
  const o = showOverlay('<div class="mhead"><div><h1 class="title">C2<em>HELL</em></h1><p>' + tr('m.tag') + '</p></div></div>' +
    '<nav class="mnav"><div class="menu-primary">' + (hasRes ? tile('resume', tr('m.resume'), 'res') : '') +
    (first ? tile('first', tr('m.first'), 'hero go', tr('m.first.sub')) : '') +   // primera vez: directo a la lección básica
    tile('campaigns', tr('m.campaigns'), first ? '' : 'hero go', tr('m.campaigns.sub')) +
    '</div>' +
    '<div class="menu-utility">' + tile('modes', tr('m.modes'), 'utility', tr('m.modes.sub')) + tile('ach', tr('m.ach', { a: Object.keys(progress().ach).length, b: ACH.length }), 'utility', tr('m.ach.sub')) + tile('editor', tr('m.editor'), 'utility', tr('m.editor.sub')) + '</div>' +
    '<div class="mbar">' + tile('help', tr('m.help'), 'sm') + tile('set', tr('m.set'), 'sm') + (hasStore ? tile('store', '🔓 ' + tr('st.title'), 'sm store') : '') + '</div></nav>');
  o.firstChild.classList.add('menu'); menuRadar(o);
  if ($('[data-a=store]', o)) $('[data-a=store]', o).onclick = () => showStore(showMenu);
  $('[data-a=campaigns]', o).onclick = showCampaigns; $('[data-a=modes]', o).onclick = showModes; $('[data-a=editor]', o).onclick = () => showUserLevels(); $('[data-a=ach]', o).onclick = () => showAch(showMenu); $('[data-a=help]', o).onclick = () => showHelp(showMenu); $('[data-a=set]', o).onclick = () => showSettings(showMenu);
  if (first) $('[data-a=first]', o).onclick = () => startTutorial('basic');
  const r = $('[data-a=resume]', o); if (r) r.onclick = () => o.classList.add('hidden');
}
function showCampaigns() {
  const tile = (a, label, desc, cls) => '<button class="big mcard ' + (cls || '') + '" data-a="' + a + '"><b>' + label + '</b><small>' + desc + '</small></button>';
  const o = showOverlay('<h2>' + tr('m.campaigns') + '</h2>' +
    tile('camp', tr('m.camp'), tr('m.camp.sub'), 'go') +
    tile('naval', tr('m.naval'), tr('m.naval.sub')) +
    tile('hist', '🎖 ' + tr('m.hist'), tr('m.hist.sub')) +
    tile('iberia', tr('m.iberia'), tr('m.iberia.sub')) +
    '<button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $('[data-a=camp]', o).onclick = () => { if (!SET.tutDone && !/[?&]unlock/.test(location.search)) showTutorials(showLevels); else showLevels(); };
  $('[data-a=naval]', o).onclick = openNaval;
  $('[data-a=hist]', o).onclick = showHist;
  $('[data-a=iberia]', o).onclick = showIberia;
  $('[data-a=back]', o).onclick = showMenu;
}
function drawMini(cv2, T, st) {
  const c = cv2.getContext('2d'), W = cv2.width, H = cv2.height, sx = W / 1000, sy = H / 600;
  const pr = (lat, lon) => [(500 + (lon - T.lonC) * T.kx) * sx, (300 - (lat - T.latC) * T.ky) * sy];
  c.fillStyle = '#09141d'; c.fillRect(0, 0, W, H);
  const col = { f: ['#16384c', 'rgba(62,166,255,.8)'], h: ['#271a1d', 'rgba(255,90,90,.5)'], n: ['#161e24', 'rgba(140,160,175,.3)'] };
  if (st === 'sec') { col.f = ['#1d4f6e', 'rgba(110,200,255,.95)']; col.h = ['#0f0a0c', 'rgba(110,60,60,.35)']; }
  if (st === 'lock') { col.f = ['#12181e', 'rgba(110,125,135,.35)']; col.h = ['#14171a', 'rgba(110,100,100,.3)']; col.n = ['#101519', 'rgba(110,125,135,.2)']; }
  c.lineJoin = 'round';
  for (const co of T.countries) {
    const [f, s] = col[co.s]; c.fillStyle = f; c.strokeStyle = s; c.lineWidth = 1.2;
    for (const r of co.r) { c.beginPath(); r.forEach((q, i) => { const p = pr(q[1], q[0]); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); c.stroke(); }
  }
  drawPlaceLabels(c, T.labels, pr, 10, 2.1);
  for (const q of T.sites) {
    const p = pr(q[0], q[1]); c.strokeStyle = st === 'sec' ? 'rgba(150,110,110,.7)' : st === 'lock' ? 'rgba(130,120,120,.5)' : '#ff5a5a'; c.lineWidth = 1.6; c.beginPath();
    if (st === 'sec') { c.moveTo(p[0] - 4, p[1] - 4); c.lineTo(p[0] + 4, p[1] + 4); c.moveTo(p[0] + 4, p[1] - 4); c.lineTo(p[0] - 4, p[1] + 4); }
    else { c.moveTo(p[0], p[1] - 5); c.lineTo(p[0] + 5, p[1]); c.lineTo(p[0], p[1] + 5); c.lineTo(p[0] - 5, p[1]); c.closePath(); }
    c.stroke();
  }
}
function showLevels() {
  const p = progress();
  let h = '<h2>' + tr('lv.title') + '</h2><div class="kv"><span>' + tr('lv.cp') + '</span><span class="amber">' + p.cp + ' ' + tr('unit.pm') + '</span><span>' + tr('lv.stars') + '</span><span>' + starsTotal(p) + '/' + (CAMP_N() * 3) + '</span><span>' + tr('lv.medals') + '</span><span>' + medalCount(p) + '</span></div>' +
    '<div class="row3"><button class="big" data-a="upg">' + tr('camp.upg') + '</button><button class="big" data-a="ach">' + tr('camp.ach', { a: Object.keys(p.ach).length, b: ACH.length }) + '</button><button class="big" data-a="cos">' + tr('camp.cos') + '</button></div>';
  h += '<button class="big tutcard' + (SET.tutDone ? '' : ' go') + '" data-a="tutorial"><b>' + (SET.tutDone ? '✔ ' : '▶ ') + tr('tt.name') + '</b><small>' + tr('tt.sub') + '</small></button>';
  const nodePos = [];
  for (let k = 0; k < TL(); k++) {
    const T = THEATERS[k], lvls = levelsOf(k), done = lvls.filter(n => p.stars[n] > 0).length, sec = done === lvls.length, lock = !unlocked(lvls[0]), paid = !Store.theater(k);
    const pos = lvls.map((n, i) => { const a = T.assets[i % T.assets.length]; return [(500 + (a.lon - T.lonC) * T.kx) / 10, (300 - (a.lat - T.latC) * T.ky) / 6]; });
    const kx = 3.87, ky = 2.32;   // % → px aproximado de la tarjeta (ancho ≈ 387 px, alto ≈ 232 px)
    for (let it = 0; it < 60; it++) for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {   // separa nodos solapados
      const dx = (pos[j][0] - pos[i][0]) * kx, dy = (pos[j][1] - pos[i][1]) * ky, d = Math.hypot(dx, dy) || .01;
      if (d < 54) { const f = (54 - d) / 2 / d; pos[i][0] -= dx * f / kx; pos[j][0] += dx * f / kx; pos[i][1] -= dy * f / ky; pos[j][1] += dy * f / ky; }
      for (const q of [pos[i], pos[j]]) { q[0] = clamp(q[0], 8, 92); q[1] = clamp(q[1], 14, 84); }
    }
    nodePos.push(pos);
    const nodes = lvls.map((n, i) => {
      const s = p.stars[n] || 0, open = unlocked(n), x = clamp(pos[i][0], 8, 92), y = clamp(pos[i][1], 12, 86);
      return '<button class="nd ' + (s ? 'done' : open ? 'open' : 'lock') + '" data-n="' + n + '"' + (open ? '' : ' disabled') + ' style="left:' + x + '%;top:' + y + '%">' + n + '<small>' + '★'.repeat(s) + '☆'.repeat(3 - s) + '</small></button>';
    }).join('');
    h += '<div class="thc ' + (sec ? 'sec' : paid ? 'lock paid' : lock ? 'lock' : '') + '"><div class="thh"><b>' + tr('th.' + T.id + '.name') + '</b><small>' + tr('th.' + T.id + '.sub') + '</small><span class="bdg">' + (paid ? '🔒 ' + Store.price(packId(k)) : sec ? '✪ ' + tr('camp.secured') : done + '/' + lvls.length) + '</span></div><div class="thm"><canvas width="600" height="360" data-k="' + k + '"></canvas>' + nodes + (paid ? '<button class="paybtn" data-pk="' + k + '">🔒 ' + tr('st.buy', { p: Store.price(packId(k)) }) + '</button>' : '') + '</div></div>';
  }
  const o = showOverlay(h + '<button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $$('canvas[data-k]', o).forEach(c2 => { const k = +c2.dataset.k, lvls = levelsOf(k); drawMini(c2, THEATERS[k], lvls.every(n => p.stars[n] > 0) ? 'sec' : !unlocked(lvls[0]) ? 'lock' : ''); });
  $$('.nd', o).forEach(b => b.onclick = () => showBrief(+b.dataset.n));
  $$('.paybtn', o).forEach(b => b.onclick = () => showStore(showLevels));
  $('[data-a=tutorial]', o).onclick = () => showTutorials(showLevels);
  $('[data-a=back]', o).onclick = showMenu;
  $('[data-a=upg]', o).onclick = () => showUpgrades(showLevels);
  $('[data-a=ach]', o).onclick = () => showAch(showLevels);
  $('[data-a=cos]', o).onclick = () => showCosmetics(showLevels);
}
function showAch(back) {
  const p = progress(), L = effLife(p);
  let h = '<h2>' + tr('ach.title') + '</h2><div class="kv"><span>' + tr('ach.unlocked') + '</span><span class="amber">' + Object.keys(p.ach).length + '/' + ACH.length + '</span></div>';
  for (const a of ACH) {
    const got = p.ach[a.id], v = Math.min(a.goal, Math.floor(a.v(p, L)));
    h += '<div class="achr' + (got ? ' got' : '') + '"><div class="ai" aria-hidden="true">' + (got ? '🏆' : '○') + '</div><div class="at"><b>' + tr('ach.' + a.id + '.name') + '</b><div class="sub">' + tr('ach.' + a.id + '.d') + '</div>' +
      (got ? '' : pb(v, a.goal, '#35d07f') + '<div class="sub">' + v + ' / ' + a.goal + '</div>') + '</div><div class="ar amber">+' + a.pm + ' ' + tr('unit.pm') + '</div></div>';
  }
  const o = showOverlay(h + '<button class="big" data-a="back">' + tr('back') + '</button>');
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showCosmetics(back) {
  const p = progress();
  let h = '<h2>' + tr('cos.title') + '</h2>';
  for (const kind of ['trail', 'tint']) {
    h += '<div class="sub" style="margin-top:12px">' + tr('cos.' + kind) + '</div><div class="swatches">';
    for (const c of COS[kind]) {
      const open = cosOpen(c, p);
      h += '<button class="sw' + (cosCache.id[kind] === c.id ? ' sel' : '') + (open ? '' : ' lock') + '" data-k="' + kind + '" data-id="' + c.id + '"' + (open ? '' : ' disabled') + ' style="--c:' + c.col + '"><i></i><small>' +
        (open ? tr('cos.c.' + c.id) : '🔒 ' + (c.lvl ? tr('cos.reqLvl', { n: c.lvl }) : tr('cos.reqAch', { a: tr('ach.' + c.ach + '.name') }))) + '</small></button>';
    }
    h += '</div>';
  }
  const o = showOverlay(h + '<button class="big" style="margin-top:16px" data-a="back">' + tr('back') + '</button>');
  $$('.sw', o).forEach(b => b.onclick = () => { SET.cos = SET.cos || {}; SET.cos[b.dataset.k] = b.dataset.id; saveSet(); refreshCos(); showCosmetics(back); });
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showUpgrades(back, camp) {
  const C = camp && HIST[camp], H = camp ? histGet(camp).h : progress(), ups = C ? C.upg.map(u => Object.assign({}, u, { name: ht(u.name), desc: ht(u.desc) })) : UPG;
  const store = () => {
    if (camp) return histGet(camp);
    const p = progress(); return { p, h: p };
  };
  let h = '<h2>' + (C ? tr('h.upg') : tr('upg.title')) + '</h2>' + (C ? '<p class="sub">' + ht(C.name) + '</p>' : '') + '<p class="sub">' + tr('upg.how') + '</p><div class="kv"><span>' + tr(C ? 'h.cp' : 'lv.cp') + '</span><span class="amber">' + H.cp + ' ' + tr('unit.pm') + '</span></div>';
  for (const u of ups) {
    const lv = H.up[u.id] || 0, cost = u.cost * (lv + 1), maxed = lv >= u.max;
    const perRank = { budget: 10, income: 10, pk: 5, reload: 6, ammo: 12, radar: 8, strike: 6, armor: 7, fleet: 1, hangar: 1 }[u.id];
    const effect = rank => rank ? tr('upg.effect.' + u.id, { v: perRank * rank }) : tr('upg.effect.none');
    h += '<div class="up"><div><b>' + u.name + '</b> <span class="amber">' + '■'.repeat(lv) + '<span style="opacity:.25">' + '■'.repeat(u.max - lv) + '</span></span>' +
      '<div class="sub">' + tr('upg.owned', { lv, max: u.max }) + '</div><div class="sub">' + tr('upg.current', { effect: effect(lv) }) + '</div>' +
      (maxed ? '' : '<div class="sub">' + tr('upg.next', { rank: lv + 1, effect: effect(lv + 1) }) + '</div>') + '<div class="sub">' + u.desc + '</div></div>' +
      '<button class="pbtn" style="width:auto;min-width:82px;margin:0" data-u="' + u.id + '"' + (maxed || H.cp < cost ? ' disabled' : '') + '>' + (maxed ? tr('upg.max') : tr('upg.buy') + ' · ' + cost + ' ' + tr('unit.pm')) + '</button></div>';
  }
  const o = showOverlay(h + '<button class="big" data-a="back">' + tr('back') + '</button>');
  $$('[data-u]', o).forEach(b => b.onclick = () => {
    const { p, h: q } = store(), u = ups.find(x => x.id === b.dataset.u), lv = q.up[u.id] || 0, cost = u.cost * (lv + 1);
    if (lv >= u.max || q.cp < cost) return;
    q.cp -= cost; q.up[u.id] = lv + 1; savePut(p); showUpgrades(back, camp);
  });
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showBrief(n) {
  if (!unlocked(n)) return Store.theater(theaterOf(n)) ? showLevels() : showStore(showLevels);
  const lv = makeLevel(n), c = briefCounts(lv);
  const est = lv.spawnWin + 28;
  const got = progress().medals[n] || {};
  const diffSeg = '<div class="opt"><span>' + tr('br.diff') + '</span><div class="seg">' + ['normal', 'veteran', 'expert'].map(d => '<button class="pbtn' + (SET.diff === d ? ' sel' : '') + '" data-d="' + d + '">' + tr('diff.' + d) + '</button>').join('') + '</div></div>';
  const mdl = '<div class="mdl"><b>' + tr('br.medals') + '</b>' + medalsFor(lv).map(m => '<div class="mrow' + (got[m.id] ? ' got' : '') + '"><span>' + (got[m.id] ? '✔ ' : '◇ ') + tr('medal.' + m.id) + ' <small>' + tr('medal.' + m.id + '.d') + '</small></span><span class="amber">+' + m.pm + '</span></div>').join('') + '</div>';
  const rows = [[tr('br.uas'), c.drone + c.decoy], [tr('br.cruise'), c.cruise], [tr('br.bal'), c.ballistic], [tr('br.arm'), c.arm]].filter(r => r[1] > 0)
    .map(r => '<span>' + r[0] + '</span><span>' + r[1] + '</span>').join('');
  const o = showOverlay('<h2>' + tr('br.title', { n, name: lv.name.toUpperCase() }) + '</h2><p>' + tr('br.intro') + '</p>' +
    '<div class="kv"><span>' + tr('br.theater') + '</span><span>' + (THEATERS[lv.theater] ? tr('th.' + THEATERS[lv.theater].id + '.name') : '') + '</span><span>' + tr('br.dur') + '</span><span>' + mmss(est) + '</span><span>' + tr('br.waves') + '</span><span>' + lv.waves.length + '</span><span>' + tr('br.sites') + '</span><span>' + lv.nSites + '</span><span>' + tr('br.credits') + '</span><span>' + lv.credits + '</span><span>' + tr('br.weather') + '</span><span>' + tr(lv.weather === 'clear' ? 'wx.clear' : 'wx.' + lv.weather) + '</span>' + rows + '</div>' + (lv.weather !== 'clear' ? '<p class="sub">' + tr('wx.' + lv.weather + '.d') + '</p>' : '') + diffSeg +
    mdl + '<p class="sub">' + tr('br.phases') + '</p>' +
    '<button class="big go" data-a="go">' + tr('br.go') + '</button><button class="big" data-a="back">' + tr('br.back') + '</button>');
  $('[data-a=go]', o).onclick = () => newGame(n); $('[data-a=back]', o).onclick = showLevels;
  $$('[data-d]', o).forEach(b => b.onclick = () => { SET.diff = b.dataset.d; saveSet(); showBrief(n); });
}
function showHelp(back) {
  const o = showOverlay('<h2>' + tr('help.title') + '</h2><ul>' + [1, 2, 3, 4, 5, 6, 7, 8].map(i => '<li>' + tr('help.' + i, { b: C.blue, r: C.red, y: Y }) + '</li>').join('') + '</ul>' +
    '<div class="legend" id="lg"></div><button class="big" data-a="back">' + tr('back.menu') + '</button>');
  buildLegend($('#lg', o));
  $('[data-a=back]', o).onclick = back || showMenu;
}
function buildLegend(box) {
  const g = (ch, col, k) => () => ntdsGlyph(ch, col, 24 * (k || 1));
  const items = fontReady ? [
    [tr('leg.1'), g(NT.airF, C.blue)],
    [tr('leg.2'), g(NT.airF + hdgChar(0.6), C.blue)],
    [tr('leg.3'), g(NT.airE, C.red)],
    [tr('leg.4'), g(NT.misE, C.red)],
    [tr('leg.5'), g(NT.airU, Y)],
    [tr('leg.6'), g(NT.landF, C.blue)],
    [tr('leg.7'), g(NT.cmdF, C.blue, 1.15)],
    [tr('leg.8'), g(NT.landF, C.blue, 1.15)],
    [tr('leg.9'), g(NT.landE, C.red)]
  ] : [
    [tr('leg.f1'), () => airSymbol('f16', 10, '#e4f3ff')], [tr('leg.f2'), () => airSymbol('e2', 10, '#e4f3ff')], [tr('leg.f3'), () => airSymbol('mq9', 10, '#e4f3ff')],
    [tr('leg.f4'), () => { frameHostileAir(10); ctx.save(); ctx.translate(0, 1); glyphUAV(8.5, '#ffd0d0'); ctx.restore(); }],
    [tr('leg.f5'), () => { frameHostileAir(10); ctx.save(); ctx.translate(0, 1); glyphMissile(8.5, '#ffd0d0'); ctx.restore(); }],
    [tr('leg.f6'), () => frameUnknownAir(10)],
    [tr('leg.f7'), () => { frameGround(10, C.blue); glyphAD(10, C.blue, 'S'); }],
    [tr('leg.f8'), () => { frameGround(10, C.blue); glyphRadar(10, C.blue); }],
    [tr('leg.f9'), () => { frameGround(10, C.blue, 1.15, true); glyphFighter(10, C.blue); }],
    [tr('leg.f10'), () => { ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(11, 0); ctx.lineTo(0, 11); ctx.lineTo(-11, 0); ctx.closePath(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke(); glyphMissile(8, C.red); }]
  ];
  for (const [txt, fn] of items) {
    const c = document.createElement('canvas'); c.width = 72; c.height = 56; const old = ctx; ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.translate(18, 15); fn(); ctx = old;
    c.style.width = '36px'; c.style.height = '28px'; box.appendChild(c); const sp = document.createElement('span'); sp.textContent = txt; box.appendChild(sp);
  }
}
function confirmBtn(btn, fn, txt) {
  let armed = false, old = btn.innerHTML;
  btn.onclick = () => {
    if (armed) { fn(); return; }
    armed = true; btn.setAttribute('aria-live', 'assertive'); btn.innerHTML = txt || tr('confirm'); btn.style.borderColor = C.red;
    setTimeout(() => { armed = false; btn.innerHTML = old; btn.style.borderColor = ''; }, 6000);
  };
}
/* ---- Reportar un error: abre el correo del jugador con un informe técnico listo (sin servidor; el jugador solo pulsa enviar) ---- */
const ERRBUF = [];
addEventListener('error', e => { ERRBUF.push(String(e.message).slice(0, 140) + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || 0)); if (ERRBUF.length > 6) ERRBUF.shift(); });
addEventListener('unhandledrejection', e => { ERRBUF.push('promise: ' + String(e.reason && e.reason.message || e.reason).slice(0, 140)); if (ERRBUF.length > 6) ERRBUF.shift(); });
function verStr(long) {
  const v = window.C2_VERSION, cfg = window.C2_CONFIG || {};
  if (!v) return cfg.version || '?';
  return long ? v.name + ' (build ' + v.code + (v.commit ? ' · ' + v.commit : '') + (v.date ? ' · ' + v.date : '') + (v.channel && v.channel !== 'debug' ? ' · ' + v.channel : '') + ')' : v.name;
}
function reportInfo() {
  const cfg = window.C2_CONFIG || {}, L = [];
  L.push('Versión: ' + verStr(true) + ' · idioma: ' + I18N.lang + ' · UI x' + (SET.ui || 1));
  L.push('Dispositivo: ' + navigator.userAgent.replace(/\s+/g, ' ').slice(0, 160));
  L.push('Pantalla: ' + innerWidth + 'x' + innerHeight + ' @' + (window.devicePixelRatio || 1) + (window.Capacitor ? ' · app nativa' : ' · web'));
  if (G) {
    L.push('Partida: ' + (G.hist ? G.hist.camp + ' misión ' + G.hist.m : 'nivel ' + G.n) + ' · fase ' + G.phase + ' · T+' + mmss(G.t) + ' · integridad ' + Math.round(integrity()) + '% · créditos ' + Math.round(G.credits) + ' · zoom x' + view.zoom.toFixed(1));
  }
  if (LOGBUF.length) L.push('Últimos eventos:\n  ' + LOGBUF.slice(-8).join('\n  '));
  if (ERRBUF.length) L.push('Errores JS:\n  ' + ERRBUF.join('\n  '));
  return L.join('\n');
}
function showCredits(back) {
  const cfg = window.C2_CONFIG || {}, sec = (t, body) => '<div class="hbox"><b>' + t + '</b><br>' + body + '</div>';
  const o = showOverlay('<h2>ℹ ' + tr('cr.title') + '</h2><p class="sub" style="margin:0 0 12px">C2HELL · v' + (cfg.version || '?') + '</p>' +
    sec(tr('cr.dev'), tr('cr.devT')) +
    sec(tr('cr.sym'), 'NTDS Icons — Peter Ellis Jones<br><span class="dim">github.com/peterellisjones/ntds-icons · SIL OFL 1.1 / MIT</span>') +
    sec(tr('cr.data'), 'Natural Earth (' + tr('cr.pd') + ') · world-atlas<br><span class="dim">' + tr('cr.dataT') + '</span>') +
    sec(tr('cr.hist'), tr('cr.histT')) + sec(tr('cr.photos'), tr('cr.photosT')) +
    sec(tr('cr.music'), 'VSCO 2 Community Edition · Versilian Studios · CC0<br><span class="dim">' + tr('cr.musicT') + '</span><br>Beethoven, Brahms, Grieg, Albéniz — Musopen · Holst — Skidmore College Orchestra · Arirang — US Army Strings<br><span class="dim">' + tr('cr.pd') + ' / CC0 · Wikimedia Commons</span><br>“Funeral March for Queen Mary” (H. Purcell) — Bablung Music<br><span class="dim"><a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener" style="color:var(--cyan)">CC BY 3.0</a> · <a href="https://commons.wikimedia.org/wiki/File:Funeral_March_for_Queen_Mary_-_H._Purcell.opus" target="_blank" rel="noopener" style="color:var(--cyan)">Wikimedia Commons</a> · edited</span>') +
    sec(tr('cr.tech'), 'Capacitor · Web Audio · Canvas 2D<br><span class="dim">' + tr('cr.techT') + '</span>') +
    sec(tr('cr.contact'), '<a href="mailto:' + (cfg.reportEmail || 'rotorliftsim@gmail.com') + '" style="color:var(--cyan)">' + (cfg.reportEmail || 'rotorliftsim@gmail.com') + '</a><br><a href="' + (cfg.privacyUrl || 'privacy.html') + '" target="_blank" rel="noopener" style="color:var(--cyan)">' + tr('cr.privacy') + '</a>') +
    '<p class="sub">' + tr('cr.thanks') + '</p><button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showReport(back) {
  const info = reportInfo(), to = (window.C2_CONFIG && window.C2_CONFIG.reportEmail) || 'rotorliftsim@gmail.com';
  const o = showOverlay('<h2>🐞 ' + tr('rep.title') + '</h2><p class="sub">' + tr('rep.help') + '</p>' +
    '<textarea id="rtxt" aria-label="' + tr('rep.title') + '" rows="5" maxlength="1200" placeholder="' + tr('rep.ph') + '"></textarea>' +
    '<details class="tips"><summary>' + tr('rep.what') + '</summary><pre id="rinfo"></pre></details>' +
    '<button class="big go" data-a="send">' + tr('rep.send') + '</button><button class="big" data-a="copy">' + tr('rep.copy') + '</button><button class="big" data-a="back">' + tr('back.menu') + '</button>');
  $('#rinfo', o).textContent = info;
  const body = () => ($('#rtxt', o).value.trim() || '(sin descripción)') + '\n\n--- ' + tr('rep.data') + ' ---\n' + info;
  const subj = 'C2 HELL — ' + tr('rep.title');
  $('[data-a=send]', o).onclick = () => {
    const a = document.createElement('a'); a.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body().slice(0, 1900));
    document.body.appendChild(a); a.click(); a.remove();
  };
  $('[data-a=copy]', o).onclick = () => {
    const t = to + '\n' + subj + '\n\n' + body(), ok = () => toast(tr('rep.copied'));
    try { navigator.clipboard.writeText(t).then(ok, () => { const r = $('#rtxt', o); r.value = t; r.select(); }); } catch (e) { const r = $('#rtxt', o); r.value = t; r.select(); }
  };
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showPause() {
  if (!G || G.demo || G.over) { showMenu(); return; }
  const was = G.speed; if (was > 0) resumeSpeed = was; setSpeed(0);
  const o = showOverlay('<h2>' + tr('pz.title') + '</h2><div class="kv"><span>' + tr('pz.level') + '</span><span>' + (G.lv.user ? '' : G.n + ' — ') + G.lv.name + '</span><span>' + tr('pz.time') + '</span><span>' + mmss(G.t) + '</span><span>' + tr('p.integrity') + '</span><span>' + Math.round(integrity()) + '%</span><span>' + tr('pz.credits') + '</span><span>' + Math.floor(G.credits) + '</span></div>' +
    (G.lv.user ? '' : '<div class="mdl"><b>' + tr('br.medals') + '</b>' + medalsFor(G.lv).map(m => { const sv = medalLive(m); return '<div class="mrow ' + sv + '"><span>' + (sv === 'ok' ? '✔ ' : sv === 'fail' ? '✕ ' : '○ ') + tr('medal.' + m.id) + '</span><span class="amber">+' + m.pm + '</span></div>'; }).join('') + '</div>') +   // los niveles de jugador no dan medallas ni PM
    '<button class="big go" data-a="res">' + tr('pz.resume') + '</button><button class="big" data-a="restart">' + tr('pz.restart') + '</button><button class="big" data-a="set">' + tr('m.set') + '</button><button class="big" data-a="help">' + tr('m.help') + '</button><button class="big" data-a="rep">🐞 ' + tr('rep.title') + '</button><button class="big" data-a="quit">' + tr('pz.quit') + '</button>');
  const back = () => showPause();
  $('[data-a=res]', o).onclick = () => { o.classList.add('hidden'); if (was > 0) setSpeed(resumeSpeed); };
  $('[data-a=set]', o).onclick = () => { G.speed = 0; showSettings(() => { o.classList.add('hidden'); showPauseKeep(was); }); };
  $('[data-a=help]', o).onclick = () => showHelp(() => showPauseKeep(was));
  $('[data-a=rep]', o).onclick = () => showReport(() => showPauseKeep(was));
  confirmBtn($('[data-a=restart]', o), () => newGame(G.n, G.cfg));
  confirmBtn($('[data-a=quit]', o), () => { G.demo = false; if (G.hist) showCamp(G.hist.camp); else if (G.sea) showCamp('atlantic'); else if (G.lv.user) ueBack(G.cfg); else showLevels(); });
}
let resumeSpeed = 1;
function showPauseKeep(was) { if (was > 0) resumeSpeed = was; G.speed = was; showPause(); }
function showSettings(back) {
  const onoff = (k, name) => '<div class="opt"><span>' + name + '</span><button class="pbtn" data-k="' + k + '">' + (SET[k] ? tr('set.on') : tr('set.off')) + '</button></div>';
  const langSeg = I18N.langs.map(l => '<button class="pbtn' + (I18N.lang === l.code ? ' sel' : '') + '" data-lang="' + l.code + '">' + l.name + '</button>').join('');
  const o = showOverlay('<h2>' + tr('set.title') + '</h2><div class="opt"><span>' + tr('set.lang') + '</span><div class="seg">' + langSeg + '</div></div>' + onoff('snd', tr('set.snd')) +
    onoff('music', tr('set.music')) + onoff('amb', tr('set.amb')) + onoff('ap', tr('set.ap')) +
    (Net.avail() ? onoff('online', tr('set.online')) + '<div class="opt"><span>' + tr('set.nick') + '</span><input id="nick" aria-label="' + tr('set.nick') + '" maxlength="12" value="' + (SET.nick || '').replace(/[<>&"]/g, '') + '"></div>' : '') + '<button class="big" data-a="access">♿ ' + tr('set.access') + '</button><button class="big" data-a="sav">' + tr('set.save') + '</button><button class="big" data-a="fs">' + tr('set.fs') + '</button><button class="big" data-a="cr">ℹ ' + tr('cr.title') + '</button><button class="big" data-a="rep">🐞 ' + tr('rep.title') + '</button><button class="big" data-a="tut">' + tr('set.tut') + '</button><button class="big" data-a="reset">' + tr('set.reset') + '</button><button class="big" data-a="back">' + tr('back') + '</button>');
  $$('[data-lang]', o).forEach(b => b.onclick = () => { I18N.setLang(b.dataset.lang); showSettings(back); });
  $$('[data-k]', o).forEach(b => b.onclick = () => { const k = b.dataset.k; SET[k] = !SET[k]; if (k === 'snd') { SND.on = SET.snd; SND.init(); } applyA11y(); saveSet(); showSettings(back); });
  $('[data-a=fs]', o).onclick = toggleFS; $('[data-a=sav]', o).onclick = () => showSaveTools(() => showSettings(back));
  $('[data-a=access]', o).onclick = () => showAccessibility(back);
  { const nk = $('#nick', o); if (nk) nk.onchange = () => { SET.nick = nk.value.trim().slice(0, 12); saveSet(); }; }
  $('[data-a=rep]', o).onclick = () => showReport(() => showSettings(back));
  $('[data-a=cr]', o).onclick = () => showCredits(() => showSettings(back));
  $('[data-a=tut]', o).onclick = () => showTutorials(() => showSettings(back));
  confirmBtn($('[data-a=reset]', o), () => { const keep = { set: SET }; savePut(keep); SET.tutDone = false; SET.tutorialProgress = {}; SET.navalOffer = false; saveSet(); showSettings(back); }, tr('set.resetConfirm'));
  $('[data-a=back]', o).onclick = back || showMenu;
}
function showAccessibility(back) {
  const onoff = (k, name) => '<div class="opt"><span>' + name + '</span><button class="pbtn" data-ak="' + k + '">' + (SET[k] ? tr('set.on') : tr('set.off')) + '</button></div>';
  const segmented = (key, name, values) => '<div class="opt a11y-choice"><span>' + name + '</span><div class="seg" role="group" aria-label="' + name + '">' + values.map(([value, label]) => '<button class="pbtn' + (SET[key] === value ? ' sel' : '') + '" data-vision-setting="' + key + '" data-value="' + value + '" aria-pressed="' + (SET[key] === value) + '">' + label + '</button>').join('') + '</div></div>';
  const keys = KEY_ACTIONS.map(a => '<div class="opt"><span>' + tr('a11y.key.' + a) + '</span><button class="pbtn" data-action="' + a + '">' + (actionKey(a) === ' ' ? 'Space' : actionKey(a)) + '</button></div>').join('');
  const handSeg = ['left','right'].map(side => '<button class="pbtn' + ((SET.oneHandSide || 'right') === side ? ' sel' : '') + '" data-hand="' + side + '">' + tr('a11y.' + side) + '</button>').join('');
  const o = showOverlay('<h2>' + tr('set.access') + '</h2><p class="sub">' + tr('a11y.desc') + '</p>' +
    '<section class="low-vision-controls"><button class="big go" data-a="vision-preset">' + tr('a11y.presetApply') + '</button>' +
    segmented('contrast', tr('a11y.contrast'), [['off', tr('a11y.contrast.off')], ['high', tr('a11y.contrast.high')], ['extreme', tr('a11y.contrast.extreme')]]) +
    segmented('infoDensity', tr('a11y.infoDensity'), [['full', tr('a11y.info.full')], ['focused', tr('a11y.info.focused')]]) +
    segmented('choiceMode', tr('a11y.choiceMode'), [['all', tr('a11y.choices.all')], ['essential', tr('a11y.choices.essential')]]) +
    segmented('targetAssist', tr('a11y.targetAssist'), [['standard', tr('a11y.target.standard')], ['forgiving', tr('a11y.target.forgiving')], ['extra', tr('a11y.target.extra')]]) +
    segmented('autoResupply', tr('a11y.autoResupply'), [['off', tr('a11y.resupply.off')], ['low', tr('a11y.resupply.low')], ['medium', tr('a11y.resupply.medium')]]) + '</section>' +
    onoff('cb', tr('set.cb')) + onoff('reduceMotion', tr('a11y.motion')) + onoff('oneHand', tr('a11y.oneHand')) + onoff('vib', tr('set.vib')) +
    '<div class="opt"><span>' + tr('a11y.side') + '</span><div class="seg">' + handSeg + '</div></div>' +
    onoff('announcements', tr('a11y.announce')) + onoff('captions', tr('a11y.captions')) + onoff('rings', tr('set.rings')) +
    '<div class="opt"><span>' + tr('set.ui') + '</span><div class="seg">' + [[1, 'A'], [1.15, 'A+'], [1.3, 'A++']].map(([v, l]) => '<button class="pbtn' + (SET.ui === v ? ' sel' : '') + '" data-aui="' + v + '">' + l + '</button>').join('') + '</div></div>' +
    '<div class="opt"><span>' + tr('set.scale') + '</span><div class="seg">' + [[.85, 'S'], [1, 'M'], [1.25, 'L']].map(([v, l]) => '<button class="pbtn' + (SET.scale === v ? ' sel' : '') + '" data-asc="' + v + '">' + l + '</button>').join('') + '</div></div>' +
    '<div class="opt"><span>' + tr('set.diff') + '</span><div class="seg">' + ['normal', 'veteran', 'expert'].map(d => '<button class="pbtn' + (SET.diff === d ? ' sel' : '') + '" data-adiff="' + d + '">' + tr('diff.' + d) + '</button>').join('') + '</div></div>' +
    '<details class="key-settings"><summary><b>' + tr('a11y.keys') + '</b><small>' + tr('a11y.keyHint') + '</small></summary><div class="key-list">' + keys + '</div></details>' +
    '<button class="big" data-a="help">? ' + tr('help.title') + '</button><button class="big" data-a="tut">' + tr('set.tut') + '</button><button class="big" data-a="back">' + tr('back') + '</button>');
  $$('[data-ak]', o).forEach(b => b.onclick = () => { const k = b.dataset.ak; SET[k] = !SET[k]; applyA11y(); saveSet(); showAccessibility(back); });
  $$('[data-vision-setting]', o).forEach(b => b.onclick = () => { SET[b.dataset.visionSetting] = b.dataset.value; applyA11y(); saveSet(); if (G) buildDock(); showAccessibility(back); });
  $('[data-a=vision-preset]', o).onclick = () => {
    Object.assign(SET, { contrast: 'extreme', infoDensity: 'focused', choiceMode: 'essential', targetAssist: 'extra', autoResupply: 'low', ui: 1.3, scale: 1.25, reduceMotion: true, captions: true });
    applyA11y(); saveSet(); resize(); if (G) buildDock(); showAccessibility(back);
  };
  $$('[data-aui]', o).forEach(b => b.onclick = () => { SET.ui = +b.dataset.aui; applyA11y(); saveSet(); showAccessibility(back); });
  $$('[data-asc]', o).forEach(b => b.onclick = () => { SET.scale = +b.dataset.asc; saveSet(); resize(); showAccessibility(back); });
  $$('[data-adiff]', o).forEach(b => b.onclick = () => { SET.diff = b.dataset.adiff; saveSet(); showAccessibility(back); });
  $$('[data-hand]', o).forEach(b => b.onclick = () => { SET.oneHandSide = b.dataset.hand; applyA11y(); saveSet(); showAccessibility(back); });
  $$('[data-action]', o).forEach(b => b.onclick = () => {
    b.setAttribute('aria-live', 'assertive'); b.textContent = tr('a11y.pressKey'); b.focus();
    const capture = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Escape') { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); removeEventListener('keydown', capture, true); b.textContent = actionKey(b.dataset.action); } return; }
      if (e.key === 'Tab') { removeEventListener('keydown', capture, true); b.textContent = actionKey(b.dataset.action); return; }   // Tab no se puede asignar: navega por la interfaz
      e.preventDefault(); e.stopImmediatePropagation();
      const key = e.code === 'Space' ? ' ' : e.key.length === 1 ? e.key.toLowerCase() : e.key;
      SET.keys = Object.assign({}, SET.keys, { [b.dataset.action]: key }); removeEventListener('keydown', capture, true); saveSet(); showAccessibility(back);
    };
    addEventListener('keydown', capture, true);
  });
  $('[data-a=help]', o).onclick = () => showHelp(() => showAccessibility(back));
  $('[data-a=tut]', o).onclick = () => showTutorials(() => showAccessibility(back));
  $('[data-a=back]', o).onclick = () => showSettings(back);
}
function toggleFS() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('portrait'); } catch (e) { /* sin bloqueo */ } }).catch(() => {});
  } catch (e) { /* no soportado */ }
}
function seaTips(d) {
  const t = [], u = G.units.concat(G.sea.roster.filter(x => x.hp <= 0));
  if (d.why === 'escaped') t.push(tr('nv.t.escaped'));
  if (u.some(x => x.dcMax && x.dc === 0)) t.push(tr('nv.t.dc'));
  if (G.sea.c && G.sea.foes.concat(G.sea.pend).some(f => f.k === 'uboat')) t.push(tr('nv.t.screen'));
  if (G.sea.roster.some(x => NV.isSub(x) && x.hp <= 0)) t.push(tr('nv.t.sub'));
  if (!t.length) t.push(tr('nv.t.gen'));
  return t.slice(0, 2);
}
function endTips(win, st) {
  const s = G.stats, t = [], lk = s.leakKind || {};
  if (s.blind >= 3) t.push(tr('tip.blind'));
  if ((lk.ballistic || 0) > 0 && !G.units.some(u => u.def.id === 'bmd' || u.def.id === 'mrad')) t.push(tr('tip.bal'));
  if ((lk.arm || 0) > 0) t.push(tr('tip.arm'));
  if (s.dry > 0) t.push(tr('tip.dry', { n: s.dry }));
  if (!s.strikes && G.n >= 3) t.push(tr('tip.strike'));
  if (s.airLost > 1) t.push(tr('tip.air', { n: s.airLost }));
  if (!win && !t.length) t.push(tr('tip.lose'));
  if (win && st < 3 && !t.length) t.push(tr('tip.stars'));
  return t.slice(0, 2);
}
function endLevel(win) {
  G.over = true; setSpeed(0);
  if (G.mode && G.mode !== 'camp') return endMode(win);
  const s = G.stats, lv = G.lv, n = G.n;
  const ig = Math.round(integrity()), st = win ? (ig >= 90 ? 3 : ig >= 65 ? 2 : 1) : 0;
  const ratio = s.value > 0 ? s.spent / s.value : 0;
  const econ = win && s.kills >= 6 && ratio <= SURG;
  const p = progress(), firstWin = win && !p.stars[n];
  const got = (p.medals[n] = p.medals[n] || {});
  const medals = medalsFor(lv).map(m => { const ok = win && m.ok(s, lv), isNew = ok && !got[m.id]; if (isNew) got[m.id] = 1; return { m, ok, isNew }; });
  const medalPM = medals.reduce((a, x) => a + (x.isNew ? x.m.pm : 0), 0);
  const pm = Math.round(((win ? 15 + 10 * st + (firstWin ? 15 : 0) : 0) + Math.floor(s.kills / 8)) * (DIFF[lv.diff] || DIFF.normal).pm) + medalPM;
  // récords por nivel
  const recs = [];
  if (win) {
    const prev = p.rec[n], nr = Object.assign({}, prev || {}), rat = s.kills >= 6 ? Math.round(ratio * 100) / 100 : null, tm = Math.round(G.t);
    if (!prev || ig > prev.ig) { if (prev) recs.push({ k: 'ig', a: ig + '%', b: prev.ig + '%' }); nr.ig = ig; }
    if (rat !== null && (prev == null || prev.ratio == null || rat < prev.ratio)) { if (prev && prev.ratio != null) recs.push({ k: 'ratio', a: rat.toFixed(2), b: prev.ratio.toFixed(2) }); nr.ratio = rat; }
    if (!prev || tm < prev.time) { if (prev) recs.push({ k: 'time', a: mmss(tm), b: mmss(prev.time) }); nr.time = tm; }
    p.rec[n] = nr;
  }
  // contadores de por vida
  const L = p.life, add = (k, v) => { L[k] = (L[k] || 0) + v; };
  add('played', 1); add('kills', s.kills); add('bal', s.killKind.ballistic || 0); add('cruise', s.killKind.cruise || 0); add('drone', s.killKind.drone || 0); add('arm', s.killKind.arm || 0);
  add('armLost', s.armLost); add('sites', s.sitesKilled); add('sorties', s.sorties); add('cleanWaves', s.cleanWaves); L.bestStreak = Math.max(L.bestStreak || 0, s.bestStreak);
  add('orders', s.ordersOk);
  if (win) { add('won', 1); if (lv.diff === 'veteran') add('winVet', 1); if (lv.diff === 'expert') add('winExp', 1); if (s.leaked === 0) add('flawless', 1); if (econ) add('econ', 1); if (ig < 40) add('narrow', 1); p.stars[n] = Math.max(p.stars[n] || 0, st); }
  p.cp += pm; savePut(p);
  Net.event('level_end', { n, win, st, ig, kills: s.kills, t: Math.round(G.t), diff: lv.diff });
  const ach = checkAch(true), unl = win ? unlockCards(n) : [];
  if (G.tut) endTut();
  const data = { win, st, ig, ratio, econ, pm, medals, recs, unl, ach, tips: endTips(win, st), sit: sitrep(win, ig), firstWin };
  if (win) startVictory(data);
  else { SND.lose(); buzz(120); setTimeout(() => showEnd(data), 900); }
}
function startVictory(data, cb) {   // vuelta de honor: zoom al activo mejor defendido + celebración, luego la pantalla de resultados
  let best = null;
  for (const a of G.assets) if (a.hp > 0 && (!best || a.hp > best.hp || (a.hp === best.hp && a.type === 'capital'))) best = a;
  G.hl = best; G.victory = { t: 0, shown: false, cb: cb || (() => showEnd(data)) };
  banner(tr('end.win') + '<small>' + tr('vic.sub', { n: G.lv.name }) + '</small>');
  SND.fanfare(); SND.sting('victory'); buzz(60); FXS.pulse = 1;
}
function victoryTick(dt) {
  const V = G.victory; V.t += dt;
  const k = Math.min(1, V.t / 2.2); G.zoom = 1 + .28 * (k * k * (3 - 2 * k));
  G.assets.forEach((a, i) => { if (!V['f' + i] && V.t > .3 + .25 * i && a.hp > 0) { V['f' + i] = 1; fx(a.x, a.y, C.green, 46, 1.1); fx(a.x, a.y, C.blue, 70, 1.4); } });
  if (!V.shown && V.t > 3.6) { V.shown = true; V.cb(); }
}
const cntFmt = (el, v) => { const d = +el.dataset.dec || 0; el.textContent = (el.dataset.pre || '') + (d ? v.toFixed(d) : Math.round(v)) + (el.dataset.suf || ''); };
function showEnd(d) {
  const s = G.stats, win = d.win;
  const cnt = (to, o) => { o = o || {}; return '<span class="cnt" data-to="' + to + '"' + (o.pre ? ' data-pre="' + o.pre + '"' : '') + (o.suf ? ' data-suf="' + o.suf + '"' : '') + (o.dec ? ' data-dec="' + o.dec + '"' : '') + '>' + (o.pre || '') + (o.dec ? (0).toFixed(o.dec) : '0') + (o.suf || '') + '</span>'; };
  const starsH = '<div class="stars" id="st">' + [0, 1, 2].map(i => '<span class="sx' + (i < d.st ? ' fill' : '') + '">★</span>').join('') + '</div>';
  const tags = [];
  if (d.econ) tags.push('<div class="tag gold">' + tr('end.econ') + '<small>' + tr('end.econSub', { r: d.ratio.toFixed(2) }) + '</small></div>');
  for (const r of d.recs) tags.push('<div class="tag rec">' + tr('end.rec.' + r.k) + ' <b>' + r.a + '</b><small>' + tr('end.recPrev', { b: r.b }) + '</small></div>');
  const kv = '<div class="kv pre" id="kv"><span>' + tr('end.pm') + '</span>' + cnt(d.pm, { pre: '+', suf: ' ' + tr('unit.pm') }).replace('class="cnt"', 'class="cnt amber"') +
    '<span>' + tr('end.integ') + '</span>' + cnt(d.ig, { suf: '%' }) + '<span>' + tr('end.kills') + '</span>' + cnt(s.kills) + '<span>' + tr('end.leaked') + '</span>' + cnt(s.leaked) +
    '<span>' + tr('end.fired') + '</span>' + cnt(s.fired) + '<span>' + tr('end.ratio') + '</span>' + cnt(d.ratio, { dec: 2 }) + '<span>' + tr('end.airLost') + '</span>' + cnt(s.airLost) +
    '<span>' + tr('end.streak') + '</span>' + cnt(s.bestStreak) + '<span>' + tr('end.clean') + '</span><span>' + s.cleanWaves + '/' + G.lv.waves.length + '</span><span>' + tr('pz.time') + '</span><span>' + mmss(G.t) + '</span></div>';
  const outcomesH = threatOutcomesHtml(s, true);
  const medH = win ? '<div class="medals pre" id="md"><div class="sub">' + tr('end.medals') + '</div>' + d.medals.map((x, i) => '<div class="md ' + (x.ok ? 'ok' : 'no') + (x.isNew ? ' new' : '') + '" style="animation-delay:' + (i * .22) + 's"><b>' + (x.ok ? '✔ ' : '✕ ') + tr('medal.' + x.m.id) + '</b><small>' + tr('medal.' + x.m.id + '.d') + '</small>' + (x.isNew ? '<span class="pmx">+' + x.m.pm + ' ' + tr('unit.pm') + '</span>' : '') + '</div>').join('') + '</div>' : '';
  const unlH = d.unl.length ? '<div class="unls pre" id="ul">' + d.unl.map((u, i) => '<div class="unl" style="animation-delay:' + (i * .18) + 's"><span class="nb">' + tr('unl.' + u.t) + '</span><b>' + u.name + '</b><small>' + u.desc + '</small></div>').join('') + '</div>' : '';
  const achH = d.ach.length ? '<div class="unls pre" id="ac">' + d.ach.map((a, i) => '<div class="unl gold" style="animation-delay:' + (i * .18) + 's"><span class="nb">🏆 ' + tr('end.achNew') + '</span><b>' + tr('ach.' + a.id + '.name') + '</b><small>' + tr('ach.' + a.id + '.d') + ' · +' + a.pm + ' ' + tr('unit.pm') + '</small></div>').join('') + '</div>' : '';
  const sitH = '<div class="sitrep pre" id="sit"><b>' + tr('end.sitrep').replace(/\s*·\s*$/, '') + '</b> ' + d.sit + '</div>';
  const tipsH = d.tips.length ? '<div class="tips pre" id="tp"><b>' + tr('end.tips') + '</b><ul>' + d.tips.map(x => '<li>' + x + '</li>').join('') + '</ul></div>' : '';
  const btns = '<div class="endbtns pre" id="eb">' + (!win && RP.buf.length >= 8 ? '<button class="big" data-a="replay">' + tr('rp.btn') + '</button>' : '') + (win && G.mode === 'camp' && G.n < CAMP_N() ? '<button class="big go" data-a="next">' + tr('end.next') + '</button>' : '') + '<button class="big" data-a="upg">' + tr('end.upg', { cp: progress().cp, pm: tr('unit.pm') }) + '</button><button class="big" data-a="retry">' + tr('end.retry') + '</button><button class="big" data-a="menu">' + tr('end.menu') + '</button></div>';
  const o = showOverlay('<h2 class="stamp ' + (win ? 'win' : 'lose') + ' pre" id="stamp">' + (win ? tr('end.win') : tr('end.lose')) + '</h2>' + (win ? starsH : '') + '<div class="tags" id="tg"></div>' + kv + outcomesH + medH + sitH + unlH + achH + tipsH + btns);
  $('#tg', o).innerHTML = tags.join('');
  const q = a => $('[data-a=' + a + ']', o);
  if (q('next')) q('next').onclick = () => showBrief(G.n + 1);
  q('upg').onclick = () => showUpgrades(() => showLevels());
  q('retry').onclick = () => newGame(G.n, G.cfg); q('menu').onclick = showLevels; if (q('replay')) q('replay').onclick = () => startReplay(() => showEnd(d));
  // secuencia de revelado (toca la pantalla para saltarla)
  const show = id => { const e = $('#' + id, o); if (e) { e.classList.remove('pre'); e.classList.add('rv'); } };
  let raf = 0;
  const animCounters = skip => {
    const els = $$('.cnt', o); show('kv');
    if (skip) { els.forEach(e => cntFmt(e, +e.dataset.to)); return; }
    const t0 = performance.now(), dur = 1100;
    const run = now => { const k = Math.min(1, (now - t0) / dur), e2 = 1 - Math.pow(1 - k, 3); els.forEach(e => cntFmt(e, +e.dataset.to * e2)); if (Math.floor(k * 14) !== animCounters.last) { animCounters.last = Math.floor(k * 14); SND.tick(); } if (k < 1) raf = requestAnimationFrame(run); };
    raf = requestAnimationFrame(run);
  };
  const steps = [{ d: 100, fn: () => { show('stamp'); const t = $('#stamp', o); if (t && !$('.box', o).contains(document.activeElement)) t.focus({ preventScroll: true }); } }];
  if (win) for (let i = 0; i < 3; i++) steps.push({ d: 520, fn: skip => { const e = $$('.sx', o)[i]; if (e && i < d.st) { e.classList.add('on'); if (!skip) { SND.star(i); buzz(30); } } } });
  steps.push({ d: 400, fn: skip => { animCounters(skip); show('outcomes'); } });
  steps.push({ d: 1250, fn: skip => { $$('.tag', o).forEach((e, i) => { e.style.animationDelay = (i * .2) + 's'; e.classList.add('rv'); }); if (!skip && $$('.tag', o).length) SND.chime(); } });
  steps.push({ d: 450, fn: skip => { show('md'); if (!skip) d.medals.forEach((x, i) => { if (x.ok) setTimeout(() => SND.chime(), 150 + i * 220); }); } });
  steps.push({ d: 700, fn: () => show('sit') });
  steps.push({ d: 500, fn: skip => { show('ul'); if (!skip && d.unl.length) SND.ach(); } });
  steps.push({ d: 500, fn: skip => { show('ac'); if (!skip && d.ach.length) SND.ach(); } });
  steps.push({ d: 300, fn: () => { show('tp'); show('eb'); } });
  let i = 0, timer = 0, fin = false;   // i solo avanza al ejecutar el paso: si se salta la secuencia, el que estaba en espera también se muestra
  const next = () => { if (fin || i >= steps.length) return; timer = setTimeout(() => { steps[i++].fn(false); next(); }, steps[i].d); };
  const finish = () => { if (fin) return; fin = true; clearTimeout(timer); cancelAnimationFrame(raf); while (i < steps.length) steps[i++].fn(true); $$('.cnt', o).forEach(e => cntFmt(e, +e.dataset.to)); $$('.sx.fill', o).forEach(e => e.classList.add('on')); };
  $('.box', o).addEventListener('pointerdown', e => { if (!e.target.closest('button')) finish(); });
  o.firstChild.addEventListener('keydown', e => { if (!fin && (e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); finish(); } });
  if (SET.reduceMotion) finish(); else next();
}

/* ============================ ARRANQUE ============================ */
/* integración con la app nativa (Capacitor): botón «atrás» de Android y pausa al pasar a segundo plano */
function nativeInit() {
  try {
    const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
    document.documentElement.classList.add('native');
    const P = C.Plugins || {};
    // Las barras del sistema las oculta MainActivity (WindowInsetsController); ya no se usa el plugin StatusBar (APIs obsoletas en Android 15).
    if (P.App && P.App.addListener) {
      P.App.addListener('backButton', () => {
        const ov = $('#overlay');
        if (ov && !ov.classList.contains('hidden')) { const b = overlayBack(); if (b) b.click(); else if (G && !G.over) ov.classList.add('hidden'); }
        else if (G && !G.over && !G.demo) showPause(); else showMenu();
      });
      P.App.addListener('appStateChange', st => { if (st && st.isActive === false && G && !G.over && !G.demo && G.speed > 0) { resumeSpeed = G.speed; setSpeed(0); } });
    }
  } catch (e) { /* fuera de la app nativa */ }
}
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (FXS.hold > 0) FXS.hold = Math.max(0, FXS.hold - dt);
  if (FXS.slow > 0) FXS.slow = Math.max(0, FXS.slow - dt);
  if (G && G.rp) { rpAdvance(dt); draw(); requestAnimationFrame(frame); return; }
  FXS.pulse = Math.max(0, FXS.pulse - dt * .7);
  if (G && !G.over && G.speed > 0 && !(FXS.hold > 0)) {
    let rem = dt * G.speed * SIM_SPEED_SCALE * (G.armResponse ? .18 / G.speed : FXS.slow > 0 ? .3 : 1);
    while (rem > 0 && !G.over) { const h = Math.min(rem, 1 / 30); step(h); rem -= h; }
  } else if (G && !G.over && FXS.hold > 0) { /* hitstop */ } else if (G && G.over) { const fd = G.victory ? dt * .5 : dt; if (G.victory) victoryTick(dt); for (const e of G.fx) e.t += fd; G.fx = G.fx.filter(e => e.t < e.dur); G.floats.forEach(f => f.t += fd); G.floats = G.floats.filter(f => f.t < 1.1); }
  FXS.shake = Math.max(0, FXS.shake - dt * 1.8); FXS.flash = Math.max(0, FXS.flash - dt * .9); FXS.lt = Math.max(0, FXS.lt - dt * 2.5);
  if (G && !G.over && G.speed > 0 && G.lv.weather === 'storm' && Math.random() < dt * .12) FXS.lt = .6;
  draw();
  if (G && G.coach) coachTick();
  requestAnimationFrame(frame);
}
const SIM_SPEED_SCALE = .85;
let slow = 0, achTick = 0;
function musicLevel() {
  if (!G || G.demo || G.over || G.phase !== 'ops' || G.speed <= 0 || !$('#overlay').classList.contains('hidden')) return 0;
  const n = G.threats.filter(t => t.alive).length + (G.sea ? G.sea.foes.filter(f => f.tracked).length * 2 : 0);
  return n === 0 ? 1 : (n >= 8 || integrity() < 50) ? 3 : 2;
}
setInterval(() => {
  SND.setMusic(musicLevel()); SND.themeSync(); if (SND.ambGain) SND.syncAmbience();
  if (!G) return;
  if (!G.over && !G.demo && G.mode !== 'user' && ++achTick % 4 === 0) checkAch();   // los niveles de jugador no dan logros
  if (!G.over && !G.demo && G.phase === 'ops') autoResupplyTick();
  refreshTop(); refreshDock(); tutTick();
  if (G.sel) { if (G.sel.kind === 'threat' && !G.sel.ref.alive) hidePanel(); else if (G.sel.kind === 'air' && !G.air.includes(G.sel.ref)) hidePanel(); else if (G.sel.kind === 'foe' && !G.sea.foes.includes(G.sel.ref)) hidePanel(); else renderPanel(); }
}, 250);

function retextStatic() { $$('[data-i18n]').forEach(e => { e.textContent = tr(e.dataset.i18n); }); }
function applyLang() {
  document.documentElement.lang = I18N.lang; document.title = tr('app.title');
  $$('[data-i18n]').forEach(e => { e.textContent = tr(e.dataset.i18n); });
  $$('[data-i18n-aria]').forEach(e => e.setAttribute('aria-label', tr(e.dataset.i18nAria)));
  $$('[data-i18n-title]').forEach(e => { e.title = tr(e.dataset.i18nTitle); });
  const rot = $('#rotate'); if (rot) { $('span', rot).textContent = tr('rotate.msg'); $('button', rot).setAttribute('aria-label', tr('a.close')); }
  if (MAP) renderBG();
  if (G) {
    setPhase(G.phase); buildDock(); refreshTop(); renderPanel();
    if (G.tut) tutShow(); else if ($('#hint').dataset.key === 'plan') setHint(tr('hint.plan'), 'plan');
  }
}
function init() {
  I18N.init(); I18N.onChange(applyLang); applyLang(); applyA11y();
  nativeInit();
  initBilling();
  $('#rpskip').onclick = () => endReplay();
  new ResizeObserver(resize).observe($('#mapwrap'));
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  initFocus(); initPointer();
  $$('.spd').forEach(b => b.addEventListener('click', () => G && !G.over && setSpeed(+b.dataset.s)));
  $$('.tab').forEach(b => b.addEventListener('click', () => { UI.tab = b.dataset.tab; cancelMode(); if (G) buildDock(); }));
  $('#btn-menu').addEventListener('click', showPause);
  $('#btn-events').addEventListener('click', () => setEventLogOpen());
  $('#btn-events-close').addEventListener('click', () => setEventLogOpen(false));
  $('#radar-info-close').addEventListener('click', hideRadarInfo);
  const bs = $('#btn-snd'); SND.on = SET.snd; bs.setAttribute('aria-pressed', String(!!SND.on));
  bs.addEventListener('click', () => { SET.snd = SND.on = !SND.on; SND.init(); bs.setAttribute('aria-pressed', String(!!SND.on)); saveSet(); });
  $('#btn-restock').addEventListener('click', restockAll);
  $('#btn-start').addEventListener('click', () => startOps(1));
  
  ['pointerdown', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, () => SND.init(), { passive: true }));
  document.addEventListener('visibilitychange', () => { if (SND.ac) { try { document.hidden ? SND.ac.suspend() : SND.ac.resume(); } catch (e) { /* sin audio */ } } SND.syncAmbience(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.over && !G.demo && G.speed > 0) { resumeSpeed = G.speed; setSpeed(0); log(tr('log.autoPause'), 'warn'); } });
  const rot = document.createElement('div'); rot.id = 'rotate'; rot.className = 'hidden'; rot.innerHTML = '<span></span><button>✕</button>'; $('span', rot).textContent = tr('rotate.msg'); $('button', rot).setAttribute('aria-label', tr('a.close'));
  $('#mapwrap').appendChild(rot); $('button', rot).onclick = () => { rot.dataset.off = 1; rot.classList.add('hidden'); };
  window.__rot = () => { const show = innerWidth > innerHeight * 1.15 && ('ontouchstart' in window) && !rot.dataset.off; rot.classList.toggle('hidden', !show); };
  $('#mapwrap').addEventListener('gesturestart', e => e.preventDefault());   // en el mapa el pellizco es del juego; fuera, del navegador
  loadNTDS(); SET.cos = SET.cos || {}; refreshCos();
  newGame(1); G.demo = true; G.tut = null; setHint(null); setSpeed(0);
  resize(); showMenu();
  requestAnimationFrame(t => { last = t; frame(t); });
  const m = /[?&]level=(\d+)/.exec(location.search); if (m) { $('#overlay').classList.add('hidden'); newGame(+m[1]); }
}
window.__C2 = { NV, openNaval, showTutorials, coachStep: () => { const st = G && G.coach && activeTutorialSteps()[G.coach.i]; return st ? { id: st.id, info: !!st.info, act: !!st.act, wait: !!st.wait, r: (st.target && st.target()) || null } : null; }, seaTap, seaAction, seaLand, showCampaigns, integrity, loadWorld, loadQR, userLevel, startUserLevel, endUser, LVLS, showUserLevels, showShareLevel, showImportLevel, showEditor, get ED() { return ED; }, edTapLatLon, edSetView, edPlace, edWave, showMenu, setEventLogOpen, reportCard, showUpgrades, histGet, savePut, HIST, histLevel, showHist, showCamp, showHistBrief, showArchive, endHist, applyEra, startTutorial, TSTEPS, coachNext, coachEnd, Store, showStore, Net, exportSave, importSave, showSaveTools, showBoard, RP, SND, startReplay, endReplay, applyA11y, musicLevel, SPECIALS, dailyConfig, endlessConfig, buildModeLevel, showModes, showModeBrief, endMode, endlessWave, theaterOf, CAMP_N, THEATERS, DIFF, WEATHER, WX, emRange, runEvent, spawnWave, MEDALS, ACH, COS, checkAch, effLife, medalsFor, endLevel, showEnd, showLevels, showAch, showCosmetics, progress, I18N, tr, applyLang, SET, restockAll, autoResupplyTick, pickEntity, pickTargetFor, showPause, showSettings, tutTick, TUT, get G() { return G; }, get MAP() { return MAP; }, newGame, step, setSpeed, startOps, SAM, AIR, THREAT, makeLevel, placeUnit, launchMission, missionStation, firstReady, bestReady, inPoly, onLand, toggleEmit, emitters, isEmitting, airbases, validPlace, resize, view, UI, select, buildDock, refreshDock };
init();
})();
