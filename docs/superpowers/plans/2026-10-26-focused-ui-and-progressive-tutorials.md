# Focused UI and Progressive Tutorials Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce default HUD clutter, make aircraft readouts optional, and teach game mechanics through three sequential short tutorials.

**Architecture:** Extend the existing `infoDensity` setting rather than adding a second preference. Keep the tutorial hub, lesson definitions, progress migration, and coach flow in `game.js`; keep responsive presentation in `style.css` and all new copy in the five existing locale dictionaries.

**Tech Stack:** Vanilla JavaScript, CSS, existing `SET` save preference, existing i18n dictionaries, Playwright/Chromium for manual viewport review.

**Spec:** `docs/superpowers/specs/2026-10-26-focused-ui-and-progressive-tutorials-design.md`

## Global Constraints

- Preserve the current browser/mobile stack and save format; do not add dependencies.
- Keep the existing full-information view available to users who choose it.
- Keep all user-facing strings in `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, and `lang/pt.js`.
- Do not add or run automated tests unless the user asks.

## Review Focus

- Old saves with `tutDone` must not make returning players repeat previously completed mechanics.
- Skipping a lesson must preserve campaign access without silently unlocking later lessons.
- A missing or off-map coach target must still leave its card visible and usable.
- A selected aircraft with no missile weapon must not display a misleading missile count.
- Small viewport and safe-area geometry must keep the coach away from the requested action.

---

### Task 1: Focused information and optional aircraft readouts

**Files:**
- Modify: `game.js`
- Modify: `style.css`
- Modify: `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`

**Interfaces:** Uses existing `SET.infoDensity` values `focused` and `full`; does not add a new preference.

- [x] Default new saves to focused information and retain saved explicit `full` choices.
- [x] In focused mode, hide secondary panel rows/progress bars and nonessential aircraft home/fuel-bar details while preserving headings, statuses, and action buttons.
- [x] Render fuel percentage and missile count beside airborne aircraft symbols in full mode and beside the selected aircraft symbol in focused mode.
- [x] Adjust all five Accessibility labels to describe focused versus full detail in plain language.
- [x] Manually inspect selected and unselected aircraft in focused/full modes on narrow and wide viewports.

### Task 2: Sequential mini-tutorials

**Files:**
- Modify: `game.js`
- Modify: `style.css`
- Modify: `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`

**Interfaces:** `showTutorials(back)` opens the lesson hub; `startTutorial(id)` starts one of `basic`, `air`, or `spectrum`; `SET.tutorialProgress` records completion.

- [x] Define three short lesson records and their step arrays: basic defense/coverage, air sortie planning/interception, and selective EMCON/APP-6 identification.
- [x] Give each lesson its own deterministic fleet/wave configuration and make completion unlock only the next lesson.
- [x] Migrate legacy `tutDone` saves as completed through all three lessons; keep skip distinct from completion.
- [x] Add a lesson hub with descriptions, locked/available/completed states, replay, and localized actions.
- [x] Route campaign first-run, Help, Settings, and the level training card to the hub; preserve a direct route to campaign after skip.
- [x] Manually inspect the lesson hub and first action step; verify the initial unlock order and campaign path. Full completion of each lesson was not automated.

### Task 3: Mobile-safe coach placement

**Files:**
- Modify: `game.js`
- Modify: `style.css`

**Interfaces:** Coach target providers continue returning screen rectangles; `coachLayout()` places the card inside `#mapwrap` without intersecting the active target.

- [x] Measure the available map area and coach card; choose the top or bottom placement that avoids the active target.
- [x] Keep coach-card background pointer-transparent while leaving Next/Skip buttons interactive.
- [x] Manually inspect the SHORAD dock action at 320×568 and review initial coach placement at 320×568, 360×640, 450×800, and 1280×800.

### Task 4: Map-first radar controls and event history

**Files:**
- Modify: `index.html`
- Modify: `game.js`
- Modify: `style.css`
- Modify: `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`

**Interfaces:** The existing `log()` function writes to a 12-entry `LOGBUF`; `setEventLogOpen(open)` controls the optional log drawer; map picking uses `pickEntity()` and `toggleEmit()`; the information card uses the existing NTDS font and `emRange()`/`emitTxt()`.

- [ ] Add a localized, icon-only event-history control. Keep the drawer closed by default and render recent entries with their existing warning/status classes.
- [ ] Add compact `R·ON`, `R·OFF`, `R·JAM`, or `R·DMG` tags next to emitting unit and asset symbols while preserving the existing NTDS glyphs for every tactical contact.
- [ ] Use compact header and dock icons/counts on narrow screens, with localized accessible names.
- [ ] On a radar-emitter map target, toggle emission on a short tap and show a clamped information card after 460 ms without movement. Cancel the hold on map drag, pinch, or pointer cancel; do not toggle from a long press.
- [ ] Manually inspect the event drawer, radar status tags, and short/long touch behavior on 320×568, 360×640, and 390×844 viewports; check that the card remains inside the map and does not block the target.

