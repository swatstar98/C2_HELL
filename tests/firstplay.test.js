// Primera partida: del menú a la lección con un toque, y las tres lecciones aéreas se completan tocando SOLO lo que se señala.
const { test, describe, before, after } = require('node:test'), assert = require('node:assert/strict'), { serve, browser, open } = require('./lib');
let S, B; before(async () => { S = await serve(); B = await browser(); }); after(async () => { await B.close(); S.close(); });

async function play(pg, touch) {
  const seen = [], end = Date.now() + 50000; let last = '', taps = 0;
  while (Date.now() < end) {
    const s = await pg.evaluate(() => {
      const q = __C2.coachStep(); if (!q) return null; const h = document.querySelector('#hint'), c = document.querySelector('#coach-card').getBoundingClientRect();
      return { ...q, hint: !h.classList.contains('hidden'), card: { x: c.x, y: c.y, w: c.width, h: c.height } };
    });
    if (!s) return seen;
    if (s.id !== last) { seen.push(s.id); last = s.id; taps = 0; }
    assert.equal(s.hint, false, s.id + ': ningún aviso compite con la lección');
    if (s.info) await pg.evaluate(() => { const b = document.querySelector('#coach [data-a=cnext]'); if (b) b.click(); });
    else if (s.act && s.r) {
      const x = s.r.x + s.r.w / 2, y = s.r.y + s.r.h / 2, k = s.card;
      assert.ok(!(x > k.x && x < k.x + k.w && y > k.y && y < k.y + k.h), s.id + ': la tarjeta de la lección no tapa lo que señala');
      assert.ok(++taps <= 12, s.id + ': tocar lo señalado no hace avanzar la lección');
      if (touch) await pg.touchscreen.tap(x, y); else await pg.mouse.click(x, y);
    } else if (s.wait) await pg.evaluate(() => { for (let i = 0; i < 10; i++) __C2.step(1 / 20); });
    await pg.waitForTimeout(130);
  }
  assert.fail('la lección no termina; pasos: ' + seen.join(' '));
}
describe('lecciones', { concurrency: 3 }, () => { for (const [w, h, lang, touch] of [[360, 640, 'es', true], [412, 915, 'en', true], [360, 640, 'de', false]])
  test(`primera partida · ${w}x${h} · ${lang} · ${touch ? 'dedo' : 'ratón'}`, async () => {
    const pg = await open(B, S.url, 'nointro&lang=' + lang, { w, h });
    assert.equal(await pg.locator('.menu .hero').count(), 1, 'un solo botón principal');
    await pg.click('.menu .hero');
    assert.deepEqual(await play(pg, touch), ['intro', 'sam', 'gun', 'start', 'wait', 'symbols', 'sel']);
    for (const lesson of ['air', 'spectrum']) {
      await pg.evaluate(l => { __C2.showTutorials(); document.querySelector(`[data-lesson=${l}]`).click(); }, lesson);
      const seen = await play(pg, touch); assert.equal(seen[seen.length - 1], 'int', lesson);
    }
    await pg.evaluate(() => __C2.showMenu());
    assert.equal(await pg.locator('[data-a=first]').count(), 0, 'después, el menú normal'); assert.equal(await pg.locator('.menu .hero').getAttribute('data-a'), 'campaigns');
    assert.deepEqual(pg.errs, []); await pg.context().close();
  });
});
test('colocar en un sitio no válido avisa en pantalla', async () => {
  const pg = await open(B, S.url, 'nointro&lang=en');
  await pg.evaluate(() => { __C2.newGame(1); });
  await pg.locator('.card[data-id=shorad]').click();
  const p = await pg.evaluate(() => { const a = __C2.G.assets[0], v = __C2.view, b = document.querySelector('#mapwrap canvas').getBoundingClientRect(); return { x: b.x + a.x * v.s + v.ox, y: b.y + a.y * v.s + v.oy }; });
  await pg.mouse.click(p.x, p.y);
  assert.ok(await pg.locator('#toasts .warn').count()); await pg.context().close();
});
