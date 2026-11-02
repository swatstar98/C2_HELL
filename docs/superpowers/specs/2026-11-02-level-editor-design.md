# Player level editor

## Intent

Players have asked for a way to create their own levels. Give them an in-game editor where they pick any area of the world, place allied bases and enemy launch sites, design the waves one by one, and choose what the defender can buy and fly. They can then hand the level to other players.

C2 HELL is an offline Android game (Capacitor, also a PWA). The editor, playing a player-made level, and sharing one must all work with no network and no server. Sharing travels through whatever the players already use: messaging apps, email, a file, or a QR code.

The editor is free for everyone. It is not part of any store unlock.

## Goals

- A four-step editor that fits a portrait phone and also works with a mouse on PC:
  1. **Area**: pan and pinch a whole-world map and frame the battle area. Tap the countries in the frame to set each one as own side, enemy, or neutral. Pick the weather.
  2. **Bases**: place allied assets (HQ/capital, airbase, port) and enemy launch sites on the map. Choose the win condition.
  3. **Waves**: edit wave by wave on a timeline (one bar per wave, height = strength). Each wave has an arrival time, counts of drones, decoys, cruise missiles and ballistic missiles, a source launch site, and a stealth toggle. Waves can be added, duplicated and deleted.
  4. **Arsenal**: starting credits and income. Switch each defense on or off (AAA, SHORAD, SAM-M, ABM, laser, DDG, radar). Set the starting count of each aircraft type (F-16C, F-15E, E-2D, AH-64, KC-46, MQ-9).
- Every step offers **Test play**, which runs the level in the normal game.
- A **Player levels** list holds the player's drafts and imported levels: play, edit, duplicate, delete, share.
- **Sharing is offline**: the Share button opens Android's share sheet with a text code, and the code can also be shown as an on-screen QR code. Import works by pasting the code. File sharing, QR scanning and tap-to-open come in a later phase; see below.
- Import shows a preview card before saving: name, area, wave count, author nickname.
- The whole world is available, not a curated list of areas.
- All new UI text is localized in es, en, fr, de, pt. es and en are mandatory per the project rule.

## Non-goals (v1)

- No online gallery, ratings, leaderboards, or server storage of levels. The existing Cloudflare backend is not involved.
- No scripted events (reinforcements, jamming, surprise attacks), no front lines, no custom unit stats, no multi-level campaigns. These are candidates for later versions.
- No editing of the built-in campaigns or historical missions.
- No era-specific unit sets like the Korea campaign uses. Player levels use the modern roster.

## Anti-goals (failure even if it "works")

- Anything that needs the network to create, share, import or play a level.
- An imported level that crashes the game, freezes it, corrupts the save, or runs script. Imported text is untrusted and the game builds much of its UI with `innerHTML`. Level names, briefings and the author nickname must always be escaped or set as text.
- Making normal play heavier: the world map data must not load at startup.
- A player-made level that grants progression currency (PM), stars, medals or achievements in the main game. That would turn the editor into a farming tool.

## How it fits the existing game

What exists today:

- Missions are data. `histLevel()` in `game.js` turns a mission object (`view: [lat, lon, span]`, `as` assets, `sites`, `goal`, `w` wave recipe, `cr`, `inc`, `fleet`, `def`, `wx`, `stealth`) into the runtime level object. The runtime object has an explicit `waves: [{ t, items: [{ kind, count }], focus }]` list.
- A player-made level should build that runtime level object directly from its own explicit wave list. It should not go through the `w` recipe.
- Goal types already supported: `survive`, `keep` (asset above a health threshold), `evac`, `strike` (destroy N launch sites), `ace` (N air kills). The editor offers all five with their parameters.
- Map data: `maps.js` / `maps2.js` / `maps_hist.js` hold Natural Earth rings (`[lon, lat]`) per country with a side flag `s` (`f` own, `h` hostile, `n` neutral). They total about 130 KB.
- Save export already exists (`exportSave` / `importSave`, `C2H1.` + base64 JSON, with Copy / Share / File buttons in `showSaveTools`). The level code should follow the same pattern and reuse that UI.

### Decisions made with the user

- Four steps in this order: area → bases → waves → arsenal.
- Waves are edited one at a time, not with sliders over a recipe.
- Levels are shared with other players, offline, through codes, files or QR.
- The whole world is available.
- The editor is free, and so is **playing** any player-made level: test play, own levels and received levels. This applies to players who bought nothing. A new mode (e.g. `cfg.mode === 'user'`) gets its own exemption in `newGame()`, like the tutorial, instead of the `Store.modes()` gate. The owner accepts that this lets free players reach any area and any unit through player levels.
- **No real country names anywhere in the editor or in play.** Countries show only by side: own side, hostile, neutral, with generic labels (the existing "HOSTILE" style, plus an equivalent for own side). The world map is shown without political labels. The level name and briefing remain free text written by the author. Country ids in the share code are internal only and never displayed.
- **Sharing in v1 is text-first**: Share sends the code as text through the share sheet, Copy puts it on the clipboard, Import has a paste box, and an on-screen QR code shows the code. **Tap-to-open is nice to have and comes in a later phase**: tapping a link or a `.c2l` file in WhatsApp, email or Files launches C2 HELL at the import preview. The same phase covers sharing as a real file and scanning QR codes with the camera. That phase may add native Capacitor plugins and Android manifest changes (intent filter / file association). v1 must not depend on it.

### Calls I made (not discussed; the user should check these)

- **World map**: a new generated file (e.g. `maps_world.js`) from Natural Earth 50m countries via world-atlas, with coordinates quantized to about 0.01°. It is expected to be roughly 0.4–0.7 MB raw. It is loaded on demand, only when the editor or a player-made level opens, and it is cached by the service worker / bundled in `www/` so it works offline.
- **The level code stores no geometry.** It stores the view frame plus each country's side by a stable country id. The receiver rebuilds the map from its own bundled world file, which keeps codes small (target: well under 1,000 characters).
- **Code format**: prefix `C2L1.` + base64 of deflate-compressed JSON (`CompressionStream('deflate-raw')`, available in Android WebView). The JSON includes a format version so later game versions can migrate it. Newer-format codes are refused with a clear message.
- **Frame size**: limited to a minimum and maximum span, roughly the range the current missions use (about 3° to 14° of longitude), so levels stay readable on a phone.
- **Test play before sharing**: the author's Share button unlocks only after they have won their current version once. Editing locks it again. This is a convenience gate against sharing broken levels, not a guarantee to recipients. Codes are unsigned and can be forged, so the code carries no "verified" flag and import never trusts one.
- **Imported levels**: the Player levels list has two sections, *Mine* and *Received*. A received level can be played and shared again unchanged, keeping its original author. Editing a received level makes a copy under *Mine* with the editor as author and "based on <original author>" kept as a credit line. That copy must be won again before it can be shared.
- **No main-game rewards**: playing a player-made level gives no PM, stars, medals or achievements. The game keeps only a local personal best (win/loss, score, time) per level.
- **Fair, identical play for everyone**: the player's upgrades (`UPG`) and global difficulty setting do not apply to player-made levels. Every defense and aircraft the author enables is available, even if the player hasn't unlocked it in the campaign.
- **Storage**: drafts and imported levels live in their own localStorage key (e.g. `c2hell.levels`), separate from `c2hell.save`. "Delete progress" does not wipe them. Deleting a level asks for confirmation.
- **Text**: one level name (≤ 40 characters), an optional briefing (≤ 280 characters), and the author's nickname. These are free text in the author's language and are not translated.
- **Strict import validation**: unknown fields are dropped and every number is clamped to editor limits. Text is length-capped and stripped of control characters. Any failure gives one friendly error with no partial save.
- **Placement rules**: ports must be on the coast. DDG ships are allowed only if a level has water to place them on. The game warns but does not block other odd placements, such as a launch site inside the player's own country.

### Left to the builder

- Exact numeric limits (wave count, units per wave, number of sites and assets, credit and income ranges, arrival-time range). Use the existing missions as a guide to sensible ranges.
- The editor's internal structure: a new file such as `editor.js` versus sections in `game.js`. Follow the no-framework, no-bundler style.
- How the QR code is generated offline. A small vendored, permissively licensed library is acceptable. In the later phase, if scanning needs camera permission on Android, it must be requested only when the player taps Scan.
- The stable country-id scheme (e.g. Natural Earth ISO_A3 with a fallback for countries that have no code). It must be frozen before the first release, because every shared code depends on it.
- The map interaction details for framing and placing (snap, undo, long-press to delete).
- Test coverage: round-trip encode/decode, fuzzed and malicious imports, a browser test that builds, test-plays and shares a level, and the existing static checks (i18n × 5, file lists in `sw.js` and `tools/build_www.js`).

## Success looks like

- A new player can make a playable three-wave level on a phone in a few minutes without reading instructions.
- A code pasted into WhatsApp on one phone opens the same level on another phone in airplane mode.
- Startup time and normal-play memory do not change noticeably.
