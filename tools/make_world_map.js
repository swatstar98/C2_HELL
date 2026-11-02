// Genera maps_world.js (todo el mundo, Natural Earth 50m vía world-atlas) para el editor de niveles. Uso: npm run world
// Anillos [lon,lat] con 2 decimales, simplificados (Douglas-Peucker); sin nombres. Los ids de país son ISO 3166-1 numérico y NO deben cambiar jamás.
const fs = require('fs'), path = require('path');
const topo = require('topojson-client');
const atlas = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const OUT = path.join(__dirname, '..', 'maps_world.js'), MAX = 800 * 1024, MIN_AREA = 0.01;

const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
function dp(pts, tol) {   // Douglas-Peucker iterativo
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let dm = 0, im = -1;
    const [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      let t = L ? ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const ex = pts[i][0] - (ax + t * dx), ey = pts[i][1] - (ay + t * dy), d = Math.sqrt(ex * ex + ey * ey);
      if (d > dm) { dm = d; im = i; }
    }
    if (im >= 0 && dm > tol) { keep[im] = 1; st.push([a, im], [im, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r2 = n => Math.round(n * 100) / 100;
function build(tol) {
  const fc = topo.feature(atlas, atlas.objects.countries), used = new Set(), out = [];
  for (const f of fc.features) {
    let id = f.id != null && f.id !== '' ? String(f.id).padStart(3, '0') : 'x-' + slug(f.properties && f.properties.name);
    if (used.has(id)) id = 'x-' + slug(f.properties && f.properties.name);   // id numérico repetido (036 Australia / Ashmore y Cartier): el segundo usa el esquema por nombre
    if (used.has(id)) throw new Error('id duplicado: ' + id);
    used.add(id);
    const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates, rings = [];
    for (const poly of polys) for (const ring of poly.slice(0, 1)) {   // solo el contorno exterior (como maps.js)
      if (area(ring) < MIN_AREA) continue;
      const s = dp(ring, tol).map(p => [r2(p[0]), r2(p[1])]);
      if (s.length >= 4) rings.push(s);
    }
    if (!rings.length) {   // país diminuto: conserva su anillo mayor para que no desaparezca
      const big = polys.map(p => p[0]).sort((a, b) => area(b) - area(a))[0];
      for (let t = tol; t >= 0 && !rings.length; t = t > 0.0005 ? t / 2 : -1) { const s = dp(big, t).map(p => [r2(p[0]), r2(p[1])]); if (s.length >= 4) rings.push(s); }
      if (!rings.length) rings.push(big.map(p => [r2(p[0]), r2(p[1])]));
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const r of rings) for (const p of r) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    out.push({ id, b: [x0, y0, x1, y1], r: rings });
  }
  return out;
}
let tol = 0.03, src;
for (;;) {
  src = 'window.C2_WORLD=' + JSON.stringify({ v: 1, c: build(tol) }) + ';\n';
  if (Buffer.byteLength(src) <= MAX) break;
  tol = Math.round((tol + 0.01) * 100) / 100;
}
fs.writeFileSync(OUT, src);
console.log('maps_world.js: tolerancia ' + tol + '°, ' + (Buffer.byteLength(src) / 1024).toFixed(1) + ' KB');
