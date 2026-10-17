# Low Vision Play Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a configurable low vision play mode with extreme contrast, reduced information and choice density, forgiving touch targeting, and automatic resupply assistance.

**Architecture:** Store each accessibility setting in the existing `SET` preferences object and apply it through the existing `applyA11y`, `showAccessibility`, map selection, dock rendering, and periodic update paths. Preserve old boolean contrast saves by migrating them to the new contrast levels. Add one-tap recommended values, while leaving every setting independently adjustable.

**Tech Stack:** Existing browser game built with JavaScript, CSS, five language dictionaries, Playwright, and the current video capture toolchain.

**Spec:** Approved in chat: high contrast, simpler screen, and simplified mechanics; the player can independently tune the number of choices shown, target selection precision, and system management help. The screen should also allow existing text and symbol sizing controls.

## Global Constraints

- Keep all existing settings available and preserve older saved preferences.
- Make assistive mechanics opt-in and configurable.
- Keep all advanced unit choices reachable in focused mode.
- Support English, Spanish, French, German, and Portuguese.
- Keep the phone layout usable with one hand and touch targets at least 44 px tall.
- Record a short video that demonstrates the settings and resulting in-game behavior.

## Review Focus

- Old `contrast: true/false` saves must continue to render high/off contrast correctly.
- Focused choices must not hide the only usable unit for air-only or restricted missions; the player must be able to reveal all choices.
- Forgiving target radii must choose the nearest valid target and preserve normal target priority when several entities overlap.
- Automatic resupply must spend only available credits and must not repeatedly emit notices when no affordable resupply exists.
- All new labels must resolve in each of the five supported languages.

---

### Task 1: Persist and expose low vision controls

**Files:**
- Modify: `game.js` (settings defaults/migration, `applyA11y`, `showAccessibility`)
- Modify: `lang/en.js`, `lang/es.js`, `lang/fr.js`, `lang/de.js`, `lang/pt.js`
- Test: `tests/game.test.js`

**Interfaces:**
- `SET.contrast`: `'off' | 'high' | 'extreme'` (migrate old booleans: `true` to `'high'`, `false` to `'off'`).
- `SET.infoDensity`: `'full' | 'focused'`.
- `SET.choiceMode`: `'all' | 'essential'`.
- `SET.targetAssist`: `'standard' | 'forgiving' | 'extra'`.
- `SET.autoResupply`: `'off' | 'low' | 'medium'`.
- Recommended preset values: extreme contrast, focused density, essential choices, extra target help, low-threshold resupply, UI scale 1.3, map symbol scale 1.25, reduced motion on, captions on.

- [ ] **Step 1: Add a failing Playwright test** named `low vision settings render, apply, and survive reload`; assert all controls appear in the accessibility panel, each selected value is saved, and legacy contrast booleans map to the expected level.
- [ ] **Step 2: Run the targeted test and confirm it fails** because the new controls and normalized values are absent.
- [ ] **Step 3: Add normalized saved settings and an “Apply low vision preset” action** in `game.js`; render each setting as a labeled, keyboard reachable segmented control and call `applyA11y()`, `saveSet()`, and redraw the panel after changes.
- [ ] **Step 4: Add all new setting labels and values to the five language dictionaries** using short, plain language.
- [ ] **Step 5: Rerun the targeted test and confirm it passes.**

### Task 2: Apply contrast and information density

**Files:**
- Modify: `game.js` (`applyA11y`)
- Modify: `style.css`
- Test: `tests/game.test.js`

**Interfaces:**
- Root attributes: `data-contrast="off|high|extreme"` and `data-info-density="full|focused"`.
- Extreme contrast palette: black surfaces, white primary text, bright yellow alerts, cyan friendly units, orange hostile units; retain shape and label differences for radar tracks.

- [ ] **Step 1: Add a failing test** named `low vision contrast and density attributes are applied`; assert root attributes follow saved values after changing settings and after a reload.
- [ ] **Step 2: Run the targeted test and confirm it fails** because the root attributes are not applied.
- [ ] **Step 3: Update `applyA11y()` and CSS** so high contrast preserves the current mode and extreme contrast strengthens surfaces, text, interactive borders, and map track visibility without applying a blur or masking information; focused density hides the transient event log while keeping mission state and active alerts visible.
- [ ] **Step 4: Rerun the targeted test and confirm it passes.**

### Task 3: Add configurable gameplay assistance

**Files:**
- Modify: `game.js` (`buildDock`, `pickEntity`, `pickTargetFor`, periodic update loop, `restockAll` path)
- Modify: `style.css` (show all choices control)
- Test: `tests/game.test.js`

**Interfaces:**
- Essential defense choices: `gun`, `shorad`, `mrad`; essential air choices: `f16`, `f15e`, `ah64`; an explicit “Show all choices” control restores the complete list for the current tab.
- Target radius multipliers: standard `1×`, forgiving `2×`, extra `3×`, applied to entity selection and mission target selection.
- Resupply thresholds: off; low when a battery reaches 25% ammo; medium when it reaches 50% ammo.

- [ ] **Step 1: Add failing tests** named `essential choice mode keeps an all choices escape hatch`, `target assistance expands touch acquisition radius`, and `automatic resupply follows the selected ammo threshold`; assert the chosen behavior with real game entities and available credits.
- [ ] **Step 2: Run the targeted tests and confirm each fails** for the expected missing behavior.
- [ ] **Step 3: Filter the rendered dock to the essential lists in essential mode**, add an in-dock control to reveal every card, and keep that state local to the current game so the player can recover any advanced option at once.
- [ ] **Step 4: Apply the selected target radius multiplier** to map entity and mission acquisition, retaining nearest-valid-target ordering.
- [ ] **Step 5: Add a throttled auto-resupply helper** that runs during operations only, uses `restockAll()` when a unit crosses the chosen threshold and credits cover the purchase, and otherwise stays quiet.
- [ ] **Step 6: Rerun the three targeted tests and confirm they pass.**

### Task 4: Capture and inspect the feature video

**Files:**
- Create: `tools/low_vision_demo.cjs`
- Create: `feature-demos/low-vision-mode.mp4`
- Test: existing `tests/game.test.js` coverage from Tasks 1–3.

- [ ] **Step 1: Add a short browser capture script** that opens a fresh context, opens the accessibility settings, applies the preset, shows each independently configurable control, then demonstrates focused dock choices, forgiving target acquisition, and auto-resupply in a seeded game.
- [ ] **Step 2: Record and transcode the clip** at phone portrait dimensions with readable captions identifying the settings as they change.
- [ ] **Step 3: Inspect representative video frames** to confirm settings labels, contrast, target acquisition, and resupply feedback are visible and not clipped.
- [ ] **Step 4: Run the project's full `npm test` suite** and report any pre-existing failures separately from this change.

