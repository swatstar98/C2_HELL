# Spain vs England Campaign Design

## Intent

Add a fictional, replayable modern Spain-versus-England campaign to C2 HELL, an existing browser air-defense command game. The campaign should let players choose either side, follow different mission trees after a shared opening, and see mission availability and narrative consequences change with performance. Ceuta and Melilla are Spanish locations; Gibraltar is an English location in this fictional setting.

## Goals

- Add separate Spain and England campaign branches after three shared opening missions.
- Make mission outcomes persist and affect which later operations unlock.
- Make completed missions replayable without erasing the campaign's best recorded outcome.
- Include stealth as a gameplay modifier that changes threat detection and warning time.
- Include frigates as deployable naval air-defense units, based on the existing ship-defense unit.
- Include carriers as important defendable mission assets.
- Use real current aircraft and ship classes for both factions, with platform names and roles kept accurate.
- Include Ceuta, Melilla, and Gibraltar as explicit named objectives with the specified faction ownership.
- Keep the campaign fictional and identify it as such in the user-facing campaign introduction.
- Fit the existing single-page JavaScript game and its localized English and Spanish UI.

## Non-goals

- Rebuild C2 HELL as a naval tactics or real-time strategy game.
- Add a world map editor, multiplayer, or online campaign state.
- Claim the story represents a real conflict or current political situation.
- Add detailed ship movement, naval gunnery, boarding, or carrier aircraft launch mechanics.

## Gameplay and campaign structure

The campaign is data-driven and has two playable sides. The main menu gets a new fictional-campaign entry alongside the existing historical-campaign entry. Selecting it presents Spain and England as the side choices. Both sides play missions 1–3 across the Strait, Canary Islands, and Galicia. After that, Spain and England receive distinct operations and briefings. Spain's branch includes Ceuta, Melilla, the Balearics, Galicia, the Canaries, and the Atlantic approaches. England's branch includes Gibraltar, the Canaries, Orkney, the Hebrides, Shetland, and Galicia. The routes converge for carrier and convoy defense before their side-specific Glass Strait finale. Avoid clustering the campaign in the Strait; use a mission-specific map variant where the base Iberia geography does not include the Canary or British Isles land outlines.

Use these current, recognizable platforms in campaign briefings, unit cards, and mission asset names:

- **Spain:** F/A-18M (EF-18M/C.15M) and Eurofighter Typhoon (C.16); F-100 Álvaro de Bazán-class frigates; LHD Juan Carlos I (L-61) with an AV-8B+ Harrier air group in its aviation/aircraft-carrier mission configuration. Identify L-61 as an LHD, not a conventional fleet carrier.
- **England faction:** Use British service platforms as the faction's roster: RAF Typhoon FGR4 and F-35B Lightning; Royal Navy Queen Elizabeth-class carrier (HMS Queen Elizabeth or HMS Prince of Wales), Type 45 Daring-class air-defense destroyers, and Type 23 Duke-class frigates. Keep destroyer and frigate labels distinct.

This is an alternate-history game setup: the roster describes the selected faction's equipment and does not imply that the real armed services are organized as shown in the fiction.

Campaign progress is stored by side and mission ID. A first successful completion unlocks the next mission. Performance records include integrity and objective success; replaying a mission updates its best result but does not erase previous unlocks. Branch gates use those records: strong results unlock a lower-risk/intelligence route, while failed or weak results unlock a recovery/defensive route. At least one branch point in each side's tree must be reachable through ordinary play and replayable.

## Feature mapping to the current game

- Stealth is represented through low-observable threat waves and mission modifiers that delay detection/shorten warning time; it does not add a separate infiltration minigame.
- Spanish F-100 and British Type 23 frigates use the existing deployable `ship` air-defense unit with faction-specific names and mission availability. British Type 45 ships appear as named air-defense escorts; don't label them frigates.
- Spain's L-61 and the British Queen Elizabeth-class ship are side-specific aviation-ship/carrier mission assets protected by existing air-defense and aircraft controls. Losing protected-ship integrity can influence mission success and downstream unlocks.
- Side-specific aircraft cards and mission briefings name the Spanish F/A-18M, Eurofighter C.16 and embarked AV-8B+, or the British Typhoon FGR4 and F-35B Lightning. Use the F-35B for British carrier operations and AV-8B+ for the Spanish L-61 air group.
- Named locations are campaign objectives in the Iberia theater and have explicit owner metadata: Ceuta=Spain, Melilla=Spain, Gibraltar=England.

## UX and localization

The campaign is reached from the existing campaign menu, presents a side-selection step, and then shows the selected side's mission tree with locked/available/completed state. Mission briefings identify the fictional setting, side, location, objective, and available naval assets. Add English and Spanish copy; other supported languages may fall back to English as the existing campaign UI does.

## Constraints and builder decisions

- Preserve the existing modern game and Korean historical campaign behavior.
- Keep compatibility with browser and Capacitor builds; no new dependencies.
- Keep campaign state in the existing local save format and add a migration if its top-level structure changes.
- Use existing maps/data where possible; add campaign-specific data in focused files rather than enlarging the geographic one-line map data file.
- Preserve the distinction between LHD Juan Carlos I, Queen Elizabeth-class carrier, F-100/Type 23 frigates, and Type 45 destroyers in names, roles, and mission briefings.
- Exact mission wave counts, durations, balance, and visual styling are implementation choices, provided that the campaign's branches and named locations are clear and playable.

## Acceptance criteria

- A player can choose Spain or England and start the shared opening.
- After the shared opening, the two sides expose different mission names, objectives, and narrative.
- Ceuta and Melilla appear as Spain-owned campaign locations; Gibraltar appears as an England-owned location.
- At least one mission introduces stealth behavior, one introduces a frigate, and one protects a carrier.
- Mission completion persists across reloads; replaying does not reset progress; performance can unlock alternate follow-up missions.
- Existing historical campaign entry and mission behavior remains intact.

## Official platform references

- Armada Española: [F-100 Álvaro de Bazán class](https://armada.defensa.gob.es/ArmadaPortal/page/Portal/ArmadaEspannola/buquessuperficie/prefLang-es/04Fragatas-F100-F80--01fragatas-clase-alvaro-de-baza-f-100--01fragata-alvaro-de-bazan-f-101--01fragata-alvaro-de-baza-f-101-es), [LHD Juan Carlos I (L-61)](https://armada.defensa.gob.es/ArmadaPortal/page/Portal/ArmadaEspannola/buquessuperficie/prefLang-en/02lhd-juan-carlos-i), and [C.16 Eurofighter Typhoon](https://ejercitodelaireydelespacio.defensa.gob.es/EA/ejercitodelaire/es/Aeronaves/Aeronave/b4ddaeab-6442-11ee-99f6-005056bf91c5/).
- Spanish Air and Space Force: [Eurofighter and F-18M in Ocean Sky 2025](https://ejercitodelaireydelespacio.defensa.gob.es/EA/ejercitodelaire/es/Actualidad/Noticias/Noticia/9742ca0c-ad9e-11f0-9302-005056a2cb59/).
- Royal Navy / RAF: [Queen Elizabeth class](https://www.royalnavy.mod.uk/equipment/ships/queen-elizabeth-class), [Type 45 Daring class](https://www.royalnavy.mod.uk/equipment/ships/daring-class), [Type 23 Duke class](https://www.royalnavy.mod.uk/equipment/ships/duke-class), [F-35B Lightning](https://www.raf.mod.uk/aircraft/current-aircraft/lightning-f35b/), and [Typhoon FGR4](https://www.raf.mod.uk/aircraft/current-aircraft/typhoon-fgr41/).
