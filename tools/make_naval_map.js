// Genera maps_naval.js (Atlántico Norte y mar de Noruega, Natural Earth 50m vía world-atlas) para la campaña naval. Uso: npm run navalmap
// Anillos [lon,lat] recortados a BOX y simplificados. s = bando aproximado en 1940-45: f aliado, h Eje u ocupado, n neutral.
const fs = require('fs'), path = require('path'), topo = require('topojson-client');
const atlas = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const BOX = [-46, 36, 46, 81], TOL = .035, MIN_AREA = .02;
const C = {   // nombre en world-atlas: [inglés, español, bando]
  'United Kingdom': ['United Kingdom', 'REINO UNIDO', 'f'], 'Iceland': ['Iceland', 'ISLANDIA', 'f'], 'Faeroe Is.': ['Faroe Is.', 'FEROE', 'f'], 'Ireland': ['Ireland', 'IRLANDA', 'n'],
  'Norway': ['Norway', 'NORUEGA', 'h'], 'France': ['France', 'FRANCIA', 'h'], 'Germany': ['Germany', 'ALEMANIA', 'h'], 'Denmark': ['Denmark', 'DINAMARCA', 'h'], 'Netherlands': ['Netherlands', 'PAÍSES BAJOS', 'h'], 'Belgium': ['Belgium', 'BÉLGICA', 'h'],
  'Sweden': ['Sweden', 'SUECIA', 'n'], 'Spain': ['Spain', 'ESPAÑA', 'n'], 'Portugal': ['Portugal', 'PORTUGAL', 'n'], 'Greenland': ['Greenland', 'GROENLANDIA', 'n'], 'Finland': ['Finland', 'FINLANDIA', 'h'], 'Russia': ['USSR', 'URSS', 'f']
};
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
function clip(ring) {   // Sutherland-Hodgman contra BOX
  let p = ring;
  for (const [ax, lim, sg] of [[0, BOX[0], 1], [0, BOX[2], -1], [1, BOX[1], 1], [1, BOX[3], -1]]) {
    const q = [], inn = a => (a[ax] - lim) * sg >= 0;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = inn(a), ib = inn(b); if (ia) q.push(a); if (ia !== ib) { const t = (lim - a[ax]) / (b[ax] - a[ax]); q.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } }
    p = q; if (!p.length) return p;
  }
  return p;
}
function dp(pts, tol) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, L = dx * dx + dy * dy; let dm = 0, im = -1;
    for (let i = a + 1; i < b; i++) { let t = L ? ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(pts[i][0] - ax - t * dx, pts[i][1] - ay - t * dy); if (d > dm) { dm = d; im = i; } }
    if (im >= 0 && dm > tol) { keep[im] = 1; st.push([a, im], [im, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r2 = n => Math.round(n * 100) / 100, out = [], left = new Set(Object.keys(C));
for (const f of topo.feature(atlas, atlas.objects.countries).features) {
  const d = C[f.properties && f.properties.name]; if (!d) continue; left.delete(f.properties.name);
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const r = polys.map(p => clip(p[0])).filter(p => p.length > 3 && area(p) > MIN_AREA).map(p => dp(p, TOL).map(q => [r2(q[0]), r2(q[1])])).filter(p => p.length > 3);
  const sv = d[0] === 'Norway' ? r.filter(p => p[0][1] > 73.5) : [], rest = r.filter(p => !sv.includes(p));   // Svalbard aparte: no estuvo ocupada como la Noruega continental
  if (rest.length) out.push({ n: d[0], es: d[1], s: d[2], k: 1, r: rest }); if (sv.length) out.push({ n: 'Svalbard', es: 'SVALBARD', s: 'n', k: 1, r: sv });
}
if (left.size) throw new Error('sin geometría: ' + [...left]);
const src = '/* Atlántico Norte (Natural Earth, dominio público, vía world-atlas). Generado por tools/make_naval_map.js — no editar. */\nwindow.C2_HMAPS = window.C2_HMAPS || {};\nwindow.C2_HMAPS.atlantic = ' + JSON.stringify({ id: 'atlantic', real: true, countries: out }) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'maps_naval.js'), src);
console.log('maps_naval.js: ' + (Buffer.byteLength(src) / 1024).toFixed(1) + ' KB');
