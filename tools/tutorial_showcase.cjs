// Render the progressive tactical tutorial showcase without touching other clips.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'feature-demos', 'playtest-feedback');
const name = '04-lecciones-tacticas-progresivas';
fs.mkdirSync(out, { recursive: true });

function transcode(input, output) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', input,
    '-vf', 'scale=900:1600:force_original_aspect_ratio=decrease,pad=900:1600:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-movflags', '+faststart', output],
  { stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`ffmpeg exited with ${result.status}`);
}

(async () => {
  const server = await serve();
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'] });
  let webm;
  try {
    const context = await browser.newContext({ viewport: { width: 450, height: 800 }, deviceScaleFactor: 1,
      hasTouch: true, recordVideo: { dir: out, size: { width: 450, height: 800 } } });
    const page = await context.newPage();
    await page.goto(`${server.url}index.html?lang=es&unlock&nointro`);
    await page.waitForFunction(() => window.__C2 && window.__C2.G !== undefined);

    await page.evaluate(() => {
      const e = document.createElement('div'); e.id = 'showcase-caption';
      e.style.cssText = 'position:fixed;z-index:99999;left:12px;right:12px;bottom:14px;padding:12px 14px;background:#07111df2;color:#f4c45c;border:1px solid #a77c2a;border-radius:8px;font:700 15px Consolas,monospace;text-align:center;line-height:1.35;pointer-events:none;box-shadow:0 4px 18px #0009';
      document.body.append(e);
    });
    const caption = text => page.locator('#showcase-caption').evaluate((e, t) => { e.textContent = t; }, text);
    const showHub = async () => {
      await page.evaluate(() => window.__C2.showLevels());
      await page.locator('#overlay [data-a="tutorial"]').click();
    };
    const place = async (type, nearCapital) => {
      const target = await page.evaluate(({ type, nearCapital }) => {
        const A = window.__C2, cv = document.querySelector('#c'), box = cv.getBoundingClientRect(), a = A.G.assets.find(x => x.type === 'capital') || A.G.assets[0];
        const offsets = nearCapital ? [[-62,-40],[-80,20],[65,-45],[0,72]] : [[65,-75],[-80,-55],[82,55],[-65,75],[0,-100]];
        for (const [dx,dy] of offsets) {
          const x = a.x + dx, y = a.y + dy;
          if (A.validPlace(x, y, A.SAM[type]) && (!nearCapital || Math.hypot(x-a.x,y-a.y) <= A.SAM[type].range)) {
            return { x: box.left + A.view.ox + x*A.view.s, y: box.top + A.view.oy + y*A.view.s };
          }
        }
        throw new Error(`No valid position found for ${type}`);
      }, { type, nearCapital });
      const card = page.locator('#cards .card').filter({ hasText: type === 'gun' ? 'AAA' : 'SHORAD' }).first();
      await card.click(); await page.mouse.click(target.x, target.y);
      await page.waitForFunction(t => window.__C2.G.units.some(u => u.def.id === t), type);
    };

    await showHub();
    await caption('LECCIONES TÁCTICAS · Mecánicas paso a paso.');
    await page.waitForTimeout(1700);
    await page.locator('#overlay [data-lesson="basic"]').click();
    await caption('1 · DEFENSA BÁSICA · Coloca una batería y cubre un activo.');
    await page.waitForTimeout(900);
    await page.locator('#coach [data-a="cnext"]').click();
    await page.waitForTimeout(800);
    await place('shorad', false);
    await page.waitForTimeout(850);
    await place('gun', true);
    await page.waitForTimeout(950);

    // In the isolated recording context, completed flags make the next lessons visible.
    await page.evaluate(() => { window.__C2.SET.tutorialProgress = { basic: true }; window.__C2.SET.tutDone = true; });
    await showHub();
    await caption('Completa una lección para desbloquear la siguiente.');
    await page.waitForTimeout(1500);
    await page.locator('#overlay [data-lesson="air"]').click();
    await caption('2 · SALIDAS AÉREAS · Planifica un piquete AEW.');
    await page.waitForTimeout(1200);
    await page.locator('#coach [data-a="cnext"]').click();
    await page.waitForTimeout(1300);

    await page.evaluate(() => { window.__C2.SET.tutorialProgress = { basic: true, air: true }; });
    await showHub();
    await caption('3 · RADAR Y APP-6 · Silencia un emisor; conserva la imagen táctica.');
    await page.waitForTimeout(1600);
    await page.locator('#overlay [data-lesson="spectrum"]').click();
    await page.waitForTimeout(1000);
    await page.locator('.tab[data-tab="rad"]').click();
    await page.waitForTimeout(2100);

    await page.waitForTimeout(900);
    const video = page.video();
    await context.close();
    webm = path.join(out, `${name}.webm`);
    fs.renameSync(await video.path(), webm);
    transcode(webm, path.join(out, `${name}.mp4`));
    fs.unlinkSync(webm); webm = undefined;
  } finally {
    if (webm && fs.existsSync(webm)) fs.unlinkSync(webm);
    await browser.close(); server.close();
  }
  const md = path.join(out, 'showcases.md');
  let contents = fs.readFileSync(md, 'utf8');
  if (!contents.includes(`${name}.mp4`)) contents += `- \`${name}.mp4\` — tres lecciones tácticas progresivas: defensa, salidas aéreas y radar/APP-6.\n`;
  fs.writeFileSync(md, contents, 'utf8');
  console.log(`Showcase creado: ${path.join(out, `${name}.mp4`)}`);
})().catch(error => { console.error(error); process.exitCode = 1; });
