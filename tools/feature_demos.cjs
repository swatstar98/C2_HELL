// Short, isolated recordings of the three recent gameplay UX improvements.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib');

const out = path.resolve(__dirname, '../feature-demos');
fs.mkdirSync(out, { recursive: true });
const clips = [
  { file: '01-combat-blockers', title: 'Combat engagement guidance' },
  { file: '02-mission-debrief', title: 'Mission debrief outcomes' },
  { file: '03-radar-tracks', title: 'Radar track readability' },
];

function convert(from, to) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', from,
    '-vf', 'scale=900:1600:force_original_aspect_ratio=decrease,pad=900:1600:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-movflags', '+faststart', to], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed for ' + from);
}

async function record(browser, base, clip) {
  const ctx = await browser.newContext({ viewport: { width: 450, height: 800 }, deviceScaleFactor: 1, hasTouch: true,
    recordVideo: { dir: out, size: { width: 450, height: 800 } } });
  const page = await ctx.newPage();
  await page.goto(base + 'index.html?lang=en&unlock&nointro');
  await page.waitForFunction(() => window.__C2 && window.__C2.G);
  await page.evaluate(() => {
    const A = window.__C2;
    A.SET.tutDone = true;
    A.SET.ap = false;
    A.newGame(2);
    const G = A.G;
    // Set up real game entities through the game's placement and wave APIs.
    for (const id of ['mrad', 'shorad', 'gun']) {
      const D = A.SAM[id], anchor = G.assets.find(a => a.type === 'capital') || G.assets[0];
      for (let radius = 55; radius <= 180; radius += 35) {
        let done = false;
        for (let angle = 0; angle < 6.28; angle += .45) {
          const x = anchor.x + Math.cos(angle) * radius, y = anchor.y + Math.sin(angle) * radius;
          if (A.validPlace(x, y, D) && A.placeUnit(D, x, y)) { done = true; break; }
        }
        if (done) break;
      }
    }
    A.startOps(1);
    if (G.lv.waves[0]) { A.spawnWave(G.lv.waves[0], 0); G.waveIdx = Math.max(1, G.waveIdx); }
  });
  await page.waitForTimeout(1700);
  if (clip.file.startsWith('01')) {
    await page.evaluate(() => {
      const A = window.__C2, G = A.G;
      const t = G.threats.find(q => q.alive);
      if (t) A.select({ kind: 'threat', ref: t });
    });
  } else if (clip.file.startsWith('02')) {
    await page.evaluate(() => {
      const A = window.__C2, G = A.G;
      // End this short demo session through the real campaign result screen.
      G.stats.kills = Math.max(1, G.stats.kills);
      G.stats.killKind = { cruise: G.stats.kills };
      G.stats.leaked = 1;
      G.stats.leakKind = { drone: 1 };
      G.over = true;
      A.showEnd({ win: false, st: 0, ig: 96, ratio: 0.32, econ: false, pm: 0,
        medals: [], recs: [], unl: [], ach: [], tips: [], sit: 'A sample mission report.', firstWin: false });
    });
  } else {
    await page.evaluate(() => {
      const A = window.__C2, G = A.G;
      // Present three live contact states from this spawned wave for the symbol comparison.
      const contacts = G.threats.filter(t => t.alive).slice(0, 3);
      if (contacts.length && contacts.length < 3) {
        const source = contacts[0];
        while (contacts.length < 3) {
          const i = contacts.length;
          const clone = Object.assign({}, source, { id: ++G.id, hist: [], target: source.target });
          clone.x += i * 110; clone.y -= i * 45; G.threats.push(clone); contacts.push(clone);
        }
      }
      if (contacts[0]) { contacts[0].kind = 'drone'; contacts[0].D = A.THREAT.drone; contacts[0].tracked = false; contacts[0].idT = 0; contacts[0].lost = false; }
      if (contacts[1]) { contacts[1].kind = 'ballistic'; contacts[1].D = A.THREAT.ballistic; contacts[1].tracked = true; contacts[1].idT = 3; contacts[1].lost = false; }
      if (contacts[2]) { contacts[2].tracked = true; contacts[2].idT = 3; contacts[2].lost = true; }
      A.UI.tab = 'rad'; A.buildDock();
      document.querySelectorAll('.tab').forEach(e => e.classList.toggle('on', e.dataset.tab === 'rad'));
    });
  }
  const banner = await page.evaluate(title => {
    const e = document.createElement('div');
    e.textContent = title;
    e.style.cssText = 'position:fixed;z-index:99999;top:12px;left:12px;right:12px;padding:12px 14px;background:#07111ded;color:#f3c45a;border:1px solid #b98b2e;border-radius:8px;font:700 16px Consolas,monospace;text-align:center;pointer-events:none';
    document.body.append(e); return true;
  }, clip.title);
  const video = page.video();
  await page.waitForTimeout(6500);
  await ctx.close();
  const webm = path.join(out, clip.file + '.webm');
  fs.renameSync(await video.path(), webm);
  convert(webm, path.join(out, clip.file + '.mp4'));
  fs.unlinkSync(webm);
  console.log('Recorded', clip.file, 'banner', banner);
}

(async () => {
  const server = await serve();
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'] });
  try { for (const clip of clips) await record(browser, server.url, clip); }
  finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
