# Upgrade Clarity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make it clear that permanent upgrades are purchased manually with command points and distinguish owned ranks from the next purchasable rank.

**Architecture:** Keep `showUpgrades` and the existing `UPG`/campaign-upgrade data model. Add explicit explanatory copy and display the current rank, its existing effect, the next rank's effect, and its cost in each upgrade card.

**Tech Stack:** Vanilla JavaScript DOM rendering, existing upgrade data and `I18N.t` dictionaries.

**Spec:** `docs/superpowers/specs/2026-10-26-tactical-command-playtest-design.md`

## Global Constraints

- Preserve the existing campaign and historical-campaign upgrade stores and point costs.
- Do not grant ranks automatically or change upgrade balance.
- Support both permanent upgrade lists: global campaign `UPG` and historical campaign `C.upg`.
- Add player-facing strings to all five language dictionaries: es, en, fr, de, pt.
- Preserve pre-existing working-tree changes in `game.js` and `sw.js`.

## Review Focus

- Rank zero must be described as not yet purchased.
- Maxed upgrades must not show a nonexistent next rank or purchase cost.
- Insufficient points must remain visibly distinct from an already-owned rank.
- Historical upgrades must read from their campaign-specific `H.up` and `H.cp` state.
- Dynamic numbers and translated descriptions must remain legible in the narrow mobile overlay.

---

### Task 1: Clarify rank ownership and purchase effects

**Files:**
- Modify: `game.js` (`showUpgrades`)
- Modify: `lang/es.js`, `lang/en.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`

**Interfaces:**
- Keep the existing `showUpgrades(back, camp)` signature and current `H.up` / `H.cp` data.
- Use the existing `u.desc`, `u.cost`, `u.max`, and `lv` values to render the rank explanation.

- [x] Add an intro stating that ranks are purchased manually with command points.
- [x] For every card, label `lv` as purchased ranks out of `u.max` and identify `u.desc` as the current per-rank effect.
- [x] When `lv < u.max`, identify the next rank, state its incremental effect using the existing description, and show the existing next-rank price `u.cost * (lv + 1)`.
- [x] When `lv === u.max`, show a maxed state with no next-rank effect or price.
- [x] Keep the existing purchase callback and campaign-specific save behavior unchanged.
- [x] Translate the new labels consistently in all five supported languages.
