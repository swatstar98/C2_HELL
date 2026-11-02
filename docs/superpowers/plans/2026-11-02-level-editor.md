# Player Level Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Players can build a level anywhere in the world (area → bases → waves → arsenal), test-play it, and share it offline as a text code or on-screen QR code. Player levels are free to make and play.

**Architecture:** There are three new pieces:
- `maps_world.js` is a generated, lazily loaded whole-world country file.
- `level_core.js` holds the pure logic, with no DOM: the level model, validation, the share-code codec, the theater builder and storage. It runs in both Node and the browser, as `window.C2_LEVEL` / `module.exports`.
- A new `EDITOR` section in `game.js` holds the UI. It also adds a `user` game mode that turns a stored level into the runtime level object `newGame()` already consumes. This follows the codebase's no-framework, no-bundler, single-`game.js` style.

**Tech Stack:** Vanilla JS, Canvas 2D, Capacitor 8 (no new native plugins in v1), Node 22 `node:test`, Playwright (existing `tests/lib.js`), Natural Earth via `world-atlas@2` + `topojson-client@3` (dev-only), vendored `qrcode-generator` (MIT).

**Spec:** `docs/superpowers/specs/2026-11-02-level-editor-design.md`

## Global Constraints

- Everything works offline: creating, sharing, importing and playing a level need no network. The Cloudflare backend is not touched.
- Making and playing player levels is free: `cfg.mode === 'user'` skips every `Store` gate.
- No real country names anywhere in the editor or in play. Countries show only by side: own, hostile or neutral. Country ids are internal.
- Player levels grant no PM, stars, medals, achievements, lifetime stats (`p.life`) or `Net.score`. They keep only a local personal best.
- Player levels ignore upgrades (`up = {}`) and the difficulty setting (`diff: 'normal'`). Every unit the author enables is available whatever the player has unlocked.
- Imported text (name, brief, author, basedOn) is untrusted. It is always inserted with `esc()` / `textContent`, never raw into `innerHTML`.
- `maps_world.js` is never loaded at startup. It is loaded only by the editor or a `user` game, and it is precached by `sw.js` and copied by `tools/build_www.js`.
- All new UI strings use the `ue.` key prefix and exist in all five of `lang/es.js`, `en.js`, `fr.js`, `de.js`, `pt.js`. es and en are mandatory, and the existing static i18n tests enforce all five.
- Text limits: name ≤ 40, brief ≤ 280, author ≤ 20 characters. Control characters are stripped.
- Storage key `c2hell.levels`, separate from `c2hell.save`. "Delete progress" leaves it alone.
- Share-code format: `C2L1.` + base64url(deflate-raw(JSON)). The JSON carries `v: 1`. A typical level code is under 1,000 characters.
- v1 has no file share, QR scanning, deep links or intent filters. Those are a later phase.

## Review Focus

1. **Hostile imported text**: a name like `<img src=x onerror=alert(1)>` must render as literal text in the list, the preview card, the briefing and the end screen. *Test: Task 11, `import renders hostile text literally`.*
2. **The wave's chosen launch site is destroyed, or off-frame**: the wave must still spawn from another live site. If no site is alive, the existing "wave suppressed" path runs. It must never throw. *Test: Task 5, `wave with dead source site falls back`.*
3. **Codes from a newer version, truncated, or pasted with surrounding chat text** (e.g. `look: C2L1.xxxx 👍`): the code is extracted when present, and a newer version is refused with `ue.err.newer`. Anything else is refused with `ue.err.bad`, and nothing is saved. *Test: Task 2, `decode tolerates surrounding text / rejects newer / rejects truncated`.*
4. **Frames near the antimeridian or poles**: the frame centre is clamped so the frame stays within lon ±180 and lat ±72. The theater builder never yields NaN coordinates. *Test: Task 3, `theater at frame limits has finite coordinates`.*
5. **localStorage unavailable or full** (private mode, quota): saving fails with the message `ue.err.store` and never throws. Playing a level that is already in memory still works. *Test: Task 4, `store survives throwing storage`.*

---

### Task 1: Whole-world map data, generator and lazy loader

**Files:**
- Create: `tools/make_world_map.js`, `maps_world.js` (generated output, committed)
- Modify: `package.json` (devDeps `world-atlas@^2`, `topojson-client@^3`; script `"world": "node tools/make_world_map.js"`), `sw.js:3` (FILES += `'maps_world.js'`), `tools/build_www.js:4` (FILES += `'maps_world.js'`), `game.js` (add `loadWorld()` near the GEOGRAFÍA section, export on `__C2`)
- Test: `tests/static.test.js`

**Interfaces:**
- Produces: `window.C2_WORLD = { v: 1, c: [{ id: string, b: [minLon, minLat, maxLon, maxLat], r: [[[lon, lat], ...], ...] }] }`, rings `[lon, lat]` with 2 decimals, the same orientation as `maps.js`.
- Produces: `loadWorld(): Promise<object>` in `game.js`. It resolves `window.C2_WORLD`, injecting `<script src="maps_world.js">` once and caching the promise.
- **Frozen country-id scheme**: `id = feature.id` (ISO 3166-1 numeric string from `countries-50m.json`). If that is missing, `id = 'x-' + slug(feature.properties.name)`, where slug is lowercase a–z0–9 with `-`. This must never change after release.

- [ ] **Step 1: Write failing static tests**
```js
test('maps_world.js: whole world, valid and within size budget', () => {
  const src = rd('maps_world.js'); const w = {}; new vm.Script(src).runInNewContext({ window: w });
  const W = w.C2_WORLD; assert.equal(W.v, 1); assert.ok(W.c.length >= 230);
  assert.ok(Buffer.byteLength(src) <= 800 * 1024, 'maps_world.js > 800 KB');
  const ids = new Set(W.c.map(c => c.id)); assert.equal(ids.size, W.c.length, 'duplicate country ids');
  for (const c of W.c) { assert.match(c.id, /^(\d{3}|x-[a-z0-9-]+)$/); for (const r of c.r) for (const p of r) assert.ok(Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90); }
  assert.ok(!/"n"\s*:|name/i.test(src.slice(0, 2000)), 'country names must not ship');
});
test('maps_world.js is lazy: not in index.html, but precached and built', () => {
  assert.ok(!/maps_world\.js/.test(rd('index.html'))); assert.ok(/maps_world\.js/.test(rd('sw.js'))); assert.ok(/maps_world\.js/.test(rd('tools/build_www.js')));
});
```
- [ ] **Step 2: Run** `npm run test:static`. Expected: FAIL (file missing).
- [ ] **Step 3: Implement `tools/make_world_map.js`.** It reads `world-atlas/countries-50m.json`, converts it with `topojson-client.feature`, simplifies each ring with Douglas–Peucker at tolerance 0.03°, drops rings with fewer than 4 points or an area below 0.01°², rounds to 2 decimals, computes bboxes and writes `window.C2_WORLD=` + JSON. It strips names. If the file exceeds 800 KB, raise the tolerance in steps of 0.01° until it fits, and print the final tolerance and size.
- [ ] **Step 4:** `npm i -D world-atlas@2 topojson-client@3 && npm run world`, then add `loadWorld()` and the `sw.js` / `build_www.js` entries.
- [ ] **Step 5: Run** `npm run test:static`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(editor): generated lazy whole-world map`

---

### Task 2: Level model, validation and share-code codec (`level_core.js`)

**Files:**
- Create: `level_core.js`, `tests/level_core.test.js`
- Modify: `index.html` (add `<script src="level_core.js"></script>` before `game.js`), `sw.js`, `tools/build_www.js`

**Interfaces:**
- Produces the level object (v1). Field names are final, because they are the share format:
```js
{ v: 1, name, brief, author, basedOn,          // strings ('' allowed except name)
  view: [latC, lonC, span],                     // span 3..14 (lon degrees)
  wx: 'clear'|'night'|'fog'|'storm',
  sides: { [countryId]: 'f'|'h' },              // absent = neutral
  as: [[type, lat, lon]],                       // type 'capital'|'airbase'|'port'; 1..8, ≥1 capital
  sites: [[lat, lon]],                          // 1..6
  goal: { t:'survive' } | { t:'keep', a, min } | { t:'evac', a } | { t:'strike', n } | { t:'ace', n },
  waves: [{ t, d, x, c, b, s, st }],            // 1..30; t secs 0..600 ascending; d/x/c/b = drone/decoy/cruise/ballistic 0..40; s site index or -1 (any); st 0|1 stealth
  cr, inc,                                      // credits 100..3000 (int), income 0..20 (1 decimal)
  def: ['gun'|'shorad'|'mrad'|'bmd'|'laser'|'ship'|'radar'],
  fleet: { f16, f15e, e2, ah64, tanker, mq9 } } // each int 0..6
```
- Produces on `C2_LEVEL`: `LIMITS`, `blankLevel(): Level`, `validateLevel(raw: any): Level | null` (drops unknown keys and clamps numbers; returns null only if the level is unusable: no capital, no site, no wave or empty name), `canon(level): string` (stable key-sorted JSON), `hashLevel(level): string` (FNV-1a hex of `canon`), `async encodeLevel(level): string`, `async decodeLevel(text): { ok: true, level } | { ok: false, err: 'bad'|'newer' }`.
- Goal invariants: `keep.a` / `evac.a` index into `as`; `keep.min` 10..100; `strike.n` ≤ `sites.length`; `ace.n` 1..40.

- [ ] **Step 1: Write failing tests** in `tests/level_core.test.js` (`const L = require('../level_core.js')`):
  - `validate clamps and drops junk`: a raw level with `cr: 99999`, `waves[0].d: -5`, `extra: 1` and `name: 'a\u0000b'.repeat(50)` → `cr === 3000`, `d === 0`, no `extra`, `name.length === 40`, and no control characters.
  - `validate rejects unusable`: no capital → `null`; `sites: []` → `null`; `waves: []` → `null`.
  - `validate repairs goal`: `keep.a` out of range → `{ t: 'survive' }`; `strike.n: 9` with 2 sites → `n === 2`.
  - `waves sorted and capped`: 40 unsorted waves → 30 waves, ascending `t`.
  - `round trip`: `decodeLevel(await encodeLevel(lv))` deep-equals `validateLevel(lv)`, and the code starts with `C2L1.`.
  - `typical code under 1000 chars`: 3 assets, 3 sites, 12 waves, 6 sides → `code.length < 1000`.
  - `decode tolerates surrounding text`: `'look: ' + code + ' 👍'` → ok.
  - `decode rejects newer`: encode a level with `v: 2` (bypassing validation) → `{ ok: false, err: 'newer' }`.
  - `decode rejects truncated / garbage`: `code.slice(0, -10)`, `'C2L1.!!!'` and `''` → `err: 'bad'`.
  - `hash ignores key order`: same level with keys reordered → same `hashLevel`.
- [ ] **Step 2: Run** `node --test tests/level_core.test.js`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `level_core.js`** as a UMD-style IIFE (`typeof module !== 'undefined' ? module.exports = api : window.C2_LEVEL = api`). Use `CompressionStream` / `DecompressionStream('deflate-raw')`, which are global in Node 22 and Android WebView. Use base64url without padding. Extract the code with `/C2L1\.[A-Za-z0-9_-]+/`.
- [ ] **Step 4: Run** the tests. Expected: PASS. Add the file to `index.html`, `sw.js` and `build_www.js`, then run `npm run test:static` and expect PASS.
- [ ] **Step 5: Commit** `feat(editor): level model, validation and share codec`

---

### Task 3: Theater builder and map helpers

**Files:**
- Modify: `level_core.js`, `tests/level_core.test.js`

**Interfaces:**
- Consumes: the `C2_WORLD` shape (Task 1), `Level` (Task 2).
- Produces `clampView([lat, lon, span]): [lat, lon, span]`. Span is clamped to 3..14, the latitude centre is kept so the frame's top and bottom stay within ±72, and the longitude centre so its sides stay within ±180.
- Produces `worldTheater(level, world, H): T`. `T` is the object `loadTheater()` accepts:
  - `{ id: 'user', real: false, latC, lonC, lonSpan, kx: 1000/span, ky: kx/cos(latC), countries, assets, sites: [] }`;
  - `countries` = only the world countries whose bbox intersects the frame expanded by 50%, each `{ n: id, es: '', s: level.sides[id] || 'n', r }`;
  - `assets` = `level.as` mapped to `{ id: 'a'+i, name: 'ue.as.'+type, type, lat, lon, owner: null }`.
- Produces `pointSide(T, lat, lon): 'f'|'h'|'n'|null`, where `null` means water.
- Produces `isCoast(T, lat, lon): boolean`. The point is on land, and at least one of 8 probes at 0.15° distance is water.
- Produces `hasWater(T): boolean`. Any point of a 12×12 grid over the frame is water.

- [ ] **Step 1: Write failing tests** using a tiny fixture world: two square "countries" `'001'` and `'002'` sharing a border, with sea to the east.
  - `theater keeps only nearby countries`: a third country far away is excluded.
  - `sides default neutral`: `sides: { '001': 'f' }` → `'001'` is `'f'` and `'002'` is `'n'`.
  - `no names in theater`: every `country.es === ''`.
  - `pointSide / isCoast / hasWater`: on the eastern shore `isCoast` is true; in the middle of `'001'` it is false; in the sea `pointSide` is `null`.
  - `theater at frame limits has finite coordinates`: `clampView([89, 179, 20])` → span 14, the frame inside ±72 / ±180, and every projected point finite.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** these, reusing the same ray-cast as `inPoly` in `game.js`, duplicated in `level_core.js` because it must run in Node.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(editor): build theaters from the world map`

---

### Task 4: Level storage

**Files:**
- Modify: `level_core.js`, `tests/level_core.test.js`

**Interfaces:**
- Produces `makeStore(storage = localStorage)` → an object with these methods:
  - `list(): { mine: Rec[], recv: Rec[] }`, newest first;
  - `get(key)`;
  - `put(rec): boolean` (false if storage throws);
  - `remove(key)`;
  - `duplicate(key): Rec`;
  - `importLevel(level): Rec`, which goes to `recv`; if the same `hashLevel` is already stored it returns the existing record;
  - `editCopy(key): Rec`, which turns a received level into a `mine` copy with `author` = the player's nickname, `basedOn` = the original author, and `wonHash` cleared;
  - `markWon(key)`, which sets `wonHash = hashLevel(rec.level)`;
  - `canShare(rec)`: `rec.origin === 'recv' || rec.wonHash === hashLevel(rec.level)`;
  - `recordBest(key, { win, score, t })`.
- `Rec = { key, origin: 'mine'|'recv', level, wonHash, best: { win, score, t } | null, updated }`. It is stored as JSON under `c2hell.levels` as `{ v: 1, recs: Rec[] }`. At most 100 records; `put` refuses beyond that, returning false.
- The nickname comes from the existing save if there is one (the same field the leaderboard uses). Otherwise it is `''`.

- [ ] **Step 1: Write failing tests** with an in-memory storage stub:
  - `mine vs recv`: put a mine record and import a received one → `list()` splits them correctly.
  - `editing locks sharing`: `markWon(k)` → `canShare` is true; change `level.waves[0].d` and `put` → `canShare` is false.
  - `received share as-is`: an imported record → `canShare` is true.
  - `editCopy credits author`: the original author `'Ana'` → the copy has `basedOn: 'Ana'`, `origin: 'mine'` and `wonHash: null`.
  - `import dedupes`: importing the same level twice → one record.
  - `store survives throwing storage`: a stub whose `setItem` throws → `put` returns false and nothing throws; with `getItem` throwing, `list()` returns empty lists.
  - `corrupt storage`: `getItem` returns `'{'` → empty lists, no throw.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(editor): local level storage`

---

### Task 5: `user` game mode

**Files:**
- Modify: `game.js`, including `newGame()` (line 279 store gate), `buildModeLevel()` (line 2651), `endMode()` (line 2662), dock filters (lines 953, 1797, 1811), `spawnWave()` (around line 1190), the `loadTheater` label pass (line 111), and the `__C2` export
- Modify: `lang/*.js` (`ue.as.capital|airbase|port`, `ue.site`, `map.own`, end-screen keys)
- Test: `tests/game.test.js`

**Interfaces:**
- Consumes: `worldTheater`, `makeStore`, `Level`, `loadWorld()`.
- Produces `userLevel(cfg: { mode: 'user', level, key?, back? }): lv`. The runtime level object has:
  - `tobj` = `worldTheater(...)`;
  - `siteList` = `sites.map((p, i) => [tr('ue.site', { n: i + 1 }), p[0], p[1]])`;
  - `nSites`;
  - `waves` = `level.waves.map(w => ({ t: w.t, items: [...nonzero {kind,count}], site: w.s, stealth: !!w.st }))`;
  - `goal`, `credits: cr`, `income: inc`, `fleet`, `weather: wx`, `diff: 'normal'`, `evasive: 0`, `events: []`, `rule: null`, `pmMul: 0`, `siteDef: .05`, `lim: 1`, `n: 99`, `spawnWin: 236`;
  - `allow = { sam: Set(def), air: Set(keys of fleet with count > 0) }`;
  - `user: { key }`;
  - `name` = `level.name`.
- Produces `startUserLevel(level, opts): Promise<void>`, which awaits `loadWorld()` and then calls `newGame(1, { mode: 'user', level, ...opts })`.
- `newGame`: `cfg.mode === 'user'` skips the store gate, as the tutorial does, and uses `up = {}`.
- Dock filters: skip `D` when `G.lv.allow` exists and does not contain `D.id`.
- `spawnWave`: if `w.site >= 0` and `G.sites[w.site]` is alive, every item uses that site. Otherwise it falls back to the current random choice of a live site. `detectionMultiplier` = `w.stealth ? .45 : existing`.
- Labels: in `loadTheater`, when `T.id === 'user'`, the largest visible `'f'` country gets the label `tr('map.own')`, alongside the existing single `HOSTILE` label. Every other country keeps `noLab`.
- `endMode`: `G.mode === 'user'` → `endUser(win)`. It computes `score` the same way, calls `store.recordBest`, calls `store.markWon(key)` on a win, and adds no PM, life stats, `checkAch` or `Net.score`. It shows the end screen with Retry and Back. Back returns to the editor if `cfg.back === 'editor'`, otherwise to the levels list.

- [ ] **Step 1: Write failing browser tests** in `tests/game.test.js`, using a fixture level built in the page (Iberia frame `[40, -3.7, 10]` with Spain `'724'` set to `f`, two sites, five waves):
  - `user level plays to the end with no NaN`: use the `play()` harness with a new `spec.user`. Expect `over` or `max` steps, `bad` empty and `threats > 0`.
  - `user level is free`: `page(... , { store: true })` with nothing bought → `newGame` starts, and the store overlay is not shown.
  - `only allowed units in dock`: `def: ['gun', 'radar']` → dock cards are exactly `gun` and `radar`. Fleet `{ e2: 1 }` with `n: 99` → `ship` is not shown, because it is not allowed.
  - `no rewards`: `p.cp`, `p.life.played` and `Object.keys(p.ach).length` are unchanged after a win (force it with `endMode(true)`).
  - `upgrades ignored`: a save with `up.budget = 5` → `G.credits === level.cr`.
  - `wave with dead source site falls back`: kill site 0 before wave 1, which has `s: 0` → threats spawn from site 1 with no errors. With all sites dead → log `log.waveSupp` and no throw.
  - `no real names on map`: every `MAP.countries` entry has `es === ''`. The visible labels are only `tr('map.hostile')` / `tr('map.own')`.
  - `world map lazy`: before `startUserLevel`, `window.C2_WORLD` is undefined; after it, it is defined.
- [ ] **Step 2: Run** `node --test tests/game.test.js`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the interfaces above, and add the i18n keys in all five languages.
- [ ] **Step 4: Run** `npm test`. Expected: PASS, with no regressions in the existing levels and missions.
- [ ] **Step 5: Commit** `feat(editor): user game mode`

---

### Task 6: Player levels list and editor shell

**Files:**
- Modify: `game.js` (new `EDITOR` section), `style.css`, `lang/*.js`
- Test: `tests/game.test.js`

**Interfaces:**
- Produces `showUserLevels(tab = 'mine')`, an overlay with these parts:
  - tabs: *Mine* and *Received*;
  - buttons: **New level** and **Import**;
  - one row per record: name, author, wave count, personal best;
  - row actions: Play, Edit (on a Received row, Edit is `editCopy` first), Duplicate, Share (disabled with the hint `ue.share.locked` when `!canShare`), Delete (with a confirmation).
- Produces `showEditor(key, step = 1)`. It keeps the working copy in module state `ED = { key, level, step, dirty }` and shows a step header ("1 / 4"), Back / Next and a **Test play** button on every step. It saves to the store on every step change and on leaving the editor.
- The editor header has a **Name** field (required, ≤ 40) and a **Briefing** button that opens a textarea (≤ 280). Both are plain `<input>` / `<textarea>` with `maxlength` set. On a `user` game start, the brief shows through the existing `banner()` / `setHint()` path with `esc()` applied.
- Main menu: add the tile `tile('editor', tr('m.editor'), 'utility', tr('m.editor.sub'))` to `.menu-utility` in `showMenu()`. It is never store-locked.
- Test play calls `startUserLevel(ED.level, { key, back: 'editor' })`.

- [ ] **Step 1: Write failing browser tests:**
  - `editor tile in menu, free`: with `{ store: true }` and nothing bought, clicking `[data-a=editor]` opens the list with no store overlay.
  - `name required`: clearing the name → Next and Test play are disabled with the hint `ue.name.need`.
  - `new → saved draft`: New level, then Back → the Mine tab shows one row, and `localStorage['c2hell.levels']` has one record.
  - `delete asks first`: Delete → a confirmation appears; Cancel → the row stays.
  - Extend the existing `arranque limpio y sin claves` test so it also opens `showUserLevels()` and `showEditor()`, so i18n gaps fail in all five languages.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Steps 1–4 render as placeholders for now.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(editor): player levels list and editor shell`

---

### Task 7: Step 1, Area

**Files:** Modify `game.js` (EDITOR), `style.css`, `lang/*.js`. Test: `tests/game.test.js`

**Interfaces:**
- Consumes: `loadWorld`, `clampView`, `worldTheater`.
- Behaviour:
  - A full-width canvas shows the world in equirectangular projection, with a fixed frame overlay at the portrait aspect of the play map.
  - Pinch, wheel and drag pan and zoom the world under the frame. Zoom maps to `span`, clamped through `clampView`.
  - Tapping a country inside the frame cycles neutral → own → hostile → neutral, and writes `level.sides[id]`.
  - Colours match the in-game sides. No country names are drawn.
  - A weather selector offers the four `wx` values.
  - **Next** requires at least one own-side and one hostile country in the frame. Otherwise it shows the hint `ue.area.needSides`.
- Expose `edTapLatLon(lat, lon)` and `edSetView(view)` on `__C2` for tests.

- [ ] **Step 1: Write failing tests:**
  - `tap cycles side`: tapping a point inside Spain three times goes `'f'` → `'h'` → absent.
  - `frame clamps`: `edSetView([85, 179, 30])` → the stored view equals `clampView` of it.
  - `next needs both sides`: only own-side countries set → Next stays on step 1 and shows the hint.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(editor): area step`

---

### Task 8: Step 2, Bases and goal

**Files:** Modify `game.js`, `style.css`, `lang/*.js`. Test: `tests/game.test.js`

**Interfaces:**
- Consumes: `worldTheater`, `pointSide`, `isCoast`.
- Behaviour:
  - The map shows the framed theater, drawn with the game's own `loadTheater` projection.
  - Tool row: ★ HQ, ✈ Airbase, ⚓ Port, ◆ Launch site, ✕ Erase. Tap to place; tap a symbol with Erase to remove it.
  - Placement rules:
    - HQ, airbases and ports go on land; ports must also pass `isCoast`, otherwise the toast `ue.err.coast` appears and nothing is placed;
    - launch sites may go anywhere in the frame;
    - placing a launch site on own-side land, or an allied asset on hostile land, places it and shows the warning toast `ue.warn.side`;
    - the limits come from `LIMITS`.
  - Goal selector: survive / keep (pick asset + min %) / evac (pick asset) / strike (n) / ace (n). Its parameters are bounded by the Task 2 invariants.
  - **Next** requires at least one HQ and one launch site.
- Expose `edPlace(tool, lat, lon)` for tests.

- [ ] **Step 1: Write failing tests:**
  - `port must be coastal`: `edPlace('port', …)` inland in Spain → refused, `as` unchanged. On the Valencia shore → added.
  - `site on own land warns but places`.
  - `limits`: a ninth asset is refused.
  - `goal keep index follows deletes`: the goal keeps asset 2, then asset 1 is erased → the goal still points at the same asset, or resets to survive if that asset was erased.
- [ ] **Step 2–4:** Run, implement, run.
- [ ] **Step 5: Commit** `feat(editor): bases and goal step`

---

### Task 9: Step 3, Waves timeline

**Files:** Modify `game.js`, `style.css`, `lang/*.js`. Test: `tests/game.test.js`

**Interfaces:**
- Behaviour:
  - A timeline shows one bar per wave. Bar height is the wave's threat points, using the existing weights `{ drone: 1, decoy: .5, cruise: 4, ballistic: 8 }`.
  - Tapping a bar selects that wave. The card edits arrival time (step 10 s), the four counts (‹ › steppers, 0..40), the source (*Any* or site 1..n) and stealth.
  - Buttons: **+ Wave**, which appends a copy of the last wave with `t + 30`; **Duplicate**; **Delete**, disabled when only one wave is left.
  - Changing a wave's time re-sorts the waves, and the selection follows the edited wave.
  - New levels start with three default waves: `t` 10/60/110, with 4/6/8 drones.
  - A wave with all counts at 0 cannot leave the step (hint `ue.wave.empty`).
- Expose `edWave(i, patch)` for tests.

- [ ] **Step 1: Write failing tests:**
  - `default waves`: a new level has 3 waves with the values above.
  - `retime re-sorts and keeps selection`.
  - `cap 30 waves`: the 31st "+ Wave" is disabled.
  - `empty wave blocks next`.
  - `source picker lists sites`: with 3 sites → options Any, 1, 2, 3. After a site is deleted in step 2, waves pointing at it reset to Any.
- [ ] **Step 2–4:** Run, implement, run.
- [ ] **Step 5: Commit** `feat(editor): wave-by-wave step`

---

### Task 10: Step 4, Arsenal and test-play loop

**Files:** Modify `game.js`, `style.css`, `lang/*.js`. Test: `tests/game.test.js`

**Interfaces:**
- Behaviour:
  - Credits stepper (step 20) and income stepper (step 0.2).
  - Defense chips toggle membership of `def`. **DDG** is disabled with the hint `ue.ddg.noWater` unless `hasWater(T)` and there is at least one port.
  - Aircraft steppers 0..6. Aircraft need at least one airbase; otherwise the steppers are disabled with the hint `ue.air.noBase`.
  - At least one defense must be enabled.
  - **Test play** works from any step, once steps 1–2 minimums are met. Otherwise the button explains what is missing.
  - A win while testing marks the level as won (`markWon`), and the end screen shows **Share** right away.
  - Any edit after that relocks Share, which the store handles through `canShare`.

- [ ] **Step 1: Write failing tests:**
  - `ddg needs water and port`: a frame with no sea → the DDG chip is disabled.
  - `test play then win unlocks share`: run Test play, force `endMode(true)` → the list row's Share is enabled. Edit one wave count → Share is disabled.
  - `loss keeps share locked`.
- [ ] **Step 2–4:** Run, implement, run.
- [ ] **Step 5: Commit** `feat(editor): arsenal step and test-play loop`

---

### Task 11: Share and import

**Files:**
- Create: `vendor/qrcode.js` (qrcode-generator, MIT, with its licence header kept)
- Modify: `game.js`, `index.html` (no script tag for the QR library; it is lazy-loaded like the world map), `sw.js`, `tools/build_www.js` (copy `vendor/`), `lang/*.js`, `privacy.html` only if its wording claims no user content can be shared (check it; edit only if it is inaccurate)
- Test: `tests/game.test.js`

**Interfaces:**
- Produces `showShareLevel(key)`. It reuses the layout of `showSaveTools` and shows:
  - the code in a read-only textarea;
  - **Copy** (`navigator.clipboard.writeText`, with a fallback that selects the text);
  - **Share** (`navigator.share({ title: 'C2 HELL', text: tr('ue.share.msg', { name }) + '\n' + code })`; when sharing is unavailable it shows `msg(tr('sv.noShare'))`);
  - a QR code drawn to a canvas (error correction level M) after lazily loading `vendor/qrcode.js`.
- Produces `showImportLevel()`. It has a paste box and **Read**. On success, a preview card shows the name, author, `basedOn`, wave count, a mini-map of the frame with own/hostile tint, and the allowed units, then **Save** and **Play now**. On failure it shows the error key `ue.err.bad` / `ue.err.newer`. Nothing is stored until Save or Play.
- All untrusted text goes through `esc()` or `textContent`.

- [ ] **Step 1: Write failing tests:**
  - `share → import round trip in a second context`: build and win a level in context A and read the code from the textarea. In a fresh context B, which has no `C2_WORLD` loaded yet and is offline (`context.setOffline(true)` after the first load and service-worker install), paste, Save, then Play → the game starts, and `G.lv.waves.length` matches.
  - `import renders hostile text literally`: a level named `<img src=x onerror="window.__xss=1">` → after the preview, the list, the briefing and the end screen, `window.__xss` is undefined, and the row's text content equals the raw name.
  - `bad code message`: pasting `hello` → the `ue.err.bad` text is shown and the store is unchanged.
  - `qr renders`: the canvas exists and has non-zero width after the library loads.
- [ ] **Step 2–4:** Run, implement, run.
- [ ] **Step 5: Commit** `feat(editor): offline share and import`

---

### Task 12: Docs, full suite and device check

**Files:** Modify `README.md` (modes list, plus a short "Editor de niveles" section in Spanish, matching the README), `DESIGN.md` (architecture bullets for `level_core.js`, `maps_world.js` and the `user` mode), `CHANGELOG.md`

- [ ] **Step 1: Run** `npm run lint && npm test`. Expected: all PASS.
- [ ] **Step 2: Run** `C2_FULL=1 npm test`. Expected: PASS.
- [ ] **Step 3:** `npm run apk`, install the APK on an Android phone, turn on airplane mode, build a 3-wave level, win it, Share to a messaging app, and import it on a second device (or a clean install). Expected: it works end to end with no network.
- [ ] **Step 4:** Measure cold-start time to the menu before and after this change on the same device. Expected: within ±5%, since `maps_world.js` is not loaded at startup.
- [ ] **Step 5: Commit** `docs: level editor`

---

## Later phase (not in this plan)

Tap-to-open links and `.c2l` files (Android intent filter / App Links, `appUrlOpen`), real file sharing, and QR camera scanning. These may add Capacitor plugins and manifest changes, and get their own spec and plan.
