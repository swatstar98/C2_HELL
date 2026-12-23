// Genera capturas de tienda 1080x1920 por idioma. Uso: node tools/store_shots.js [es,en,...]
// Requiere playwright (npm i -D playwright; npx playwright install chromium) o C2_CHROMIUM=/ruta/a/chrome-o-edge.
const path = require('path'); const fs = require('fs');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const root = path.resolve(__dirname, '..'); const out = path.join(root, 'store', 'shots');
const langs = (process.argv[2] || 'es,en,fr,de,pt').split(',');
(async () => {
  const exe = process.env.C2_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : ''), opt = exe ? { executablePath: exe } : {};
  const b = await pw.chromium.launch(opt);
  await Promise.all(langs.map(async L => {
    const pg = await (await b.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true })).newPage();
    await pg.goto(require('url').pathToFileURL(path.join(root, 'index.html')) + '?nointro&unlock&lang=' + L); await pg.waitForTimeout(600);
    const shot = async n => { await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(out, `${L}_${n}.png`) }); };
    await pg.evaluate(() => { const A = window.__C2; A.SET.tutDone = true; A.showMenu && A.showMenu(); });
    await shot('1_menu');
    await pg.evaluate(() => window.__C2.showCamp('korea')); await pg.waitForTimeout(200); await pg.evaluate(() => { document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); }); await shot('2_campaign');
    await pg.evaluate(() => window.__C2.showHistBrief('korea', 12)); await shot('3_briefing');
    const clean = await pg.addStyleTag({ content: '#banner,#toasts,#hint{visibility:hidden}' });   // los avisos pasajeros taparían la acción
    // partida de verdad: defensas junto a los objetivos y se avanza hasta que hay combate en pantalla
    await pg.evaluate(() => {
      const A = window.__C2; A.newGame(3); const G = A.G; G.demo = false; G.credits += 600;
      const cap = G.assets.find(a => a.type === 'capital'), near = [cap, ...G.assets.filter(a => a !== cap)].slice(0, 4);
      ['mrad', 'shorad', 'shorad', 'gun'].forEach((id, n) => { const a = near[n], D = A.SAM[id]; for (let k = 0; k < 40; k++) { const r = 75 + 2 * k, x = a.x + Math.cos(k * 2.4) * r, y = a.y + Math.sin(k * 2.4) * r; if (A.validPlace(x, y, D) && A.placeUnit(D, x, y)) break; } });
      A.startOps(1);
      for (let i = 0; i < 6000 && !G.over; i++) {
        A.step(1 / 20); const on = G.threats.filter(q => q.alive && q.tracked);
        if (i % 20 === 0) for (const q of on) if (!G.air.some(p => p.mission && p.mission.target === q)) { const p = G.air.find(p => p.state === 'hangar' && /^f1/.test(p.type)); if (p) A.launchMission(p, { kind: 'int', target: q }); }
        if (G.missiles.length && on.length >= 3 && A.integrity() > 90 && !on.some(q => G.assets.some(a => Math.hypot(a.x - q.x, a.y - q.y) < 90))) break;
      }
      A.UI.tab = 'def'; A.buildDock(); A.setSpeed(1);
    });
    await shot('4_operation');
    // campaña del Atlántico: escolta seleccionada con el convoy en marcha y un contacto a la vista
    await pg.evaluate(() => {
      const A = window.__C2; A.newGame(1, { mode: 'hist', camp: 'atlantic', m: 2 }); const G = A.G; G.demo = false; for (const u of G.units) u.sonar = 'act';
      A.startOps(1); for (let i = 0; i < 4000 && !G.over; i++) { A.step(1 / 20); if (i > 200 && G.sea.foes.some(q => q.tracked)) break; }
      A.UI.tab = 'def'; A.buildDock(); A.setSpeed(1);
    });
    await shot('7_naval');
    await clean.evaluate(e => e.remove());
    // parte de misión de una partida jugada: se repite hasta ganar con dos estrellas o más
    await pg.evaluate(() => {
      const A = window.__C2;
      for (let n = 0; n < 12; n++) {
        A.newGame(1, { mode: 'hist', camp: 'korea', m: 1 + n % 4 }); const G = A.G; G.demo = false;
        for (let j = 0; j < 60; j++) for (const a of G.assets) { const D = A.SAM[['shorad', 'gun', 'mrad'][j % 3]], r = 35 + j * 2, x = a.x + Math.cos(j * 2.4) * r, y = a.y + Math.sin(j * 2.4) * r; if (D && G.credits >= D.cost && A.validPlace(x, y, D)) A.placeUnit(D, x, y); }
        A.startOps(1);
        for (let i = 0; i < 9000 && !G.over; i++) { A.step(1 / 20); if (i % 40 === 0) { A.restockAll(); for (const q of G.threats) if (q.alive && q.tracked && !G.air.some(p => p.mission && p.mission.target === q)) { const p = A.bestReady('f80', q.x, q.y) || A.bestReady('f51', q.x, q.y) || G.air.find(p => p.state === 'hangar'); if (p) A.launchMission(p, { kind: 'int', target: q }); } } }
        window.__shot = { m: 1 + n % 4, ig: A.integrity(), k: G.stats.kills, l: G.stats.leaked, fail: G.goalFail }; if (!G.goalFail && A.integrity() >= 65 && G.stats.kills > 3) break;
      }
    });
    console.log(L, JSON.stringify(await pg.evaluate(() => window.__shot)));
    await pg.waitForTimeout(7500); await pg.evaluate(() => { document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); });
    await shot('5_debrief');
    await pg.evaluate(() => window.__C2.showArchive('korea')); await shot('6_archive');
    await pg.close();
  }));
  await b.close(); console.log('OK ->', out);
})();
