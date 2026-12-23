// Accesibilidad e interfaz: teclado, foco, nombres de los controles y pantallas que no deben perder contenido.
const test = require('node:test'), assert = require('node:assert/strict');
const { serve, browser, open } = require('./lib');
let srv, br;
test.before(async () => { srv = await serve(); br = await browser(); });
test.after(async () => { await br.close(); srv.close(); });
const page = q => open(br, srv.url, q || 'lang=en&unlock&nointro');
const done = async pg => { assert.deepEqual(pg.errs, [], 'errores en la página'); await pg.context().close(); };
const active = pg => pg.evaluate(() => { const a = document.activeElement; return a ? a.id || a.dataset.ak || a.dataset.st || a.className || a.tagName : ''; });

test('la página permite ampliar con el pellizco', async () => {
  const pg = await page(); const v = await pg.locator('meta[name=viewport]').getAttribute('content');
  assert.ok(!/user-scalable=no|maximum-scale/.test(v), v); await done(pg);
});

test('colocar una defensa solo con el teclado', async () => {
  const pg = await page(); await pg.evaluate(() => __C2.newGame(1));
  await pg.locator('#cards .card[data-id=gun]').focus(); await pg.keyboard.press('Enter');
  assert.equal(await active(pg), 'c', 'al armar, el foco pasa al mapa');
  assert.equal(await pg.locator('#kbcur').isVisible(), true);
  const n0 = await pg.evaluate(() => __C2.G.units.length);
  // recorre el mapa hasta que el juego anuncia una posición válida
  let ok = false;
  for (let i = 0; i < 40 && !ok; i++) { ok = (await pg.locator('#kbsay').textContent()) === 'Valid position'; if (!ok) await pg.keyboard.press(i % 8 < 4 ? 'Shift+ArrowDown' : 'Shift+ArrowLeft'); }
  assert.ok(ok, 'se anuncia una posición válida'); await pg.keyboard.press('Enter');
  assert.equal(await pg.evaluate(() => __C2.G.units.length), n0 + 1);
  await done(pg);
});

test('con una pantalla abierta el HUD queda inerte y Escape vuelve atrás', async () => {
  const pg = await page(); await pg.evaluate(() => { __C2.newGame(1); __C2.showPause(); });
  await pg.waitForFunction(() => document.querySelector('#app').inert);
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => document.querySelector('#overlay').classList.contains('hidden') && !document.querySelector('#app').inert);
  await done(pg);
});

test('cambiar un ajuste conserva el foco y el desplazamiento', async () => {
  const pg = await page(); await pg.evaluate(() => __C2.showSettings()); await pg.click('[data-a=access]');
  const b = pg.locator('#overlay [data-ak=vib]'); await b.focus();
  const y = await pg.evaluate(() => document.querySelector('#overlay .box').scrollTop); assert.ok(y > 0);
  const was = await b.getAttribute('aria-checked'); await pg.keyboard.press('Enter');
  assert.notEqual(await b.getAttribute('aria-checked'), was); assert.equal(await active(pg), 'vib');
  assert.ok(Math.abs(await pg.evaluate(() => document.querySelector('#overlay .box').scrollTop) - y) < 4); await done(pg);
});

test('la integridad se lee como texto, no solo como barra de color', async () => {
  const pg = await page(); await pg.evaluate(() => { __C2.newGame(1); });
  assert.equal(await pg.locator('#s-integ-v').textContent(), '100%'); await done(pg);
});

test('las preferencias del sistema son el valor inicial y el jugador puede cambiarlas', async () => {
  const cx = await br.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' }), pg = await cx.newPage();
  await pg.goto(srv.url + '/index.html?lang=en&unlock&nointro'); await pg.waitForFunction(() => window.__C2 && __C2.SET);
  assert.equal(await pg.evaluate(() => __C2.SET.reduceMotion), true); await cx.close();
});

test('fin de partida: el veredicto y todas las secciones se muestran, también al saltar la secuencia', async () => {
  for (const skip of [false, true]) {
    const pg = await page(); await pg.evaluate(s => { __C2.SET.reduceMotion = !s; __C2.newGame(1); __C2.startOps(1); __C2.endLevel(false); }, skip);
    await pg.waitForSelector('#stamp', { state: 'attached' }); if (skip) { await pg.waitForTimeout(700); await pg.keyboard.press('Enter'); }
    assert.equal(await pg.evaluate(() => document.querySelectorAll('#overlay .pre').length), 0);
    assert.equal(await pg.locator('#stamp').isVisible(), true); await done(pg);
  }
});

test('editor: el mapa se usa con el teclado y los pasos numéricos tienen nombre y conservan el foco', async () => {
  const pg = await page(); await pg.evaluate(() => __C2.showEditor());
  await pg.waitForFunction(() => window.C2_WORLD && !document.querySelector('#overlay .ue-map-msg'));
  await pg.locator('#ue-cv').focus(); const v = await pg.evaluate(() => __C2.ED.level.view.slice());
  await pg.keyboard.press('Enter'); assert.equal(await pg.evaluate(() => Object.values(__C2.ED.level.sides || {}).join()), 'f');
  assert.ok(await pg.locator('#ue-say').textContent());
  await pg.keyboard.press('ArrowRight'); assert.ok(await pg.evaluate(x => __C2.ED.level.view[1] > x, v[1]));
  await pg.evaluate(() => __C2.showEditor(__C2.ED.key, 3)); const b = pg.locator('#overlay [data-st=d][data-d="1"]');
  assert.match(await b.getAttribute('aria-label'), /\S+ \+$/); await b.focus(); await pg.keyboard.press('Enter'); await pg.keyboard.press('Enter');
  assert.equal(await active(pg), 'd'); await done(pg);
});
