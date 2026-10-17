# Spain vs England Campaign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a replayable modern Spain-versus-England campaign with distinct side branches, performance-gated routes, stealth waves, frigates, carriers, and explicitly assigned Ceuta, Melilla, and Gibraltar objectives.

**Architecture:** Add a focused fictional-campaign data file and reuse the existing mission simulation, briefing, and save systems. Extend campaign progression with graph prerequisites and outcome gates, while leaving the existing Korean campaign's linear progression untouched. Add a separate main-menu entry and side picker; use the Iberia geography already loaded by `maps.js`.

**Tech Stack:** Vanilla JavaScript, HTML, CSS, existing localStorage save format, existing English/Spanish localization.

**Spec:** `docs/superpowers/specs/2026-10-17-spain-england-campaign-design.md`

## Global Constraints

- Keep C2 HELL's existing air-defense gameplay and current browser/Capacitor support.
- Do not add third-party dependencies.
- Keep the existing Korean historical campaign accessible and behaviorally unchanged.
- Treat all story events as fictional; identify the mode as fiction in the campaign introduction.
- Use Spain's F/A-18M (EF-18M/C.15M), Eurofighter Typhoon (C.16), F-100 Álvaro de Bazán-class frigate, and LHD Juan Carlos I (L-61) with AV-8B+ air group; label the L-61 as an LHD.
- Use British Typhoon FGR4, F-35B Lightning, Queen Elizabeth-class carrier, Type 45 destroyer, and Type 23 Duke-class frigate; do not label Type 45 ships as frigates.
- Set Ceuta and Melilla ownership to Spain and Gibraltar ownership to England in the campaign data.
- Keep new player-facing copy in English and Spanish; other locales use the existing English fallback.
- Preserve all user data and unrelated working tree changes.

## Review Focus

- Existing linear historical missions must still unlock only after their immediate predecessor succeeds; keep their current unlock rule in `histUnlocked`.
- Replaying a mission after unlocking a branch must not erase progress or best scores; preserve old star records and add outcome tags in Task 2.
- Old save files without campaign progress must load with both new side trees at mission 1; keep the existing lazy `histGet` defaults in Task 2.
- Both branches can reach their final missions even if the player chooses either route; encode complete predecessor paths and `requiresAny` convergence in Task 1/2.
- Location ownership is data, not a consequence of the player-selected side; assert those exact values in the campaign definition during Task 1 review.

---

### Task 1: Add fictional Iberia campaign content

**Files:**
- Create: `hist/spain_england.js`
- Modify: `index.html`

**Interfaces:**
- Produces `window.C2_HIST.iberia_spain`, `window.C2_HIST.iberia_england`, and `window.C2_HMAPS.iberia` before `game.js` loads.
- Each campaign uses the existing campaign shape (`map`, `missions`, `chapters`, `era`) and adds `fictional`, `side`, and per-mission metadata. Mission `n` equals its array index plus one; `requires` lists all prerequisite mission numbers, `requiresAny` lists alternate prerequisites for convergence, `outcomes` maps a successful star result to one or more saved tags, and `route: { from, tag }` gates a mission on a saved tag. Location assets carry `owner` explicitly.
- Spain's roster names F/A-18M (EF-18M/C.15M), Eurofighter Typhoon (C.16), AV-8B+ embarked on L-61, F-100-class Álvaro de Bazán frigates, and Juan Carlos I as an LHD.
- England's roster names RAF Typhoon FGR4, F-35B Lightning, Queen Elizabeth-class carrier, Type 45 Daring-class destroyer, and Type 23 Duke-class frigate.

- [ ] **Step 1: Define campaign metadata and common opening**

Create the two campaign records with the three shared opening missions. Set both records to use the existing `C2_MAPS` entry whose ID is `iberia`; do not copy or edit the giant one-line geographic dataset.

- [ ] **Step 2: Define side-specific mission trees and ownership**

Add separate Spanish and English missions after mission 3, with performance-gated alternate routes that converge on each side's Glass Strait finale. Use side-appropriate platform names in fleet and asset records: Spain's L-61 is an LHD operating AV-8B+ aircraft in a carrier configuration; Britain's Queen Elizabeth-class vessel is a fleet carrier, the Type 45 is a destroyer, and Type 23 is a frigate. Define Spanish objectives named Ceuta (`lat: 35.889, lon: -5.316`) and Melilla (`lat: 35.292, lon: -2.938`) with `owner: 'spain'`, and an English objective named Gibraltar (`lat: 36.140, lon: -5.354`) with `owner: 'england'`.

- [ ] **Step 3: Include campaign data after map data and before `game.js`**

Load `hist/spain_england.js` after `maps.js` and `maps_hist.js` in `index.html`, before `game.js` reads `C2_HIST` and `C2_HMAPS`.

---

### Task 2: Add outcome-aware, replayable mission progression

**Files:**
- Modify: `game.js` (`histUnlocked`, `showCamp`, `endHist`, and mission debrief navigation)

**Interfaces:**
- Consumes each fictional mission's `requires` and optional `route` metadata.
- Persists fictional progress under each side's existing `save.hist[campaignId]` object, with outcome tags keyed by mission ID.

- [ ] **Step 1: Extend fictional mission unlock evaluation**

For fictional campaigns, unlock a mission when every `requires` mission has a successful star record, at least one `requiresAny` mission (when present) has succeeded, and its `route.from` mission has the requested saved outcome tag. Keep the current `histUnlocked` behavior unchanged for non-fictional campaigns.

- [ ] **Step 2: Record route outcomes without reducing best progress**

When a fictional mission succeeds, derive and save every matching tag from `ms.outcomes` using the current star result; for example, `strong` at 2+ stars and `emergency` at 1 star. Preserve prior outcome tags and best results on replay; allow a replay to unlock a newly achieved route. Failed missions must not record route tags.

- [ ] **Step 3: Keep branch navigation usable after debrief**

For fictional campaign debriefs, return to the side's mission tree and highlight available operations instead of assuming `m + 1` is the only next mission. Preserve existing historical debrief navigation.

---

### Task 3: Add side selection and campaign tree entry points

**Files:**
- Modify: `game.js` (`showMenu`, fictional campaign selector, `showCamp` rendering)
- Modify: `lang/en.js`
- Modify: `lang/es.js`

**Interfaces:**
- Main menu button opens a fictional campaign side picker.
- Side selection routes to the matching existing campaign mission browser.
- Mission browser marks available, locked, completed, and alternate-route operations distinctly using existing visual styles.

- [ ] **Step 1: Add the separate fictional-campaign menu entry**

Add a main-menu action alongside the current modern campaign and historical campaigns. Wire it to a side picker with Spain and England choices; do not change the historical-campaign action.

- [ ] **Step 2: Render branch state and side-specific navigation**

Show only the selected side's missions, graph availability, and best stars. Keep replay available for every unlocked mission. Route fictional campaign back buttons to the side picker; preserve the historical campaign's current back behavior.

- [ ] **Step 3: Localize the new mode copy**

Add English and Spanish labels, descriptions, ownership labels, fictional-story disclaimer, and side-picker text. Keep mission narrative fields localized with the existing `{es, en}` campaign text convention.

---

### Task 4: Add stealth, frigate, carrier, and territory gameplay markers

**Files:**
- Modify: `game.js` (mission construction and threat detection/rendering)
- Modify: `hist/spain_england.js` (mission-specific threat waves, ship availability, and protected carrier objectives)

**Interfaces:**
- Mission `stealth` metadata configures a low-observable threat wave with reduced detection range until it reaches the mission's detection threshold.
- Spanish F-100 and British Type 23 frigates reuse the existing `ship` deployment, with campaign-era names and descriptions. British Type 45 escorts use the same underlying air-defense representation but retain their correct destroyer class name and stronger air-defense profile.
- Spain's L-61 and Britain's Queen Elizabeth-class carrier use existing mission assets and protected-objective goals; protected-ship integrity contributes to mission success and route outcome. Spanish air wings use F/A-18M, C.16 Eurofighter, and embarked AV-8B+; British air wings use Typhoon FGR4 and F-35B Lightning.
- Ceuta, Melilla, and Gibraltar use named, side-owned map objectives at their Iberia coordinates.

- [ ] **Step 1: Implement stealth detection behavior for campaign threats**

Carry `ms.stealth.detectionMultiplier` from campaign mission to spawned threats. Stealth threats become trackable only inside that fraction of the normal sensor radius; keep non-stealth threat detection unchanged.

- [ ] **Step 2: Present the existing deployable ship as a frigate in this campaign**

Use campaign `era.str` overrides for the ship's name/description and mission-level unlocks to make it available where specified. Do not create a separate unit or alter other campaigns' ship data.

- [ ] **Step 3: Add carrier defense objectives and named map locations**

Place carrier and territory assets on Iberia mission maps. Use existing `keep` mission goals to require a minimum carrier integrity and existing map drawing for their objective markers.

---
