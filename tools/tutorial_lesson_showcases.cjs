// Render one mobile-first showcase for each progressive tutorial lesson.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'feature-demos', 'playtest-feedback');
fs.mkdirSync(out, { recursive: true });

const clips = [
  { file: '05-tutorial-defensa-basica', lesson: 'basic', title: 'LECCIÓN 1/3 · DEFENSA BÁSICA' },
  { file: '06-tutorial-salidas-aereas', lesson: 'air', title: 'LECCIÓN 2/3 · SALIDAS AÉREAS' },
  { file: '07-tutorial-radar-app6', lesson: 'spectrum', title: 'LECCIÓN 3/3 · RADAR Y APP-6' }
];

function transcode(input, output) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', input,
    '-vf', 'scale=900:1600:force_original_aspect_ratio=decrease,pad=900:1600:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-movflags', '+faststart', output],
  { stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`ffmpeg exited with ${result.status}`);
}

async function recordLesson(browser, base, clip) {
  const context = await browser.newContext({ viewport: { width: 450, height: 800 }, deviceScaleFactor: 1,
    hasTouch: true, recordVideo: { dir: out, size: { width: 450, height: 800 } } });
  const page = await context.newPage();
  await page.goto(`${base}index.html?lang=es&unlock&nointro`);
  await page.waitForFunction(() => window.__C2 && window.__C2.G !== undefined);
  await page.evaluate(title => {
    const titleEl = document.createElement('div'); titleEl.textContent = title;
    titleEl.style.cssText = 'position:fixed;z-index:99999;top:8px;left:12px;right:12px;padding:7px 9px;background:#07111df2;color:#60d8d6;border:1px solid #275a68;border-radius:7px;font:700 13px Consolas,monospace;text-align:center;pointer-events:none';
    const captionEl = document.createElement('div'); captionEl.id = 'showcase-caption';
    captionEl.style.cssText = 'position:fixed;z-index:99999;top:47px;left:12px;right:12px;padding:7px 9px;background:#07111de8;color:#f4c45c;border:1px solid #a77c2a;border-radius:7px;font:600 12px Consolas,monospace;text-align:center;line-height:1.3;pointer-events:none';
    document.body.append(titleEl, captionEl);
  }, clip.title);
  const caption = text => page.locator('#showcase-caption').evaluate((e, t) => { e.textContent = t; }, text);
  await page.evaluate(lesson => {
    const A = window.__C2;
    A.SET.tutDone = true;
    A.SET.tutorialProgress = lesson === 'basic' ? {} : lesson === 'air' ? { basic: true } : { basic: true, air: true };
    A.startTutorial(lesson);
  }, clip.lesson);
  await page.locator('#coach-card').waitFor({ state: 'visible' });

  if (clip.lesson === 'basic') {
    await caption('Despliega SHORAD y coloca AAA para proteger una instalación.');
    await page.waitForTimeout(1400);
    await page.locator('#coach [data-a="cnext"]').click();
    const place = async (type, nearCapital) => {
      const point = await page.evaluate(({ type, nearCapital }) => {
        const A = window.__C2, cv = document.querySelector('#c'), b = cv.getBoundingClientRect(), a = A.G.assets.find(x => x.type === 'capital') || A.G.assets[0];
        const offsets = nearCapital ? [[-62,-40],[-80,20],[65,-45],[0,72]] : [[65,-75],[-80,-55],[82,55],[-65,75],[0,-100]];
        for (const [dx,dy] of offsets) {
          const x=a.x+dx,y=a.y+dy;
          if(A.validPlace(x,y,A.SAM[type])&&(!nearCapital||Math.hypot(x-a.x,y-a.y)<=A.SAM[type].range)) return {x:b.left+A.view.ox+x*A.view.s,y:b.top+A.view.oy+y*A.view.s};
        }
        throw new Error(`No valid position found for ${type}`);
      }, { type, nearCapital });
      await page.locator('#cards .card').filter({ hasText: type === 'gun' ? 'AAA' : 'SHORAD' }).first().click();
      await page.mouse.click(point.x, point.y);
      await page.waitForFunction(t => window.__C2.G.units.some(u => u.def.id === t), type);
    };
    await place('shorad', false);
    await page.waitForTimeout(600);
    await caption('Cobertura por capas: misiles y cañones de corto alcance.');
    await place('gun', true);
    await page.waitForFunction(() => window.__C2.G.coach?.i === 3);
    await caption('Defensas colocadas. Inicia el operativo cuando estés listo.');
    await page.locator('#btn-start').click();
    await page.waitForTimeout(2200);
  } else if (clip.lesson === 'air') {
    await caption('Programa el E-2D AEW durante la preparación.');
    await page.waitForTimeout(1300);
    await page.locator('#coach [data-a="cnext"]').click();
    const point = await page.evaluate(() => {
      const A=window.__C2,af=A.G.air.find(a=>a.type==='e2'&&a.state==='hangar');
      if(!af)throw new Error('No hay E-2D en hangar');
      A.select({kind:'air',ref:af});
      const b=document.querySelector('#c').getBoundingClientRect(),p=A.G.tutPicketPoint,v=A.view;
      document.querySelector('#panel [data-a="sortie"]')?.click();
      return {x:b.left+v.ox+p.x*v.s,y:b.top+v.oy+p.y*v.s};
    });
    await page.waitForTimeout(350);
    await caption('Elige PLANIFICAR SALIDA y marca el piquete norte.');
    await page.mouse.click(point.x,point.y);
    await page.waitForFunction(() => window.__C2.G.plannedAir.some(p=>p.type==='e2'&&p.kind==='aew'));
    await page.waitForTimeout(900);
    await caption('La patrulla queda en cola; el E-2D despega al iniciar.');
    await page.locator('#btn-start').click();
    await page.waitForFunction(() => window.__C2.G.air.some(a=>a.type==='e2'&&a.state==='out'), { timeout: 5000 });
    await page.waitForTimeout(1500);
  } else {
    await caption('Apaga un emisor y conserva otro activo.');
    await page.waitForTimeout(1000);
    await page.locator('.tab[data-tab="rad"]').click();
    await page.waitForTimeout(600);
    const emitterName = await page.evaluate(() => window.__C2.G.tutSilentEmitter?.name);
    if (!emitterName) throw new Error('No se encontró el emisor objetivo del tutorial.');
    await page.locator('#cards .card.em:not(.master)').filter({ hasText: emitterName }).click();
    await page.waitForFunction(() => {
      const A=window.__C2,e=A.G.tutSilentEmitter;
      return e&&e.emit===false&&A.emitters().some(x=>x!==e&&A.isEmitting(x));
    });
    await page.waitForTimeout(800);
    await caption('EMCON selectivo: silencio radioeléctrico sin perder la imagen táctica.');
    await page.locator('#btn-start').click();
    await page.waitForTimeout(1800);
    await caption('Lee los contactos y sus signos tácticos sobre el mapa.');
    await page.waitForTimeout(1800);
  }

  await page.waitForTimeout(900);
  const video = page.video();
  await context.close();
  const webm = path.join(out, `${clip.file}.webm`);
  fs.renameSync(await video.path(), webm);
  try { transcode(webm, path.join(out, `${clip.file}.mp4`)); }
  finally { if (fs.existsSync(webm)) fs.unlinkSync(webm); }
}

(async () => {
  const server = await serve();
  const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'] });
  try { for (const clip of clips) { await recordLesson(browser, server.url, clip); console.log(`Creado ${clip.file}.mp4`); } }
  finally { await browser.close(); server.close(); }
  const index = path.join(out, 'showcases.md');
  let contents = fs.readFileSync(index, 'utf8');
  for (const clip of clips) {
    const entry = `- \`${clip.file}.mp4\` — ${clip.title.toLowerCase()}.`;
    if (!contents.includes(`${clip.file}.mp4`)) contents += `${entry}\n`;
  }
  fs.writeFileSync(index, contents, 'utf8');
})().catch(error => { console.error(error); process.exitCode = 1; });
