# Focused UI and progressive tutorials

## Intent

Reduce persistent screen clutter and let players opt into full information. Replace the single long guided run with short lessons that introduce command mechanics in stages. Keep essential actions easy to reach on small phones.

## Goals

- Make the focused information layout the default while retaining a full-information option in Accessibility settings.
- In focused mode, keep aircraft panels and roster chips concise; allow the selected aircraft's fuel and missiles to appear beside its map symbol. In full mode, show readouts for every airborne aircraft.
- Reposition tutorial coach cards within the map's free area so they avoid the highlighted target on different viewport sizes. Coach text must not intercept map taps.
- Offer three short lessons in order: basic defense and coverage; aircraft sortie planning and interception; selective radar silence and APP-6 symbols.
- Unlock each next lesson after completing the previous one, while allowing completed lessons to be replayed and the tutorial to be skipped.
- Keep all new player-facing copy localized in Spanish, English, French, German, and Portuguese.

## Non-goals

- Remove any game mechanics, aircraft, telemetry, or current controls.
- Redesign the campaign, mission, or pause-menu layouts beyond the tutorial entry point.
- Add dependencies or alter simulation balance.

## Product decisions

- The existing `infoDensity` preference becomes the visible detail control: `focused` is the default and hides secondary details; `full` restores them.
- Focused mode keeps primary names, status, and action buttons visible. The user can opt into full detail from Accessibility settings.
- Aircraft map readouts show fuel percentage and remaining missiles in full mode, and for the selected aircraft in focused mode.
- Legacy saves that already completed the old combined tutorial count all three new lessons as completed; fresh saves unlock lessons sequentially.
- A completed lesson unlocks its successor; skipping still permits campaign access but does not unlock the successor.

## Implementation outline

- Extend the existing focused/full rendering preference across the selected panel, air roster, map aircraft symbols, and event log.
- Add a tutorial hub with lesson descriptions, completion state, and sequential lock state.
- Give each lesson a small deterministic scenario and its own coach steps.
- Place the coach card in the map's available top/bottom space, select the placement that does not intersect the current target, and pass pointer input through its background.

## Acceptance

- A fresh save opens with focused information and can switch to full detail.
- Aircraft readouts are legible beside symbols when enabled and remain visible for a selected aircraft.
- Each of the three lessons introduces only its planned mechanics and unlocks the next lesson only on completion.
- At 320×568, 360×640, 450×800, and desktop viewport sizes, the coach card does not cover the target control or consume map taps.
- Existing save progress and five-language coverage remain valid.

## Map-first HUD clarification (approved 2026-10-26)

- Keep the game's real Natural Earth geography and existing NTDS symbology.
- Use NTDS land-friend glyphs for radar emitters and ground defenses; do not substitute APP-6 frames or custom radar pictograms.
- Put compact radar state (`R·ON`, `R·OFF`, `R·JAM`, or `R·DMG`) beside the map symbol, with state color.
- Hide the scrolling event log during play by default. Open its recent history from a small map action button; keep the most recent 12 entries available.
- On an emitter symbol, a short tap toggles emission and a 460 ms press opens a compact, map-anchored information card. Movement and pinch gestures cancel the long press.
- On narrow screens, replace repeated HUD and dock labels with compact icons and counts while retaining localized accessible names.
