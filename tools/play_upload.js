// Sube el AAB a Google Play (API de publicación) sin claves: gcloud suplanta a la cuenta de servicio con un token de 1 h.
//   node tools/play_upload.js check                   → comprueba el acceso y lista las pistas (no cambia nada)
//   node tools/play_upload.js upload                  → sube dist/C2HELL-release.aab a la pista internal
//   node tools/play_upload.js promote --from internal --to alpha → pasa la versión de una pista a otra sin volver a subirla
//   node tools/play_upload.js upload --track alpha --status draft --notes-es "…" --notes-en "…"
// Requisitos (una vez): Google Cloud CLI con `gcloud auth login`, permiso roles/iam.serviceAccountTokenCreator sobre la
// cuenta de servicio, y esa cuenta invitada en Play Console con permisos de publicación. Ver README_DELIVERY.md.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const SA = process.env.PLAY_SA || 'play-publisher@project-2ea40273-b38a-43ff-965.iam.gserviceaccount.com';
const PKG = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8')).appId;
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PKG;
const die = m => { console.error('\n✖ ' + m + '\n'); process.exit(1); };
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

function token() {
  const r = cp.spawnSync('gcloud auth print-access-token --impersonate-service-account=' + SA + ' --scopes=https://www.googleapis.com/auth/androidpublisher --verbosity=error', { encoding: 'utf8', shell: true });
  const t = (r.stdout || '').trim();
  if (r.status !== 0 || t.length < 50) die('gcloud no dio un token para ' + SA + '.\n' + (r.stderr || '').trim() + '\n¿Has hecho `gcloud auth login`? ¿Está instalado Google Cloud CLI?');
  return t;
}
const TOK = token();
async function call(method, url, body, type) {
  const res = await fetch(url, { method, headers: { Authorization: 'Bearer ' + TOK, ...(body ? { 'Content-Type': type || 'application/json' } : {}) }, body: body && !type ? JSON.stringify(body) : body });
  const txt = await res.text(); let j; try { j = txt ? JSON.parse(txt) : {}; } catch (e) { j = { raw: txt }; }
  if (!res.ok) { const e = new Error((j.error && j.error.message) || txt || res.statusText); e.status = res.status; throw e; }
  return j;
}
const hint = e => e.status === 403 || e.status === 401
  ? e.message + '\n→ Google Play aún no reconoce a ' + SA + '. Revisa la invitación en Play Console (Usuarios y permisos, con acceso a la app). Puede tardar hasta 24 h en activarse.'
  : e.message;

async function check() {
  const ed = await call('POST', API + '/edits');
  try {
    const { tracks = [] } = await call('GET', API + '/edits/' + ed.id + '/tracks');
    console.log('✔ Acceso a ' + PKG + ' como ' + SA);
    for (const t of tracks) for (const r of t.releases || [{}]) console.log('  ' + t.track.padEnd(12) + (r.name || '—').padEnd(24) + (r.status || '').padEnd(12) + (r.versionCodes || []).join(','));
  } finally { await call('DELETE', API + '/edits/' + ed.id).catch(() => { /* la edición caduca sola */ }); }
}

async function upload() {
  const aab = path.join(root, 'dist/C2HELL-release.aab'); if (!fs.existsSync(aab)) die('No existe ' + aab + '. Genera antes el AAB: npm run aab');
  const V = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')), name = V.major + '.' + V.minor + '.' + V.patch + ' (' + V.build + ')';
  const track = arg('track', 'internal'), notes = [['es-ES', arg('notes-es')], ['en-US', arg('notes-en')]].filter(n => n[1]).map(([language, text]) => ({ language, text }));
  console.log('AAB ' + (fs.statSync(aab).size / 1048576).toFixed(1) + ' MB · ' + name + ' → pista ' + track);
  const ed = await call('POST', API + '/edits');
  try {
    const b = await call('POST', API.replace('/androidpublisher/v3/', '/upload/androidpublisher/v3/') + '/edits/' + ed.id + '/bundles?uploadType=media', fs.readFileSync(aab), 'application/octet-stream');
    console.log('  subido: versionCode ' + b.versionCode);
    const put = status => call('PUT', API + '/edits/' + ed.id + '/tracks/' + track, { track, releases: [{ name, versionCodes: [String(b.versionCode)], status, ...(notes.length ? { releaseNotes: notes } : {}) }] });
    let status = arg('status', 'completed');
    await put(status);
    try { await call('POST', API + '/edits/' + ed.id + ':commit'); }
    catch (e) {
      if (status === 'draft' || !/draft/i.test(e.message)) throw e;
      console.log('  la app aún es un borrador en Play: la versión se crea como borrador (publícala a mano en Play Console)');
      status = 'draft'; await put(status); await call('POST', API + '/edits/' + ed.id + ':commit');
    }
    console.log('✔ ' + name + ' en la pista ' + track + ' (' + status + ')');
  } catch (e) { await call('DELETE', API + '/edits/' + ed.id).catch(() => { /* idem */ }); throw e; }
}

async function promote() {   // copia la versión de una pista a otra (mismo AAB, mismas notas): no se vuelve a subir nada
  const from = arg('from', 'internal'), to = arg('to', 'alpha');
  const ed = await call('POST', API + '/edits');
  try {
    const src = await call('GET', API + '/edits/' + ed.id + '/tracks/' + from), r = (src.releases || []).find(x => x.status === 'completed') || (src.releases || [])[0];
    if (!r || !(r.versionCodes || []).length) throw new Error('La pista ' + from + ' no tiene ninguna versión que promover.');
    const rel = { name: r.name, versionCodes: r.versionCodes, status: arg('status', 'completed'), ...(r.releaseNotes ? { releaseNotes: r.releaseNotes } : {}) };
    console.log(r.name + ' (' + r.versionCodes.join(',') + ') · ' + from + ' → ' + to);
    await call('PUT', API + '/edits/' + ed.id + '/tracks/' + to, { track: to, releases: [rel] });
    await call('POST', API + '/edits/' + ed.id + ':commit');
    console.log('✔ ' + r.name + ' en la pista ' + to + ' (' + rel.status + ')');
  } catch (e) { await call('DELETE', API + '/edits/' + ed.id).catch(() => { /* idem */ }); throw e; }
}

const cmd = process.argv[2];
(cmd === 'check' ? check() : cmd === 'upload' ? upload() : cmd === 'promote' ? promote() : Promise.reject(new Error('Uso: node tools/play_upload.js check | upload [--track internal] [--status completed|draft] [--notes-es …] [--notes-en …] | promote [--from internal] [--to alpha] [--status completed|draft]')))
  .catch(e => die(hint(e)));
