# Air Preplanning and Tactical Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let players plan eligible aircraft sorties before operation start and teach APP-6/NTDS decisions through a short tactical mission.

**Architecture:** Keep the existing preparation/operation phases and air mission engine. Store preplanned sorties on the current game state, show them in the air UI, dispatch them when `startOps` enters operation, and extend the existing coached tutorial with radar-picket, emissions-control, and defense-placement decisions.

**Tech Stack:** Vanilla JavaScript IIFE, Canvas 2D and DOM UI, existing `I18N.t` dictionaries.

**Spec:** `docs/superpowers/specs/2026-10-26-tactical-command-playtest-design.md`

## Global Constraints

- Keep preparation paused and preserve all existing phase controls.
- Execute only preplanned sorties that do not require a future unknown contact; contact interception remains an operation order.
- Reuse the existing aircraft, mission, map, and APP-6 symbol systems.
- Add player-facing strings to all five language dictionaries: es, en, fr, de, pt.
- Preserve pre-existing working-tree changes in `game.js`, `sw.js`, and `audio/cic-ambience.mp3`.

## Review Focus

- Starting with no planned sorties must preserve current operation start behavior.
- A destroyed or unavailable home base must not launch its planned aircraft.
- Multiple planned sorties must not assign one aircraft twice.
- A site strike plan must remain tied to the intended site if the map entity changes state before launch.
- Pausing and resuming during the tutorial must not duplicate or discard a queued order.

---

### Task 1: Queue air sorties during preparation

**Files:**
- Modify: `game.js` (`newGame`, `canArm`, `armMode`, the air map-order handler, `startOps`, and the selected-aircraft panel)
- Modify: `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`

**Interfaces:**
- Add `G.plannedAir`, initialized as an empty array for each new game.
- Each entry stores `{ type, kind, x, y, siteId }`; `siteId` is present for a planned site strike.
- Add one helper that queues an eligible sortie and one helper that dispatches queued sorties at operation start.

- [x] Allow the existing aircraft selection and map targeting flow in preparation for CAP/AEW/ISR stations and known-site strikes.
- [x] Store the order in `G.plannedAir` without changing the aircraft from `hangar` state or incrementing sortie statistics.
- [x] Show queued orders and provide a way to remove an order before operation start.
- [x] At the start of `startOps`, assign each order to the nearest ready aircraft of its type and call the existing `launchMission` path after the phase changes to `ops`.
- [x] Skip orders whose aircraft/base is unavailable, log a localized explanation, and prevent assigning one airframe to more than one plan.
- [x] Keep contact interception disabled during preparation and add localized copy explaining that contacts can only be intercepted once detected.
- [x] Update preparation hints, phase summaries, and help text so they describe preplanned sorties accurately in all five languages.
- [x] Keep the tutorial's operation-start action unavailable until its guided preparation steps are complete, with a localized explanation and the existing skip path.

### Task 2: Teach tactical choices in the coached mission

**Files:**
- Modify: `game.js` (`TSTEPS`, `tutLevel`, coach completion conditions)
- Modify: `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`

**Interfaces:**
- Extend the existing tutorial steps and completion predicates; do not create a second tutorial engine.

- [x] Add a short lesson that identifies friendly, hostile, and unknown APP-6 symbols when they appear in the mission.
- [x] Require the player to place or use a radar picket to cover one approach and to control emissions on a separate axis.
- [x] Require a deliberate defense placement that covers the mission asset or approach explained by the briefing.
- [x] Require the E-2D plan to fall within the highlighted northern approach, require a distinct far-sector emitter to be silenced while another remains active, and require an F-16 interception mission to complete the fighter lesson.
- [x] Reuse current pause-on-coach-step behavior and keep each action within the existing mission/tutorial pacing.
- [x] Localize the new step copy and action hints in all supported languages.
