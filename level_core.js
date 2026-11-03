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
  const CODE_PREFIX = 'C2L1.';
  const SIDE_ID = /^([0-9]{3}|x-[a-z0-9-]+)$/;

  const num = (x, d) => (typeof x === 'number' && isFinite(x)) ? x : d;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const int = (x, lo, hi, d) => clamp(Math.round(num(x, d)), lo, hi);
  const r2 = x => Math.round(x * 100) / 100;
  const bad = c => c < 32 || (c >= 127 && c <= 159) || c === 8232 || c === 8233;
  // Saltos de línea y tabuladores pasan a un espacio; se corta por puntos de código (nunca medio emoji) y DESPUÉS se recorta:
  // así validateLevel(validateLevel(x)) === validateLevel(x) y lo guardado tiene el mismo hash que lo que se juega.
  const str = (x, max) => Array.from((typeof x === 'string' ? x : '').replace(/[\r\n\t]+/g, ' ')).filter(ch => !bad(ch.charCodeAt(0))).slice(0, max).join('').trim();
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

  // Flujo deflate-raw nativo, o null si el navegador no lo tiene (WebView antiguo): compartir/importar no es posible ahí.
  function zip(inflate) {
    const C = inflate ? (typeof DecompressionStream !== 'undefined' ? DecompressionStream : null) : (typeof CompressionStream !== 'undefined' ? CompressionStream : null);
    if (!C) return null;
    try { return new C('deflate-raw'); } catch (e) { return null; }
  }
  const unsupported = () => Object.assign(new Error('unsupported'), { err: 'unsupported' });

  // Rechaza con un Error con err === 'unsupported' si no hay deflate-raw.
  async function encodeLevel(level) {
    const z = zip(false);
    if (!z) throw unsupported();
    const bytes = new TextEncoder().encode(JSON.stringify(level));
    return CODE_PREFIX + b64u(await pipe(bytes, z));
  }

  // { ok:true, level } | { ok:false, err:'bad'|'newer'|'unsupported' }
  async function decodeLevel(text) {
    const bad = { ok: false, err: 'bad' };
    const m = typeof text === 'string' && /C2L(\d+)\.[A-Za-z0-9_-]+/.exec(text);
    if (!m) return bad;
    if (+m[1] > 1) return { ok: false, err: 'newer' };   // código de una versión más nueva: se sabe sin descomprimir
    if (m[1] !== '1' || m[0].length > LIMITS.maxCode) return bad;
    const z = zip(true);
    if (!z) return { ok: false, err: 'unsupported' };
    let raw;
    try {
      const bytes = await pipe(unb64u(m[0].slice(CODE_PREFIX.length)), z, LIMITS.maxJson);
      raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch (e) { return bad; }
    if (!isObj(raw)) return bad;
    if (typeof raw.v === 'number' && raw.v > 1) return { ok: false, err: 'newer' };
    const level = validateLevel(raw);
    return level ? { ok: true, level } : bad;
  }

  // ---- Teatro (mapa) a partir del mundo generado ----
  const REF_H = 1500;   // alto de mapa de referencia (unidades de juego) para el encuadre; computeH() del juego da 1100..1800
  // Alto mínimo de mapa (computeH() nunca baja de aquí): el encuadre a MIN_H cabe dentro del de cualquier alto permitido,
  // así que lo que está dentro a MIN_H lo ve todo dispositivo. El editor exige que bases, rampas, bandos y mar estén ahí.
  const MIN_H = 1100;
  const LAT_MAX = 72;   // el encuadre nunca pasa de ±72° de latitud

  // Semialtura en grados de latitud del encuadre: (H/2)/ky, con ky = kx/cos(lat), kx = 1000/span.
  const halfLat = (lat, span, H) => (H / 2) * Math.cos(lat * Math.PI / 180) * span / 1000;

  // Acota [lat, lon, span]: span 3..14, bordes superior/inferior dentro de ±72 y laterales dentro de ±180.
  function clampView(v) {
    const span = clamp(num(v && v[2], 10), LIMITS.spanMin, LIMITS.spanMax);
    let lat = clamp(num(v && v[0], 40), -LAT_MAX, LAT_MAX);
    for (let i = 0; i < 4; i++) { // la semialtura depende de la latitud: converge en pocas vueltas
      const h = halfLat(lat, span, REF_H);
      lat = clamp(lat, -LAT_MAX + h, LAT_MAX - h);
    }
    const lon = clamp(num(v && v[1], 0), -180 + span / 2, 180 - span / 2);
    return [r2(lat), r2(lon), span];
  }

  function ringArea(r) {
    let a = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
    return Math.abs(a) / 2;
  }

  // Misma prueba de rayo que inPoly de game.js (se duplica: esto corre también en Node).
  function inPoly(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  // Anillo con las longitudes desenrolladas (sin saltos de más de 180°: cruza el antimeridiano de forma continua),
  // o el propio anillo si no cruza. Se cachea por anillo.
  const UNW = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function unwrapRing(r) {
    let u = UNW && UNW.get(r);
    if (u) return u;
    u = r;
    for (let i = 1; i < r.length; i++) if (Math.abs(r[i][0] - r[i - 1][0]) > 180) { u = null; break; }
    if (!u) {
      u = []; let off = 0, pl = null;
      for (const q of r) {
        if (pl !== null) { const d = q[0] + off - pl; if (d > 180) off -= 360; else if (d < -180) off += 360; }
        pl = q[0] + off; u.push([pl, q[1]]);
      }
    }
    if (UNW) UNW.set(r, u);
    return u;
  }
  // [minLon, maxLon] de un anillo (cacheado).
  const EXT = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function lonExt(r) {
    let e = EXT && EXT.get(r);
    if (e) return e;
    e = [Infinity, -Infinity];
    for (const p of r) { if (p[0] < e[0]) e[0] = p[0]; if (p[0] > e[1]) e[1] = p[0]; }
    if (EXT) EXT.set(r, e);
    return e;
  }
  // inPoly que respeta el antimeridiano: un anillo que asoma más allá de ±180 (desenrollado o desplazado 360°)
  // se prueba también con lon ± 360.
  function ringHas(r, lon, lat) {
    const u = unwrapRing(r);
    if (inPoly(u, lon, lat)) return true;
    const e = lonExt(u);
    return (e[1] > 180 && inPoly(u, lon + 360, lat)) || (e[0] < -180 && inPoly(u, lon - 360, lat));
  }
  // Anillos del teatro: desenrollados (sin aristas de más de 180°, que el juego pintaría de lado a lado y que romperían
  // su onLand por paridad) y desplazados k·360° para quedar lo más cerca posible de lonC; si la copia a ±360° también
  // cae en el encuadre ampliado [f0, f1], se añade (p. ej. Chukotka vista desde Alaska).
  function theaterRings(rings, lonC, f0, f1) {
    const out = [];
    const shift = (u, d) => d ? u.map(p => [p[0] + d, p[1]]) : u;
    for (const r of rings) {
      const u = unwrapRing(r), e = lonExt(u), k = Math.round((lonC - (e[0] + e[1]) / 2) / 360);
      out.push(shift(u, k * 360));
      for (const j of [k - 1, k + 1]) if (e[1] + j * 360 >= f0 && e[0] + j * 360 <= f1) out.push(shift(u, j * 360));
    }
    return out;
  }

  // Objeto que acepta loadTheater() del juego. `H` (alto del mapa) solo sirve para decidir qué países
  // se recortan; la proyección del juego no depende de él. Si falta se usa REF_H.
  // Cada país lleva además `b` (bbox) y `ar` (área) para pointSide; el juego los ignora.
  function worldTheater(level, world, H) {
    const view = clampView(level.view), latC = view[0], lonC = view[1], span = view[2];
    const hh = num(H, REF_H) > 0 ? num(H, REF_H) : REF_H;
    const kx = 1000 / span, ky = kx / Math.cos(latC * Math.PI / 180);
    // encuadre ampliado un 50 % por cada lado
    const dLon = span / 2 * 2, dLat = halfLat(latC, span, hh) * 2;
    const f = [lonC - dLon, latC - dLat, lonC + dLon, latC + dLat];
    const sides = level.sides || {};
    const countries = [];
    for (const c of (world && world.c) || []) {
      const b = c.b;
      if (!b || b[2] < f[0] || b[0] > f[2] || b[3] < f[1] || b[1] > f[3]) continue;
      let ar = 0;
      for (const r of c.r) ar += ringArea(unwrapRing(r));
      countries.push({ n: c.id, es: '', s: sides[c.id] || 'n', r: theaterRings(c.r, lonC, f[0], f[2]), b, ar });
    }
    return {
      id: 'user', real: false, latC, lonC, lonSpan: span, kx, ky, countries,
      assets: (level.as || []).map((a, i) => ({ id: 'a' + i, name: 'ue.as.' + a[0], type: a[0], lat: a[1], lon: a[2], owner: null })),
      sites: []
    };
  }

  // 'f' | 'h' | 'n' del país más pequeño que contiene el punto (los enclaves ganan), o null si es agua.
  function pointSide(T, lat, lon) {
    let best = null;
    for (const c of T.countries) {
      if (c.b && (lon < c.b[0] || lon > c.b[2] || lat < c.b[1] || lat > c.b[3])) continue;
      if (best && c.ar >= best.ar) continue;
      for (const r of c.r) if (ringHas(r, lon, lat)) { best = c; break; }
    }
    return best ? best.s : null;
  }

  // Id del país más pequeño que contiene el punto (mismo criterio que pointSide: los enclaves se pueden tocar), o null si es agua.
  // Acepta el mundo ({c:[{id,b,r}]}) o un teatro de worldTheater ({countries:[{n,b,r,ar}]}).
  const AREA = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  const areaOf = c => {
    if (typeof c.ar === 'number') return c.ar;
    let a = AREA && AREA.get(c);
    if (a === undefined) { a = 0; for (const r of c.r) a += ringArea(unwrapRing(r)); if (AREA) AREA.set(c, a); }
    return a;
  };
  function countryAt(src, lat, lon) {
    let best = null, bestA = 0;
    for (const c of (src && (src.c || src.countries)) || []) {
      if (c.b && (lon < c.b[0] || lon > c.b[2] || lat < c.b[1] || lat > c.b[3])) continue;
      const a = areaOf(c);
      if (best && a >= bestA) continue;
      for (const r of c.r) if (ringHas(r, lon, lat)) { best = c; bestA = a; break; }
    }
    return best ? (best.id !== undefined ? best.id : best.n) : null;
  }

  // Encuadre exacto de la vista (ya acotada) como [minLon, minLat, maxLon, maxLat] para un mapa de alto H.
  function frameBox(view, H) {
    const v = clampView(view), hh = num(H, REF_H) > 0 ? num(H, REF_H) : REF_H, hl = halfLat(v[0], v[2], hh);
    return [v[1] - v[2] / 2, v[0] - hl, v[1] + v[2] / 2, v[0] + hl];
  }

  // Cuántos países propios ('f') y hostiles ('h') asoman dentro del encuadre: algún vértice dentro,
  // o el país cubre algún punto de una rejilla 9×9 (un país mayor que el encuadre no tiene vértices dentro).
  function sidesInFrame(level, world, H) {
    const f = frameBox(level.view, H), sides = level.sides || {}, out = { f: 0, h: 0 }, ids = new Set();
    const byId = {};
    for (const c of (world && world.c) || []) byId[c.id] = c;
    for (const id in sides) {
      const c = byId[id], s = sides[id];
      if (!c || (s !== 'f' && s !== 'h') || !c.b || c.b[2] < f[0] || c.b[0] > f[2] || c.b[3] < f[1] || c.b[1] > f[3]) continue;
      if (c.r.some(r => r.some(p => p[0] >= f[0] && p[0] <= f[2] && p[1] >= f[1] && p[1] <= f[3]))) { out[s]++; ids.add(id); }
    }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const id = countryAt(world, f[1] + (f[3] - f[1]) * (i + 0.5) / 9, f[0] + (f[2] - f[0]) * (j + 0.5) / 9);
      if (id !== null && !ids.has(id) && (sides[id] === 'f' || sides[id] === 'h')) { out[sides[id]]++; ids.add(id); }
    }
    return out;
  }

  // Tierra con al menos una de 8 sondas a 0,15° en agua.
  function isCoast(T, lat, lon) {
    if (pointSide(T, lat, lon) === null) return false;
    const d = 0.15;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      if (pointSide(T, lat + Math.sin(a) * d, lon + Math.cos(a) * d) === null) return true;
    }
    return false;
  }

  // ¿Hay agua en alguna celda de una rejilla 12×12 sobre el encuadre seguro (alto MIN_H: el mar que ve todo dispositivo)?
  function hasWater(T) {
    const hl = halfLat(T.latC, T.lonSpan, MIN_H), hw = T.lonSpan / 2;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const lat = T.latC - hl + (2 * hl) * (i + 0.5) / 12, lon = T.lonC - hw + (2 * hw) * (j + 0.5) / 12;
      if (pointSide(T, lat, lon) === null) return true;
    }
    return false;
  }

  // ---- Almacenamiento local (c2hell.levels) ----
  const STORE_KEY = 'c2hell.levels', STORE_MAX = 100;

  function makeStore(storage) {
    if (storage === undefined) {
      try { storage = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { storage = null; }
    }
    let mem = []; // sin almacenamiento: vacío y sin persistir entre instancias
    const clone = o => JSON.parse(JSON.stringify(o));
    const newKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

    // Si hay datos que no se pueden leer como almacén v1 (corruptos, o de una versión más nueva del juego tras volver a una
    // anterior), el almacén queda en solo lectura: la lista sale vacía y nada se escribe encima (no se pierden niveles).
    let ro = false;
    function load() {
      ro = false;
      if (!storage) return mem.slice();
      try {
        const raw = storage.getItem(STORE_KEY);
        if (!raw) return [];
        const o = JSON.parse(raw);
        if (!o || o.v !== 1 || !Array.isArray(o.recs)) { ro = true; return []; }
        return o.recs.filter(r => r && typeof r.key === 'string' && r.level && (r.origin === 'mine' || r.origin === 'recv'));
      } catch (e) { ro = true; return []; }
    }
    function save(recs) {   // llamar siempre justo después de load(), que decide `ro`
      if (ro) return false;
      if (!storage) { mem = recs; return true; }
      try { storage.setItem(STORE_KEY, JSON.stringify({ v: 1, recs })); return true; } catch (e) { return false; }
    }
    function put(rec) {
      if (!rec || typeof rec.key !== 'string') return false;
      const recs = load(), i = recs.findIndex(r => r.key === rec.key);
      if (i < 0 && recs.length >= STORE_MAX) return false;
      const r = clone(rec);
      r.updated = Date.now();
      if (i < 0) recs.unshift(r); else recs[i] = r;
      return save(recs);
    }
    function get(key) {
      const r = load().find(x => x.key === key);
      return r ? clone(r) : null;
    }
    function list() {
      const recs = load().sort((a, b) => (b.updated || 0) - (a.updated || 0));
      return { mine: recs.filter(r => r.origin === 'mine'), recv: recs.filter(r => r.origin === 'recv') };
    }
    function remove(key) { return save(load().filter(r => r.key !== key)); }
    function fresh(origin, level) {
      return { key: newKey(), origin, level: clone(level), wonHash: null, best: null, updated: Date.now() };
    }
    function duplicate(key) {
      const src = get(key);
      if (!src) return null;
      const r = fresh('mine', src.level);
      return put(r) ? r : null;
    }
    function importLevel(level) {
      const h = hashLevel(level), ex = load().find(r => r.origin === 'recv' && hashLevel(r.level) === h);
      if (ex) return clone(ex);
      const r = fresh('recv', level);
      return put(r) ? r : null;
    }
    function editCopy(key, nick) {
      const src = get(key);
      if (!src) return null;
      const r = fresh('mine', src.level);
      r.level.basedOn = src.level.author || '';
      r.level.author = nick || '';
      return put(r) ? r : null;
    }
    function markWon(key) {
      const r = get(key);
      if (!r) return false;
      r.wonHash = hashLevel(r.level);
      return put(r);
    }
    function canShare(rec) {
      return !!rec && (rec.origin === 'recv' || (rec.wonHash != null && rec.wonHash === hashLevel(rec.level)));
    }
    function recordBest(key, b) {
      const r = get(key);
      if (!r || !b) return false;
      const o = r.best;
      if (!o || (b.win && !o.win) || (!!b.win === !!o.win && b.score > o.score)) {
        r.best = { win: !!b.win, score: b.score, t: b.t };
        return put(r);
      }
      return true;
    }
    return { list, get, put, remove, duplicate, importLevel, editCopy, markWon, canShare, recordBest };
  }

  const api = { LIMITS, DEFS, FLEET, MIN_H, blankLevel, validateLevel, canon, hashLevel, encodeLevel, decodeLevel, clampView, worldTheater, pointSide, countryAt, frameBox, sidesInFrame, unwrapRing, isCoast, hasWater, makeStore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.C2_LEVEL = api;
})();
