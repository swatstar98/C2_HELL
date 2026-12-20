// C2 HELL 1.0.18 reels: real game sessions captured in Edge, 1080x1920, ~30 s each.
// node reels.cjs [1,2,...]   (run from the repo root)
const fs = require('node:fs'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process');
const repo = process.cwd();
const { chromium } = require(path.join(repo, 'node_modules/playwright'));
const { serve } = require(path.join(repo, 'tests/lib'));
const out = path.join(repo, 'social/reels-1.0.18'), raw = path.join(require('node:os').tmpdir(), 'c2hell-reels-raw');
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(raw, { recursive: true });
const FF = 'C:/Users/Rober/AppData/Local/Microsoft/WinGet/Links/';
const ff = args => new Promise((res, rej) => { const r = spawn(FF + 'ffmpeg.exe', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' }); r.on('exit', c => c ? rej(new Error('ffmpeg ' + c)) : res()); });

const REELS = [
  { file: '01-now-free', kind: 'free' },
  { file: '02-inchon-1950', kind: 'brief', m: 5, head: 'INCHON · 1950', line: 'Real photos in every Korea briefing.' },
  { file: '03-hungnam-evacuation', kind: 'brief', m: 12, head: 'HUNGNAM · 1950', line: 'Get 100,000 people out by sea.' },
  { file: '04-mig-alley', kind: 'brief', m: 17, head: 'MIG ALLEY · 1951', line: 'The first jet ace in history.' },
  { file: '05-new-look', kind: 'look' },
  { file: '06-war-archive', kind: 'archive' },
  { file: '07-level-editor', kind: 'editor' }
];
const pick = process.argv[2] ? process.argv[2].split(',').map(n => REELS[+n - 1]) : REELS;

async function scene(R) {
  const A = window.__C2, wait = ms => new Promise(r => setTimeout(r, ms)), t0 = performance.now(), log = [];
  const css = document.createElement('style'); css.textContent = `
    #pb{position:fixed;inset:0;z-index:10000;background:#111418;display:flex;align-items:center;justify-content:center;flex-direction:column;font-family:Inter,system-ui,sans-serif;color:#f6f7f9;transition:opacity .3s}
    #pb .logo{font:700 84px/1 Consolas,monospace;letter-spacing:6px}#pb .logo span{color:#e76a6e}
    #pb .ptag{margin-top:26px;font-size:30px;font-weight:700;letter-spacing:3px;text-align:center;padding:0 40px}
    #pb .sub{margin-top:16px;font-size:19px;color:#abb3bf;letter-spacing:1.5px;text-align:center;padding:0 50px;line-height:1.45}
    #pb .cta{margin-top:34px;padding:14px 26px;background:#2d72d2;border-radius:3px;font-size:20px;font-weight:700;letter-spacing:2px}
    #pc{position:fixed;left:36px;right:84px;z-index:9999;pointer-events:none;transition:opacity .25s;font-family:Inter,system-ui,sans-serif}
    #pc b{display:inline-block;padding:9px 14px;background:#111418f0;border-left:4px solid #4c90f0;color:#f6f7f9;font-size:26px;letter-spacing:2px;box-shadow:0 4px 18px #000a}
    #pc p{margin:8px 0 0;display:inline-block;padding:8px 12px;background:#111418e6;color:#dfe3e8;font-size:19px;font-weight:600;line-height:1.35}
    .pt{position:fixed;z-index:9990;border:3px solid #4c90f0;border-radius:50%;width:34px;height:34px;pointer-events:none;animation:pt .55s ease-out forwards}
    @keyframes pt{from{transform:translate(-50%,-50%) scale(.5);opacity:1}to{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
    #hint{display:none!important}`;
  document.head.append(css);
  const pb = document.createElement('div'); pb.id = 'pb'; document.body.append(pb);
  const pc = document.createElement('div'); pc.id = 'pc'; pc.style.opacity = 0; pc.innerHTML = '<b></b><br><p></p>'; document.body.append(pc);
  const card = (tag, sub, cta) => { pb.innerHTML = '<div class="logo">C2<span>HELL</span></div><div class="ptag">' + tag + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + (cta ? '<div class="cta">' + cta + '</div>' : ''); pb.style.display = 'flex'; requestAnimationFrame(() => pb.style.opacity = 1); };
  const uncard = async () => { pb.style.opacity = 0; await wait(300); pb.style.display = 'none'; };
  const say = (h, p, where) => { pc.querySelector('b').textContent = h; const q = pc.querySelector('p'); q.textContent = p || ''; q.style.display = p ? '' : 'none'; pc.style.top = where === 'mid' ? '58%' : where === 'low' ? '66%' : where === 'foot' ? '84.5%' : '9%'; pc.style.opacity = 1; };
  const hush = () => { pc.style.opacity = 0; };
  const mark = (x, y) => { const q = document.createElement('div'); q.className = 'pt'; q.style.left = x + 'px'; q.style.top = y + 'px'; document.body.append(q); setTimeout(() => q.remove(), 650); };
  const tapEl = async (sel, pause = 700) => { const e = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!e) { log.push('missing ' + sel); return false; } e.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(250); const r = e.getBoundingClientRect(); mark(r.left + r.width / 2, r.top + r.height / 2); await wait(260); e.click(); await wait(pause); return true; };
  const scroller = () => [...document.querySelectorAll('#overlay, #overlay *')].find(e => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || document.scrollingElement;
  const glide = async (px, ms) => { const s = scroller(), a = s.scrollTop, n = Math.max(1, Math.round(ms / 16)); for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; s.scrollTop = a + px * e; await wait(16); } };
  const glideTo = async (el, ms, off = 90) => { const s = scroller(); const d = el.getBoundingClientRect().top - s.getBoundingClientRect().top - off; await glide(d, ms); };
  const until = t => wait(Math.max(0, t - (performance.now() - t0)));
  // audio capture (game music + effects)
  const sink = A.SND.ac.createMediaStreamDestination(); A.SND.sbus.connect(sink); A.SND.mbus.connect(sink);
  const rec = new MediaRecorder(sink.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }), chunks = []; rec.ondataavailable = e => chunks.push(e.data); rec.start(500);
  const tab = id => { A.UI.tab = id; A.buildDock(); document.querySelectorAll('.tab').forEach(e => e.classList.toggle('on', e.dataset.tab === id)); };
  const tapMap = (x, y) => { const r = document.querySelector('#c').getBoundingClientRect(); mark(r.left + x * A.view.s + A.view.ox, r.top + y * A.view.s + A.view.oy); };
  // Real play: the same scripted commander used by tools/gameplay_videos.cjs (deploy, scramble, emission control).
  async function battle(ms, beats) {
    const G = A.G, s0 = performance.now(); G.demo = false;
    const assets = G.assets.slice().sort((a, b) => Math.min(...G.sites.map(s => Math.hypot(a.x - s.x, a.y - s.y))) - Math.min(...G.sites.map(s => Math.hypot(b.x - s.x, b.y - s.y))));
    let dep = 0;
    for (const id of ['mrad', 'shorad', 'gun', 'mrad', 'bmd', 'radar', 'shorad', 'gun', 'aaa', 'sam']) {
      const D = A.SAM[id]; if (!D || D.cost > G.credits || !assets.length) continue; const tg = assets[dep % assets.length]; let pos;
      for (const r of [40, 65, 95, 130]) { for (let j = 0; j < 16; j++) { const an = j * Math.PI / 8, x = tg.x + Math.cos(an) * r, y = tg.y + Math.sin(an) * r; if (A.validPlace(x, y, D)) { pos = [x, y]; break; } } if (pos) break; }
      if (pos && A.placeUnit(D, ...pos)) { tapMap(...pos); dep++; await wait(330); }
    }
    A.startOps(4); tab('air');
    const c = assets.length ? { x: assets.reduce((a, b) => a + b.x, 0) / assets.length, y: assets.reduce((a, b) => a + b.y, 0) / assets.length } : { x: 500, y: 500 };
    const launch = () => { if (G.over) return; const a = G.air.find(a => a.state === 'hangar' && a.home.hp > 0); if (!a) return; const th = G.threats.filter(t => t.alive && t.tracked); let m; if (a.def.strike && performance.now() - s0 > 6000) { const site = G.sites.find(s => s.alive && !s.sanct); m = site ? { kind: 'strike', site } : A.missionStation('cap', c.x, c.y); } else if (a.def.pk && th.length) m = { kind: 'int', target: th[0] }; else m = A.missionStation(a.def.radar && !a.def.ammo ? 'aew' : 'cap', c.x + (a.id % 3 - 1) * 80, c.y); A.launchMission(a, m); A.refreshDock(); };
    const lt = setInterval(launch, 900); launch();
    // Anti-radiation missile decision (new in 1.0.18): answered on screen like a player would.
    let armBusy = false, armSeen = 0; const armT = setInterval(async () => {
      const r = G.armResponse; if (!r || armBusy || G.over) return; armBusy = true;
      try {
        if (!armSeen++) say('ARM INBOUND', 'Shut the radar down before impact.', 'low');
        await wait(650);
        const q = G.armResponse; if (!q || !document.querySelector('#overlay .arm-minigame')) return;
        const sel = q.phase === 'choice' ? '[data-arm=shutdown]' : q.phase === 'identify' ? '[data-arm=source][data-track="' + q.hotTrack + '"]' : q.phase === 'standby' ? '[data-arm=standby]' : null;
        if (sel && document.querySelector(sel)) await tapEl(sel, 450);
        else { log.push('arm stale ' + q.phase + ' alive=' + q.threat.alive); await tapEl('[data-a=arm-ignore]', 300); }
      } finally { armBusy = false; }
    }, 300);
    for (const [at, h, p] of beats) { await wait(Math.max(0, at - (performance.now() - s0))); say(h, p, 'low'); if (h === '_rad') { hush(); tab('rad'); const em = G.units.find(u => u.def.radar || u.def.sensor); if (em && !G.over) { A.toggleEmit(em); setTimeout(() => !G.over && A.toggleEmit(em), 1800); } } }
    await wait(Math.max(0, ms - (performance.now() - s0))); clearInterval(lt); clearInterval(armT);
    log.push({ battle: G.lv.name, t: Math.round(G.t), kills: G.stats.kills, leaked: G.stats.leaked, over: G.over });
  }
  async function toKorea() { await tapEl('[data-a=campaigns]', 800); await tapEl('[data-a=hist]', 800); await tapEl('[data-c=korea]', 900); }
  async function openBrief(m) { const row = document.querySelector('[data-m="' + m + '"]'); if (row) await glideTo(row, 900, 260); await tapEl(row || '[data-m]', 700); if (!document.querySelector('#overlay .hphoto')) { A.showHistBrief('korea', m); await wait(500); } }
  async function startMission(m) { await tapEl('[data-a=go]', 600); if (!A.G || !A.G.hist || A.G.hist.m !== m || !document.getElementById('overlay').classList.contains('hidden')) { A.newGame(1, { mode: 'hist', camp: 'korea', m }); await wait(300); } }
  const outro = (tag, sub) => card(tag, sub, 'FREE ON GOOGLE PLAY');
  A.showMenu(); await wait(50);

  if (R.kind === 'free') {
    card('NOW 100% FREE', 'Every campaign. Every theater. Every mode.'); await until(1800); await uncard();
    say('EVERYTHING UNLOCKED', 'No ads. No in-app purchases.'); await until(4200);
    await tapEl('[data-a=campaigns]', 800); say('EVERYTHING UNLOCKED', 'No ads. No in-app purchases.', 'low'); await tapEl('[data-a=camp]', 900);
    say('EVERY LEVEL OPEN', 'Every theater. Every map.', 'low'); await glide(1400, 2600); await until(9000); hush();
    A.newGame(21); await wait(400);
    await battle(15000, [[300, 'TAKE COMMAND', 'Radars, missiles, fighters.'], [5200, '_rad'], [7600, 'NO PAYWALL', 'Every level is open.'], [11500, 'JUST PLAY', 'Free on Google Play.']]);
    hush(); outro('DEFEND THE SKY', 'Tactical air defense · No ads · No purchases'); await until(29000);
  } else if (R.kind === 'brief') {
    card(R.head, 'Korean War campaign · 24 missions'); await until(1800); await uncard();
    await toKorea(); say('KOREA 1950–1953', 'Now with real photographs.', 'low'); await until(5200);
    await openBrief(R.m); say(R.head, R.line, 'low'); await until(9800);
    const fig = document.querySelector('#overlay .hphoto'); if (fig) { await glideTo(fig, 1100, 40); } await until(13000);
    hush(); await glide(700, 1500); await until(15200);
    await startMission(R.m);
    await battle(11500, [[200, 'YOUR COMMAND NOW', 'Period aircraft. Real objectives.'], [6200, '_rad'], [7800, 'MAKE HISTORY', 'Or rewrite it.']]);
    hush(); outro('KOREAN WAR CAMPAIGN', '24 missions · Real photos · Free'); await until(30000);
  } else if (R.kind === 'look') {
    card('NEW LOOK', 'C2 HELL 1.0.18'); await until(1800); await uncard();
    say('REDESIGNED', 'A clean command console. Map first.'); await until(5500);
    await tapEl('[data-a=campaigns]', 900); say('LESS NOISE', 'Dense, readable, fast.', 'low'); await until(8200);
    await tapEl('[data-a=hist]', 800); await tapEl('[data-c=korea]', 900); say('1950s DOSSIER', 'Korea gets its own period skin.', 'low'); await glide(600, 1800); await until(13200);
    hush(); A.showMenu(); await wait(300); await tapEl('[data-a=set]', 900); say('SETTINGS', '5 languages · accessibility · audio', 'low'); await until(16500);
    hush(); A.newGame(7); await wait(300);
    await battle(9500, [[200, 'SAME FIGHT', 'Sharper tools.'], [4800, '_rad']]);
    hush(); outro('DEFEND THE SKY', 'Tactical air defense · Free · No ads'); await until(29500);
  } else if (R.kind === 'archive') {
    card('WHAT REALLY HAPPENED', 'Korean War archive · 1950–1953'); await until(1800); await uncard();
    await toKorea(); say('PLAY THE WAR', 'Then read the history behind it.', 'low'); await until(4800);
    await tapEl('[data-a=arch]', 900); say('THE ARCHIVE', 'Every mission, with its real photo.', 'low'); await until(7000);
    for (const m of [5, 12, 17, 24]) {
      const d = document.querySelectorAll('#overlay details.arc')[m - 1]; if (!d) { log.push('no details ' + m); continue; }
      hush(); await glideTo(d, 800, 70); await tapEl(d.querySelector('summary'), 400); await glide(220, 700);
      const L = { 5: ['INCHON', 'September 1950'], 12: ['HUNGNAM', 'December 1950'], 17: ['MIG ALLEY', 'May 1951'], 24: ['PANMUNJOM', 'July 1953'] }[m]; say(L[0], L[1], 'mid');
      await wait(2700); d.open = false;
    }
    hush(); outro('KOREAN WAR CAMPAIGN', '24 missions · Real photos · Free'); await until(29500);
  } else if (R.kind === 'editor') {
    const LV = window.C2_LEVEL, ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const mapH = () => { const w = document.querySelector('#mapwrap'), r = w && w.clientWidth ? w.clientHeight / w.clientWidth : 1.5; return Math.min(1800, Math.max(1100, Math.round(1000 * r))); };
    const fire = (cv, x, y) => { const o = { clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, button: 0 }; mark(x, y); cv.dispatchEvent(new PointerEvent('pointerdown', o)); cv.dispatchEvent(new PointerEvent('pointerup', o)); };
    // Paso 1: misma proyección que edMap
    const tap1 = (lat, lon) => { const cv = document.querySelector('#ue-cv'), r = cv.getBoundingClientRect(), cw = cv.clientWidth, ch = cv.clientHeight, H = mapH(); let fh = ch * .86, fw = fh * 1000 / H; if (fw > cw * .86) fw = cw * .86; const v = A.ED.level.view, kx = fw / v[2], ky = kx / Math.cos(v[0] * Math.PI / 180); fire(cv, r.left + cw / 2 + (lon - v[1]) * kx, r.top + ch / 2 - (lat - v[0]) * ky); };
    // Paso 2: misma proyección que edBasesMap
    const tap2 = (lat, lon) => { const cv = document.querySelector('#ue-cv2'), r = cv.getBoundingClientRect(), cw = cv.clientWidth, H = mapH(); let s = cw / 1000; if (H * s > Math.max(240, innerHeight * .55)) s = Math.max(240, innerHeight * .55) / H; const ox = (cw - 1000 * s) / 2, T = LV.worldTheater(A.ED.level, window.C2_WORLD, H); fire(cv, r.left + ox + (500 + (lon - T.lonC) * T.kx) * s, r.top + (H / 2 - (lat - T.latC) * T.ky) * s); };
    const fly = async (to, ms) => { const a = A.ED.level.view.slice(), n = Math.round(ms / 16); for (let i = 1; i <= n; i++) { const k = ease(i / n), hop = Math.sin(Math.PI * i / n) * 55; A.edSetView([a[0] + (to[0] - a[0]) * k, a[1] + (to[1] - a[1]) * k, a[2] + (to[2] - a[2]) * k + hop]); await wait(16); } A.edSetView(to); };
    const typeIn = async (txt, ms) => { const e = document.querySelector('#ue-name'); e.value = ''; e.dispatchEvent(new Event('input')); for (const ch of txt) { e.value += ch; e.dispatchEvent(new Event('input')); await wait(ms); } };
    const ft = async (sel, pause = 200) => { const e = document.querySelector(sel); if (!e) { log.push('missing ' + sel); return; } e.scrollIntoView({ block: 'nearest' }); await wait(40); const r = e.getBoundingClientRect(); mark(r.left + r.width / 2, r.top + r.height / 2); await wait(150); e.click(); await wait(pause); };
    const tool = async t => ft('#overlay [data-tool=' + t + ']', 350);
    const top = async () => { const s = scroller(); s.scrollTop = 0; await wait(120); };
    card('LEVEL EDITOR', 'Build your own battle. Share it.'); await until(1800); await uncard();
    say('MAKE YOUR OWN MISSIONS', 'Free level editor · built in', 'low'); await until(3000);
    await tapEl('#overlay [data-a=editor]', 700); await ft('#overlay [data-a=new]', 500);
    await new Promise(r => { const q = () => window.C2_WORLD && document.querySelector('#ue-cv') && !document.querySelector('.ue-map-msg') ? r() : setTimeout(q, 50); q(); });
    hush(); say('1 · PICK ANY PLACE ON EARTH', 'Drag, zoom, choose friend and foe.', 'foot');
    await typeIn('HOLD THE PENINSULA', 32);
    await fly([37.6, 127.4, 7], 2100); await wait(250);
    tap1(36.4, 128.0); await wait(650);   // Corea del Sur → propio
    tap1(39.6, 126.6); await wait(450); tap1(39.6, 126.6); await wait(500);   // Corea del Norte → hostil
    await ft('#overlay [data-wx=night]', 400); log.push({ sides: A.ED.level.sides });
    await wait(700);
    hush(); await ft('#overlay [data-a=next]', 500);
    await new Promise(r => { const q = () => document.querySelector('#ue-cv2') && !document.querySelector('.ue-map-msg') ? r() : setTimeout(q, 50); q(); });
    await wait(150); { const cv = document.querySelector('#ue-cv2'); cv.scrollIntoView({ block: 'center' }); } await wait(200);
    log.push('t'+Math.round(performance.now()-t0)); say('2 · PLACE BASES & TARGETS', 'HQ, airfields, ports, enemy launch sites.', 'foot');
    await tool('capital'); tap2(37.55, 127.0); await wait(380);
    await tool('airbase'); tap2(37.08, 127.03); await wait(300); tap2(36.0, 128.6); await wait(380);
    { const H = mapH(), T = LV.worldTheater(A.ED.level, window.C2_WORLD, H), c = [[35.15, 129.06], [35.12, 129.0], [35.2, 129.1], [35.1, 128.95], [35.05, 128.85], [37.47, 126.63]].find(q => LV.pointSide(T, q[0], q[1]) && LV.isCoast(T, q[0], q[1])); log.push({ port: c }); await tool('port'); if (c) tap2(c[0], c[1]); await wait(380); }
    await tool('site'); tap2(39.03, 125.75); await wait(300); tap2(39.6, 127.6); await wait(380);
    log.push({ as: A.ED.level.as.length, sites: A.ED.level.sites.length });
    await ft('#overlay [data-goal=keep]', 600); await wait(900);
    hush(); await ft('#overlay [data-a=next]', 500); await top();
    log.push('t'+Math.round(performance.now()-t0)); say('3 · PLAN THE ATTACK', 'Drones, decoys, cruise and ballistic missiles.', 'foot');
    await ft('#overlay .ue-bar[data-i="2"]', 350);
    await ft('#overlay [data-st=c][data-d="1"]', 220); await ft('#overlay [data-st=c][data-d="1"]', 220); await ft('#overlay [data-st=b][data-d="1"]', 300);
    await ft('#overlay [data-w=add]', 350); await ft('#overlay [data-st=b][data-d="1"]', 220); await ft('#overlay [data-st=b][data-d="1"]', 220);
    await wait(800);
    hush(); await ft('#overlay [data-a=next]', 500); await top();
    log.push('t'+Math.round(performance.now()-t0)); say('4 · CHOOSE THE ARSENAL', 'Budget, defenses and squadrons.', 'foot');
    await ft('#overlay [data-ar=cr][data-d="1"]', 180); await ft('#overlay [data-ar=cr][data-d="1"]', 180);
    await ft('#overlay [data-def=mrad]', 200); await ft('#overlay [data-def=bmd]', 200); await ft('#overlay [data-def=ship]', 200);
    await ft('#overlay [data-fl=f16][data-d="1"]', 180); await ft('#overlay [data-fl=e2][data-d="1"]', 250);
    await wait(900);
    hush(); await tapEl('#overlay [data-a=test]', 700);
    if (!A.G || !A.G.lv || !A.G.lv.user) log.push('no test game');
    log.push('t'+Math.round(performance.now()-t0)); await battle(5600, [[150, 'TEST IT INSTANTLY', 'Play your level right away.'], [3600, 'BEAT IT, THEN SHARE IT', 'Friends load it from a code or QR.']]);
    hush(); outro('BUILD YOUR WAR', 'Level editor · Free · No ads'); await wait(2800);
  }
  const L = (performance.now() - t0) / 1000;
  const done = new Promise(r => rec.onstop = r); rec.stop(); await done;
  const b = new Uint8Array(await new Blob(chunks).arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192));
  return { audio: btoa(s), seconds: L, log };
}

async function record(browser, base, R) {
  console.log('REC', R.file);
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1, hasTouch: true, recordVideo: { dir: raw, size: { width: 720, height: 1280 } } });
  const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(base + 'index.html?lang=en&unlock&nointro'); await p.waitForFunction(() => window.__C2);
  await p.evaluate(() => { const A = window.__C2; A.SET.tutDone = true; A.SET.ap = false; A.SET.music = true; A.SND.init(); });
  await p.waitForFunction(() => window.__C2.SND.smp && (window.__C2.SND.smp.ready || window.__C2.SND.smp.failed));
  await p.waitForTimeout(400);
  const r = await p.evaluate(scene, R);
  const aud = path.join(raw, R.file + '-audio.webm'); fs.writeFileSync(aud, Buffer.from(r.audio, 'base64'));
  const v = p.video(); await ctx.close(); const vp = path.join(raw, R.file + '.webm'); fs.renameSync(await v.path(), vp);
  const dur = +JSON.parse(spawnSync(FF + 'ffprobe.exe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', vp], { encoding: 'utf8' }).stdout).format.duration;
  const L = r.seconds, ss = Math.max(0, dur - L - 0.08);
  await ff(['-ss', ss.toFixed(3), '-i', vp, '-i', aud, '-filter_complex', `[0:v]scale=1080:1920:flags=lanczos,fps=30,format=yuv420p[v];[1:a]loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=in:d=0.3,afade=t=out:st=${(L - 1.2).toFixed(2)}:d=1.2[a]`, '-map', '[v]', '-map', '[a]', '-t', L.toFixed(2), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', path.join(out, R.file + '.mp4')]);
  console.log('DONE', R.file, L.toFixed(1) + 's', JSON.stringify(r.log), 'errors', errors.length, errors.slice(0, 2));
}

(async () => {
  const srv = await serve();
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  try { for (const R of pick) await record(browser, srv.url, R); } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
