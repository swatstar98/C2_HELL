// C2 HELL 1.0.21 reel: Battle of the Atlantic. Real game session captured in Edge at 1080x1920.
// node social/reels-1.0.21/reel.cjs   (run from the repo root)
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const repo = process.cwd(), { chromium } = require(path.join(repo, 'node_modules/playwright')), { serve } = require(path.join(repo, 'tests/lib'));
const out = path.join(repo, 'social/reels-1.0.21', '01-battle-of-the-atlantic.mp4'), raw = fs.mkdtempSync(path.join(os.tmpdir(), 'c2hell-atl-'));

async function scene() {
  const A = window.__C2, wait = ms => new Promise(r => setTimeout(r, ms)), t0 = performance.now(), log = [], at = n => log.push(n + '@' + ((performance.now() - t0) / 1000).toFixed(1));
  const css = document.createElement('style'); css.textContent = `
    #toasts,#hint,#banner{display:none!important}
    #pb{position:fixed;inset:0;z-index:10000;background:#0f1318;display:flex;flex-direction:column;justify-content:center;font-family:'Segoe UI',Roboto,sans-serif;color:#f2f5f8;transition:opacity .25s}
    #pb .in{padding:0 28px;transform:translateY(-40px)}
    #pb .y{font-size:20px;font-weight:600;color:#ffb347;letter-spacing:1px}
    #pb h2{margin:4px 0 0;font-size:42px;line-height:1.08;font-weight:700}
    #pb p{margin:12px 0 0;font-size:20px;line-height:1.4;color:#c3ccd6}
    #pb .ph{width:100%;overflow:hidden;margin:0 0 22px;transform:translateY(-40px)}#pb .ph img{display:block;width:100%;animation:kb 4s linear both}
    @keyframes kb{from{transform:scale(1.02)}to{transform:scale(1.16)}}
    #pb .logo{font-size:64px;font-weight:700}#pb .logo span{color:#6ea8ff}
    #pb .cta{display:inline-block;margin-top:26px;padding:12px 20px;background:#2563c4;border-radius:4px;font-size:20px;font-weight:700}
    #pc{position:fixed;left:16px;right:70px;bottom:33.5%;z-index:9999;pointer-events:none;opacity:0;transition:opacity .2s;font-family:'Segoe UI',Roboto,sans-serif}
    #pc div{display:inline-block;padding:10px 14px;background:#0f1318f5;border:1px solid #ffb347;border-radius:4px}
    #pc b{display:block;font-size:26px;line-height:1.15;color:#fff}#pc span{display:block;margin-top:3px;font-size:18px;line-height:1.3;color:#d5dce4}
    .pt{position:fixed;z-index:9990;border:3px solid #ffb347;border-radius:50%;width:38px;height:38px;pointer-events:none;animation:pt .6s ease-out forwards}
    @keyframes pt{from{transform:translate(-50%,-50%) scale(.4);opacity:1}to{transform:translate(-50%,-50%) scale(1.9);opacity:0}}`;
  document.head.append(css);
  const pb = document.createElement('div'); pb.id = 'pb'; const pc = document.createElement('div'); pc.id = 'pc'; document.body.append(pb, pc);
  const card = h => { pb.innerHTML = h; pb.style.display = 'flex'; pb.style.opacity = 1; }, uncard = async () => { pb.style.opacity = 0; await wait(250); pb.style.display = 'none'; };
  const say = (h, p) => { pc.innerHTML = '<div><b>' + h + '</b>' + (p ? '<span>' + p + '</span>' : '') + '</div>'; pc.style.opacity = 1; at(h); }, hush = () => { pc.style.opacity = 0; };
  const mark = (x, y) => { const q = document.createElement('div'); q.className = 'pt'; q.style.left = x + 'px'; q.style.top = y + 'px'; document.body.append(q); setTimeout(() => q.remove(), 650); };
  const tap = async (sel, ms) => { const e = document.querySelector(sel); if (!e) { log.push('MISSING ' + sel); return; } const r = e.getBoundingClientRect(); mark(r.left + r.width / 2, r.top + r.height / 2); await wait(240); e.click(); await wait(ms); };
  const v = A.view, tapMap = o => { const r = document.querySelector('#c').getBoundingClientRect(); mark(r.left + o.x * v.s + v.ox, r.top + o.y * v.s + v.oy); };
  // cámara: encuadra y sigue a los barcos que importan
  let cam = null, cur = null, camOn = true;
  const clampO = (o, m, w) => m <= w ? (w - m) / 2 : Math.min(0, Math.max(w - m, o));
  (function follow() { if (cam && camOn && A.G) { const p = cam().filter(Boolean); if (p.length) { const x = p.reduce((a, b) => a + b.x, 0) / p.length, y = p.reduce((a, b) => a + b.y, 0) / p.length, span = Math.max(150, ...p.map(q => Math.hypot(q.x - x, q.y - y) * 2.9)), z = Math.min(v.zmax, 3, Math.max(1, v.w / span / v.fit)); cur = cur ? { x: cur.x + (x - cur.x) * .05, y: cur.y + (y - cur.y) * .05, z: cur.z + (z - cur.z) * .05 } : { x, y, z }; v.zoom = cur.z; v.s = v.fit * cur.z; v.ox = clampO(v.w / 2 - cur.x * v.s, 1000 * v.s, v.w); v.oy = v.h / 2 - cur.y * v.s; v.dirty = true; } } requestAnimationFrame(follow); })();
  const skip = (cond, max = 4000) => { const on = A.SND.on; A.SND.on = false; let i = 0; while (i++ < max && !A.G.over && !cond()) A.step(.05); A.SND.on = on; };   // avance rápido entre planos
  const mission = m => { cam = cur = null; A.newGame(1, { mode: 'hist', camp: 'atlantic', m }); A.G.demo = false; document.querySelector('#overlay').classList.add('hidden'); A.startOps(1); A.setSpeed(0); };
  const sink = A.SND.ac.createMediaStreamDestination(); A.SND.sbus.connect(sink); A.SND.mbus.connect(sink);
  // la banda sonora va directa a destination, sin pasar por los buses: se desvía también a la grabación
  const ac = A.SND.ac, link = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { const r = link.call(this, d, ...a); if (d === ac.destination && this !== A.SND.sbus && this !== A.SND.mbus) link.call(this, sink); return r; };
  if (A.SND.trk.g) A.SND.trk.g.connect(sink); log.push('theme ' + A.SND.trk.cur);
  const rec = new MediaRecorder(sink.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }), chunks = []; rec.ondataavailable = e => chunks.push(e.data); rec.start(500);
  const epoch = Date.now() / 1000;

  // 1 · gancho
  card('<div class="ph"><img src="hist/img/atlantic_m05.jpg"></div><div class="in"><div class="y">May 1941</div><h2>Sink the Bismarck.</h2><p>This time, you give the orders.</p></div>'); await wait(2900);
  A.showMenu(); await uncard();
  // 2 · la campaña
  await wait(350); await tap('[data-a=campaigns]', 250); say('New naval campaign', 'Battle of the Atlantic, 1940–1945'); await wait(1500); await tap('[data-a=naval]', 700); say('11 real actions', 'Convoys, U-boats and raiders'); await wait(1900); hush();
  // 3 · caza de submarinos
  mission(4); let G = A.G; const F = () => G.sea.foes, first = () => F().find(f => f.tracked);
  for (const u of G.units) { u.sonar = 'act'; u.roe = 'free'; }
  skip(() => first()); const prey = first(), hunt = G.units.filter(u => u.def.id === 'dd');
  skip(() => { for (const u of hunt) if (u.order !== 'attack') A.NV.attack(u, prey); return Math.min(...hunt.map(u => Math.hypot(u.x - prey.x, u.y - prey.y))) < 120; });
  cam = () => [hunt[0], prey]; await wait(60); A.select({ kind: 'unit', ref: hunt[0] }); say('Hunt the U-boats', 'Track them on sonar'); await wait(900);
  tapMap(prey); A.NV.attack(hunt[0], prey); await wait(350); document.querySelector('#panel').classList.add('hidden'); A.G.sel = null; A.setSpeed(2);
  let s = performance.now(), sunk = 0; while (performance.now() - s < 8500) { await wait(60); if (!sunk && !F().includes(prey)) { sunk = performance.now(); say(prey.name + ' sunk', 'Depth charges away. Target destroyed.'); } if (sunk && performance.now() - sunk > 1900) break; for (const u of hunt) if (F().includes(prey) && prey.tracked && u.order !== 'attack') A.NV.attack(u, prey); }
  log.push({ prey: prey.name, sunk: !!sunk }); hush();
  // 4 · Bismarck
  mission(5); G = A.G; let B = null; skip(() => (B = F().find(f => /Bismarck/.test(f.name) && f.tracked))); const orders = () => { for (const u of G.units) { u.roe = 'free'; if (B.hp > 0 && B.tracked && u.order !== 'attack') A.NV.attack(u, B); } };
  const planes = () => G.air.filter(a => a.type === 'ah64'); orders();
  cam = () => [B, planes().find(a => a.state === 'out') || G.units[0]]; await wait(60); say('Launch the Swordfish', 'Torpedo bombers against the Bismarck'); A.setSpeed(2);
  for (const a of planes().slice(0, 4)) { A.launchMission(a, { kind: 'sea', foe: B }); await wait(260); tapMap(B); }
  s = performance.now(); const hp0 = B.hp; while (performance.now() - s < 1500 && !G.over) { await wait(60); orders(); }
  A.setSpeed(0); const near = () => planes().filter(a => a.state === 'out' && a.bombs > 0 && Math.hypot(a.x - B.x, a.y - B.y) < 75);
  skip(() => { orders(); return near().length; }, 900); cur = null; cam = () => [B, near()[0]]; A.setSpeed(1); s = performance.now(); while (performance.now() - s < 3600 && !G.over) { await wait(60); orders(); }
  log.push({ air: Math.round(hp0 - B.hp) }); A.setSpeed(0);
  skip(() => { orders(); return B.hp / B.maxhp < .1 && B.tracked; });
  cur = null; cam = () => [B, ...G.units.filter(u => u.hp > 0 && Math.hypot(u.x - B.x, u.y - B.y) < 330)]; say('Then bring up the battleships', 'King George V and Rodney open fire'); A.setSpeed(3);
  s = performance.now(); while (performance.now() - s < 9000 && B.hp > 0 && !G.over) { await wait(40); orders(); if (performance.now() - s > 5000) A.setSpeed(4); }
  log.push({ bismarck: Math.round(B.hp), over: G.over }); if (B.hp <= 0) say('Bismarck sunk', 'Mission complete'); await wait(2300); hush();
  // 5 · cierre
  camOn = false; card('<div class="in"><div class="logo">C2<span>HELL</span></div><h2 style="font-size:34px;margin-top:18px">Battle of the Atlantic</h2><p>11 naval missions. Free, with no ads and no purchases.</p><div class="cta">Coming soon to Google Play</div></div>'); at('outro'); await wait(3600);
  const seconds = (performance.now() - t0) / 1000, len = Date.now() / 1000 - epoch, done = new Promise(r => rec.onstop = r); rec.stop(); await done;
  const b = new Uint8Array(await new Blob(chunks).arrayBuffer()); let q = ''; for (let k = 0; k < b.length; k += 8192) q += String.fromCharCode(...b.subarray(k, k + 8192));
  return { audio: btoa(q), epoch, len, seconds, log };
}

(async () => {
  const srv = await serve(), br = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  try {
    const p = await (await br.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true })).newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.goto(srv.url + 'index.html?lang=en&unlock&nointro'); await p.waitForFunction(() => window.__C2);
    await p.evaluate(() => { const A = __C2; Object.assign(A.SET, { tutDone: true, navalOffer: true, ap: false, music: true }); A.SND.init(); });
    await p.waitForFunction(() => __C2.SND.smp && (__C2.SND.smp.ready || __C2.SND.smp.failed)); await p.waitForTimeout(1200);
    const cdp = await p.context().newCDPSession(p), frames = [];
    cdp.on('Page.screencastFrame', f => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); const n = path.join(raw, String(frames.length).padStart(5, '0') + '.jpg'); fs.writeFileSync(n, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, n]); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920 });
    const r = await p.evaluate(scene); await cdp.send('Page.stopScreencast');
    const F = frames.filter((f, i) => !frames[i + 1] || frames[i + 1][0] > r.epoch).filter(f => f[0] < r.epoch + r.len);
    const list = F.map(([t, n], i) => `file '${n.replace(/\\/g, '/')}'\nduration ${Math.max(.001, (F[i + 1] ? F[i + 1][0] : r.epoch + r.len) - Math.max(t, r.epoch)).toFixed(4)}`).join('\n'); fs.writeFileSync(path.join(raw, 'list.txt'), list); fs.writeFileSync(path.join(raw, 'a.webm'), Buffer.from(r.audio, 'base64'));
    console.log('frames', F.length, 'fps', (F.length / r.len).toFixed(1), 'len', r.len.toFixed(1), JSON.stringify(r.log), 'errors', errors);
    const e = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(raw, 'list.txt'), '-i', path.join(raw, 'a.webm'), '-filter_complex', `[0:v]fps=30,scale=1080:1920:flags=lanczos,format=yuv420p[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=9,afade=t=in:d=0.3,afade=t=out:st=${(r.len - 1.2).toFixed(2)}:d=1.2[a]`, '-map', '[v]', '-map', '[a]', '-t', r.len.toFixed(2), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], { stdio: 'inherit' });
    if (e.status) throw new Error('ffmpeg ' + e.status);
  } finally { await br.close(); srv.close(); fs.rmSync(raw, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
