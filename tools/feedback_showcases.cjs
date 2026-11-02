// Capture three Spanish gameplay showcases for the October 2026 playtest feedback.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'feature-demos', 'playtest-feedback');
fs.mkdirSync(out, { recursive: true });

function transcode(from, to) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', from,
    '-vf', 'scale=900:1600:force_original_aspect_ratio=decrease,pad=900:1600:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-movflags', '+faststart', to],
  { stdio: 'inherit', windowsHide: true });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`ffmpeg exited with ${r.status}`);
}

async function begin(browser, base, file) {
  const ctx = await browser.newContext({ viewport: { width: 450, height: 800 }, deviceScaleFactor: 1,
    hasTouch: true, recordVideo: { dir: out, size: { width: 450, height: 800 } } });
  const page = await ctx.newPage();
  await page.goto(`${base}index.html?lang=es&unlock&nointro`);
  await page.waitForFunction(() => window.__C2 && window.__C2.G !== undefined);
  await page.evaluate(() => {
    const old = document.getElementById('showcase-caption');
    if (old) old.remove();
    const e = document.createElement('div');
    e.id = 'showcase-caption';
    e.style.cssText = 'position:fixed;z-index:99999;left:12px;right:12px;bottom:14px;padding:12px 14px;background:#07111df2;color:#f4c45c;border:1px solid #a77c2a;border-radius:8px;font:700 15px Consolas,monospace;text-align:center;line-height:1.35;pointer-events:none;box-shadow:0 4px 18px #0009';
    document.body.append(e);
  });
  const caption = text => page.evaluate(t => { document.getElementById('showcase-caption').textContent = t; }, text);
  const title = text => page.evaluate(t => {
    let e = document.getElementById('showcase-title');
    if (!e) { e = document.createElement('div'); e.id = 'showcase-title'; e.style.cssText = 'position:fixed;z-index:99999;top:10px;left:12px;right:12px;padding:8px;background:#07111de8;color:#60d8d6;border:1px solid #275a68;border-radius:7px;font:700 14px Consolas,monospace;text-align:center;pointer-events:none'; document.body.append(e); }
    e.textContent = t;
  }, text);
  const finish = async () => {
    await page.waitForTimeout(9000);
    const video = page.video();
    await ctx.close();
    const webm = path.join(out, `${file}.webm`);
    fs.renameSync(await video.path(), webm);
    transcode(webm, path.join(out, `${file}.mp4`));
    fs.unlinkSync(webm);
  };
  return { page, caption, title, finish };
}

async function planAir(page, type, dx, dy) {
  await page.evaluate(({ type, dx, dy }) => {
    const A = window.__C2, af = A.G.air.find(x => x.type === type && x.state === 'hangar');
    if (!af) throw new Error(`No hay aeronave disponible: ${type}`);
    A.select({ kind: 'air', ref: af });
    const button = document.querySelector('#panel [data-a="sortie"]');
    if (!button) throw new Error(`No aparece Planificar salida para ${type}`);
    button.click();
    const cv = document.querySelector('#c'), rect = cv.getBoundingClientRect(), v = A.view;
    const anchor = A.G.assets.find(a => a.type === 'capital') || A.G.assets[0];
    const x = rect.left + v.ox + (anchor.x + dx) * v.s;
    const y = rect.top + v.oy + (anchor.y + dy) * v.s;
    return { x, y };
  }, { type, dx, dy }).then(async p => {
    await page.mouse.click(p.x, p.y);
    const state = await page.evaluate(() => ({ phase: window.__C2.G.phase, queued: window.__C2.G.plannedAir.length, mode: window.__C2.UI.mode }));
    if (state.phase === 'prep' && state.queued < 1) throw new Error(`La orden no quedó en cola: ${JSON.stringify(state)}`);
  });
}

(async () => {
  const server = await serve();
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'] });
  try {
    {
      const s = await begin(browser, server.url, '01-ordena-antes-del-operativo');
      await s.page.evaluate(() => {
        const A = window.__C2;
        A.SET.tutDone = true;
        A.startTutorial();
        // Keep the tutorial's real force package and map while showing the new planning flow.
        A.G.coach = null; A.G.tut = false;
        document.querySelector('#coach')?.classList.add('hidden');
        document.querySelector('#hint')?.classList.add('hidden');
        A.buildDock();
      });
      s.title('01 · PLANIFICACIÓN AÉREA');
      s.caption('Asigna el piquete AEW durante la preparación.');
      await planAir(s.page, 'e2', 70, -35);
      await s.page.waitForTimeout(1700);
      s.caption('La orden queda en cola; el E-2D sigue en el hangar.');
      await s.page.waitForTimeout(1500);
      await s.page.evaluate(() => window.__C2.startOps(1));
      s.caption('Al iniciar el operativo, la aeronave despega y cumple la misión.');
      await s.finish();
    }
    {
      const s = await begin(browser, server.url, '02-mejoras-sin-ambiguedad');
      await s.page.evaluate(() => {
        const A = window.__C2, p = A.progress();
        p.cp = 9999; p.up = p.up || {}; p.up.budget = 0;
        A.savePut(p); A.showUpgrades();
      });
      s.title('02 · MEJORAS PERMANENTES');
      s.caption('Consulta los niveles adquiridos y su efecto acumulado.');
      await s.page.waitForTimeout(2000);
      const buy = await s.page.evaluate(() => {
        const b = document.querySelector('#overlay [data-u]');
        if (!b || b.disabled) return false;
        b.click();
        return true;
      });
      if (!buy) throw new Error('No se pudo mostrar la compra de una mejora.');
      await s.page.waitForFunction(() => window.__C2.progress().up.budget === 1);
      s.caption('Antes de comprar, compara el efecto actual con el del siguiente nivel.');
      await s.finish();
    }
    {
      const s = await begin(browser, server.url, '03-ritmo-y-aeronaves-espanolas');
      await s.page.evaluate(() => {
        const A = window.__C2;
        A.newGame(5, { mode: 'hist', camp: 'iberia_spain', m: 5 });
      });
      s.title('03 · CAMPAÑA IBÉRICA');
      s.caption('EF-18M y EF-2000: orden de batalla español.');
      await s.page.waitForTimeout(1200);
      await s.page.evaluate(() => window.__C2.startOps(1));
      s.caption('La velocidad base ×1 deja más tiempo para leer y decidir.');
      await s.page.waitForTimeout(1500);
      const f18 = await s.page.evaluate(() => window.__C2.G.air.find(a => a.type === 'f16' && a.state === 'hangar'));
      if (f18) await planAir(s.page, 'f16', 45, 30);
      const ef = await s.page.evaluate(() => window.__C2.G.air.find(a => a.type === 'f15e' && a.state === 'hangar'));
      if (ef) {
        // Queueing during operations is a real sortie; leave both aircraft visible in the air roster.
        await s.page.evaluate(() => { const A = window.__C2; A.select({ kind: 'air', ref: A.G.air.find(a => a.type === 'f15e' && a.state === 'hangar') }); document.querySelector('#panel [data-a="sortie"]').click(); });
        const map = await s.page.locator('#c').boundingBox();
        await s.page.mouse.click(map.x + map.width * .65, map.y + map.height * .42);
      }
      await s.page.evaluate(() => {
        const A = window.__C2;
        const f18 = A.G.air.find(a => a.type === 'f16' && a.state === 'out');
        const ef = A.G.air.find(a => a.type === 'f15e' && a.state === 'out');
        if (f18) A.select({ kind: 'air', ref: f18 });
        if (ef) setTimeout(() => A.select({ kind: 'air', ref: ef }), 1800);
      });
      s.caption('Ritmo ×1 más pausado; salidas de caza en el teatro español.');
      await s.finish();
    }
  } finally { await browser.close(); server.close(); }
  fs.writeFileSync(path.join(out, 'showcases.md'), [
    '# C2 HELL · showcases del feedback de playtest', '',
    'Clips verticales en español, 900 × 1600, H.264, 30 fps.', '',
    '- `01-ordena-antes-del-operativo.mp4` — planificación AEW en preparación y despacho al iniciar.',
    '- `02-mejoras-sin-ambiguedad.mp4` — niveles adquiridos, efecto actual y siguiente nivel.',
    '- `03-ritmo-y-aeronaves-espanolas.mp4` — ritmo de simulación y orden de batalla español.', ''
  ].join('\n'), 'utf8');
  console.log(`Showcases creados en ${out}`);
})().catch(e => { console.error(e); process.exitCode = 1; });
