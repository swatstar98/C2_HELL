# Operation Pacing and Spanish Aircraft Presentation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slow the nominal operation pace by about 15% and ensure Spanish campaign aircraft are presented as the F/A-18M Hornet and Eurofighter Typhoon.

**Architecture:** Apply a single simulation-time scale at the existing simulation-step boundary so pause, orders, and animations keep their current behavior. Preserve the campaign-specific aircraft overrides already present in `hist/spain_england.js` and make only the display adjustment needed for their requested F-18 and Eurofighter identities.

**Tech Stack:** Vanilla JavaScript simulation loop, historical campaign data overrides, existing localization dictionaries.

**Spec:** `docs/superpowers/specs/2026-10-26-tactical-command-playtest-design.md`

## Global Constraints

- Use a simulation scale near `0.85` for all operation speeds; ×2 and ×4 remain multiples of the adjusted base.
- Leave aircraft and threat movement balance values unchanged; the time scale applies to the whole simulation.
- Preserve pause, slow-motion, ARM response, and reduced-motion behavior.
- Keep Spanish aircraft overrides campaign-specific; do not change the global F-16/F-15E catalog or British units.
- Preserve pre-existing working-tree changes in `game.js` and `sw.js`.

## Review Focus

- Simulation must not advance while paused or in preparation after applying the scale.
- ×2 and ×4 must retain their 2:1 and 4:1 relationships to adjusted ×1.
- ARM response and hit slow-motion must remain relative to the adjusted operation pace.
- Spanish campaign must show its F/A-18M and Eurofighter names; English campaign names must remain British.
- Historical era restoration must still restore the modern aircraft catalog after leaving the campaign.

---

### Task 1: Reduce operation time scale

**Files:**
- Modify: `game.js` (simulation step that derives `rem` from frame `dt` and `G.speed`)

**Interfaces:**
- Add a named constant `SIM_SPEED_SCALE = 0.85` beside simulation timing constants.
- Apply it once to the base simulation delta before existing ARM-response or hit slow-motion modifiers.

- [x] Apply `SIM_SPEED_SCALE` to simulation time so ×1 runs at 85% of its current rate and ×2/×4 preserve their relative multipliers.
- [x] Keep `G.speed` and speed-button labels as the user's selected multipliers; do not scale UI timers or rendering time.
- [x] Preserve the existing pause and special slow-motion modifiers.

### Task 2: Confirm Spanish aircraft labels in campaign presentation

**Files:**
- Review: `hist/spain_england.js` Spanish `era.air` overrides
- Modify only if needed: `game.js` aircraft name presentation or campaign briefing copy

**Interfaces:**
- Existing Spanish overrides map `f16` to `EF-18M` / `F/A-18M Hornet` and `f15e` to `C.16` / `Eurofighter Typhoon`.

- [x] Preserve those campaign-specific aircraft roles and unlock levels.
- [x] Ensure the Spanish historical campaign's air roster and aircraft panel use the localized campaign names rather than generic F-16/F-15 labels. Keep the general tutorial's modern F-16 examples unchanged.
- [x] Make no data change when the existing campaign presentation already satisfies the requested names.
