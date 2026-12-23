// Feature graphic 1024x500 (Google Play). Usa la captura de operación ya generada. Uso: node tools/store_graphic.js [lang]
const path = require('path'), fs = require('fs'); let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const root = path.resolve(__dirname, '..'), L = process.argv[2] || 'en';
const T = { es: 'Defiende el cielo. Reescribe la historia.', en: 'Defend the sky. Relive history.', fr: 'Défendez le ciel. Revivez l’histoire.', de: 'Verteidige den Himmel. Erlebe Geschichte.', pt: 'Defenda o céu. Reviva a história.' };
const tmp = path.join(root, 'store', '.tmp_feature_' + L + '.html');
const img = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'store', 'shots', L + '_4_operation.png')).toString('base64');
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1024px;height:500px;background:#0f1318;font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#f2f5f8;overflow:hidden;position:relative">
<div style="position:absolute;left:56px;top:120px;font-size:84px;font-weight:700;letter-spacing:1px">C2<span style="color:#6ea8ff">HELL</span></div>
<div style="position:absolute;left:60px;top:240px;width:520px;font-size:28px;line-height:1.3;color:#f2f5f8">${T[L] || T.en}</div>
<div style="position:absolute;left:60px;top:370px;font-size:18px;color:#aab4c0;letter-spacing:1px">KOREA 1950–53 · ATLANTIC 1940–45</div>
<img src="${img}" style="position:absolute;right:50px;top:-20px;width:300px;border:1px solid #39424e;border-radius:6px"></body>`;
(async () => { const b = await pw.chromium.launch(process.env.C2_CHROMIUM ? { executablePath: process.env.C2_CHROMIUM } : fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const p = await b.newPage({ viewport: { width: 1024, height: 500 } }); fs.writeFileSync(tmp, html); await p.goto('file://' + tmp); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(root, 'store', `feature_${L}.png`) }); await b.close(); fs.unlinkSync(tmp); console.log('ok'); })();
