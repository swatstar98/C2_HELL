# Before going to production — priorities (Dec 2026)

Goal: launch free on Google Play, build an audience, then sell a cheap campaign to that audience.
This list is ordered by what most affects that goal. ✅ = done in this pass.

## 0. Decide the business shape before the first public build

- **A free app on Google Play can never be switched to paid later.** Your plan (free now, paid campaign later) fits this:
  the money has to come from in-app purchases, and the purchase code for that already exists
  (`c2hell_full`, theatre packs, `c2hell_camp_<id>`).
- ✅ **Decided: the launch is fully free.** No in-app purchases, no ads, everything unlocked (Korea included).
  `npm run aab` (`tools/make_apk.js --release`) now builds with the store **off**; nothing to create in Play Console.
  In Play Console answer "No" to "contains in-app purchases" and "contains ads".
- Later, for the paid campaign: give that campaign `free = N` (missions free before the paywall), create
  `c2hell_camp_<id>` in Play Console, test it with a licence tester, and build with `node tools/make_apk.js --release --store`.
  Note: turning the store on also re-locks the extra theatres and modes behind `c2hell_full`/packs — decide then
  whether those stay free (they should, for people who already have them; see `Store` in `game.js`).
- When you do sell something, test billing with a licence-tester account first: it has never run on a real device.

## 1. Must do before production (blocking)

1. **Play the whole build on 2–3 real Android phones** (one cheap one). Still unchecked: audio unlock,
   back button, edge-to-edge on notch/tablet/foldable, performance on level 12 and endless mode at 4×.
2. **Run one real playtest round** (`PLAYTEST.md`): 5–8 people, missions 1–3, no help. The bot wins every mission,
   which says nothing about whether humans understand the objective or have fun.
3. ✅ **Store screenshots and feature graphic re-shot** (23 Dec, 5 languages): `node tools/store_shots.js`, then `node tools/store_graphic.js <lang>`. Upload them in Play Console.
4. ✅ (Fixed in 1.0.20.) Fix the failing check that comes from the uncommitted arm-minigame work, not from this pass:
   `armgame.*` texts missing in fr/de/pt (27 keys). Run `npm test` and keep it green before each AAB.
5. Playwright's Chromium isn't installed on this PC, so browser tests can't run here without
   `npx playwright install chromium` (or `C2_CHROMIUM` pointing at Edge, as done in this pass).

## 2. Polish that matters for retention (do before or right after launch)

- ✅ **First 60 seconds** (done 23 Dec: START button straight into the basic lesson). A new player opens the app → menu → "Campaigns" → 3 more choices. Send first-time players
  straight into a short guided mission, and only show the full menu afterwards.
- **One clear "next step" on every screen.** The new UI uses a single filled button for the main action; keep that rule
  when adding screens.
- **Endgame hook.** After Korea's epilogue, show what's coming (next campaign, daily challenge streak).
- **Crash/ANR visibility.** You have no crash reporting. At minimum watch Play Console › Android vitals and the
  pre-launch report every release.
- **Ask for a review at a good moment** (after a 3-star mission win, not after a loss) with the Play in-app review API.

## 3. UI: from "looks AI-made" to its own identity — ✅ first pass done

What made it look generic: teal-on-navy glow, rounded cards with an icon tile + subtitle + chevron, emoji as icons,
chamfered "sci-fi" corners, wide-tracked monospace everywhere, centered radial-gradient backgrounds.

What changed (all menus/overlays; gameplay HUD untouched, `style.css` "Identity v3" block at the end):
- Geospatial ops-console look: dark slate panels, 1px borders, small radii, one solid blue for the primary action,
  uppercase micro-labels over values, monospace only for data. No glow, no gradients, no chamfered corners.
- Main menu is map-first: the live radar fills the screen, the command list is a docked panel at the bottom.
- Decorative emoji removed from menu text automatically (`stripPictos` in `game.js`).
- Historical campaign screens switch to the 1950s dossier skin (sepia, typewriter labels, serif body) on top of it.
- Fixed: mission rows in the campaign list rendered a box inside a box (`.mt` class clash) — now `.mtt`.
- Fixed: language buttons overflowing in Settings.

Still to do: the in-game HUD/dock and the store screen keep the old cyan look; the radar backdrop still uses the
green sweep; the app icon and feature graphic should follow the new identity.
Pre-existing bug spotted: some objectives show Spanish asset names in other languages (e.g. "ESCOLTA" in English).

## 4. Korea campaign: real photos — ✅ done

- Every one of the 24 briefings now opens with a period photograph of that battle, with a caption in 5 languages
  and its source (USAF, US Navy, USMC, US Army/NARA, Australian War Memorial — all public domain via Wikimedia Commons).
- Photos also appear in the Historical Archive timeline. Credits screen lists the sources. Provenance per file:
  `hist/img/SOURCES.md`. Total ≈ 1.4 MB, precached for offline play.
- Next: use the same photo in the shareable mission report card (`reportCard`) — strong for social sharing.
