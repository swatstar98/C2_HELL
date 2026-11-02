// C2 HELL — modelo de nivel de jugador (v1): validación, hash y código para compartir.
// Sin dependencias del juego; se usa también desde Node (tests).
(function () {
  'use strict';

  // Todos los límites numéricos/de texto que usa la validación (la UI del editor los lee de aquí).
  const LIMITS = {
    name: 40, brief: 280, author: 20,
    maxAssets: 8, maxSites: 6, maxWaves: 30, maxSides: 250, sideSlug: 60, maxCode: 16384, maxJson: 65536,
    kindMin: 0, kindMax: 40,            // drones/señuelos/crucero/balístico por oleada
    tMin: 0, tMax: 600,                 // segundos de la oleada
    crMin: 100, crMax: 3000,            // créditos iniciales
    incMin: 0, incMax: 20,              // ingresos
    fleetMin: 0, fleetMax: 6,           // por tipo de aeronave
    spanMin: 3, spanMax: 14,            // grados de longitud visibles
    keepMin: 10, keepMax: 100,          // % a conservar
    aceMin: 1, aceMax: 40
  };
  const WX = ['clear', 'night', 'fog', 'storm'];
  const ASSET_TYPES = ['capital', 'airbase', 'port'];
  const DEFS = ['gun', 'shorad', 'mrad', 'bmd', 'laser', 'ship', 'radar'];
  const FLEET = ['f16', 'f15e', 'e2', 'ah64', 'tanker', 'mq9'];
  const GOALS = ['survive', 'keep', 'evac', 'strike', 'ace'];
  const CODE_PREFIX = 'C2L1.';
  const SIDE_ID = /^([0-9]{3}|x-[a-z0-9-]+)$/;

  const num = (x, d) => (typeof x === 'number' && isFinite(x)) ? x : d;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const int = (x, lo, hi, d) => clamp(Math.round(num(x, d)), lo, hi);
  const r2 = x => Math.round(x * 100) / 100;
  const bad = c => c < 32 || (c >= 127 && c <= 159) || c === 8232 || c === 8233;
  const str = (x, max) => Array.from(typeof x === 'string' ? x : '').filter(ch => !bad(ch.charCodeAt(0))).join('').trim().slice(0, max);
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);

  function blankLevel() {
    return {
      v: 1, name: '', brief: '', author: '', basedOn: '',
      view: [40, -3.7, 10], wx: 'clear', sides: {}, as: [], sites: [],
      goal: { t: 'survive' },
      waves: [10, 60, 110].map((t, i) => ({ t, d: 4 + 2 * i, x: 0, c: 0, b: 0, s: -1, st: 0 })),
      cr: 600, inc: 5, def: ['gun', 'shorad', 'radar'],
      fleet: { f16: 2, f15e: 0, e2: 0, ah64: 0, tanker: 0, mq9: 0 }
    };
  }

  function point(p) {
    if (!Array.isArray(p)) return null;
    const lat = num(p[0], NaN), lon = num(p[1], NaN);
    if (isNaN(lat) || isNaN(lon)) return null;
    return [r2(clamp(lat, -90, 90)), r2(clamp(lon, -180, 180))];
  }

  // Devuelve un nivel saneado (claves desconocidas fuera, números acotados) o null si es inutilizable.
  function validateLevel(raw) {
    if (!isObj(raw)) return null;
    const L = LIMITS;
    const name = str(raw.name, L.name);
    if (!name) return null;

    const as = [];
    for (const a of (Array.isArray(raw.as) ? raw.as : [])) {
      if (as.length >= L.maxAssets) break;
      if (!Array.isArray(a) || ASSET_TYPES.indexOf(a[0]) < 0) continue;
      const p = point(a.slice(1));
      if (p) as.push([a[0], p[0], p[1]]);
    }
    if (!as.some(a => a[0] === 'capital')) return null;

    const sites = [];
    for (const s of (Array.isArray(raw.sites) ? raw.sites : [])) {
      if (sites.length >= L.maxSites) break;
      const p = point(s);
      if (p) sites.push(p);
    }
    if (!sites.length) return null;

    const waves = [];
    for (const w of (Array.isArray(raw.waves) ? raw.waves : [])) {
      if (!isObj(w)) continue;
      const k = key => int(w[key], L.kindMin, L.kindMax, 0);
      const s = Math.round(num(w.s, -1));
      waves.push({
        t: int(w.t, L.tMin, L.tMax, 0), d: k('d'), x: k('x'), c: k('c'), b: k('b'),
        s: (s >= 0 && s < sites.length) ? s : -1, st: w.st ? 1 : 0
      });
    }
    waves.sort((a, b) => a.t - b.t); // estable
    waves.length = Math.min(waves.length, L.maxWaves);
    if (!waves.length) return null;

    const g = isObj(raw.goal) ? raw.goal : {};
    let goal = { t: 'survive' };
    if (g.t === 'keep' || g.t === 'evac') {
      const a = Math.round(num(g.a, -1));
      if (a >= 0 && a < as.length) goal = g.t === 'keep' ? { t: 'keep', a, min: int(g.min, L.keepMin, L.keepMax, 50) } : { t: 'evac', a };
    } else if (g.t === 'strike') goal = { t: 'strike', n: int(g.n, 1, sites.length, 1) };
    else if (g.t === 'ace') goal = { t: 'ace', n: int(g.n, L.aceMin, L.aceMax, 5) };

    const sides = {};
    if (isObj(raw.sides)) {
      let n = 0;
      for (const id of Object.keys(raw.sides)) {
        if (n >= L.maxSides) break;
        if (!SIDE_ID.test(id) || id.length > L.sideSlug + 2) continue;
        const v = raw.sides[id];
        if (v === 'f' || v === 'h') { sides[id] = v; n++; }
      }
    }

    const v = Array.isArray(raw.view) ? raw.view : [];
    const view = [r2(clamp(num(v[0], 40), -85, 85)), r2(clamp(num(v[1], -3.7), -180, 180)), r2(clamp(num(v[2], 10), L.spanMin, L.spanMax))];

    const def = [];
    for (const d of (Array.isArray(raw.def) ? raw.def : [])) if (DEFS.indexOf(d) >= 0 && def.indexOf(d) < 0) def.push(d);

    const fl = isObj(raw.fleet) ? raw.fleet : {};
    const fleet = {};
    for (const f of FLEET) fleet[f] = int(fl[f], L.fleetMin, L.fleetMax, 0);

    return {
      v: 1, name, brief: str(raw.brief, L.brief), author: str(raw.author, L.author), basedOn: str(raw.basedOn, L.name),
      view, wx: WX.indexOf(raw.wx) >= 0 ? raw.wx : 'clear', sides, as, sites, goal, waves,
      cr: int(raw.cr, L.crMin, L.crMax, 600), inc: Math.round(clamp(num(raw.inc, 5), L.incMin, L.incMax) * 10) / 10,
      def, fleet
    };
  }

  // JSON estable con claves ordenadas, para comparar/hashear.
  function canon(x) {
    const f = o => Array.isArray(o) ? o.map(f)
      : (o && typeof o === 'object') ? Object.keys(o).sort().reduce((r, k) => (r[k] = f(o[k]), r), {}) : o;
    return JSON.stringify(f(x));
  }

  function hashLevel(level) { // FNV-1a 32 bits
    const s = canon(level);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }

  // Lee el flujo por trozos; si la salida supera `max` bytes aborta (anti bomba de descompresión).
  async function pipe(bytes, stream, max) {
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
    const parts = []; let n = 0;
    for (;;) {
      const r = await reader.read();
      if (r.done) break;
      n += r.value.length;
      if (max && n > max) { try { await reader.cancel(); } catch (e) { /* ignore */ } throw new Error('too big'); }
      parts.push(r.value);
    }
    const out = new Uint8Array(n); let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
  function b64u(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(t) {
    let s = t.replace(/-/g, '+').replace(/_/g, '/');
    if (s.length % 4 === 1) throw new Error('b64');
    while (s.length % 4) s += '=';
    const bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function encodeLevel(level) {
    const bytes = new TextEncoder().encode(JSON.stringify(level));
    return CODE_PREFIX + b64u(await pipe(bytes, new CompressionStream('deflate-raw')));
  }

  async function decodeLevel(text) {
    const bad = { ok: false, err: 'bad' };
    const m = typeof text === 'string' && /C2L1\.[A-Za-z0-9_-]+/.exec(text);
    if (!m || m[0].length > LIMITS.maxCode) return bad;
    let raw;
    try {
      const bytes = await pipe(unb64u(m[0].slice(CODE_PREFIX.length)), new DecompressionStream('deflate-raw'), LIMITS.maxJson);
      raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch (e) { return bad; }
    if (!isObj(raw)) return bad;
    if (typeof raw.v === 'number' && raw.v > 1) return { ok: false, err: 'newer' };
    const level = validateLevel(raw);
    return level ? { ok: true, level } : bad;
  }

  const api = { LIMITS, blankLevel, validateLevel, canon, hashLevel, encodeLevel, decodeLevel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.C2_LEVEL = api;
})();
