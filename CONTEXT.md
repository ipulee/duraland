# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js`, `RecipeCatalog.js` (`HAND`, `WORKBENCH`, `CAMPFIRE` stations + `workbench`/`chest` blueprints), `AnimalCatalog.js` (`raptor`, `trike`, `alpha_rex` boss), `WorldCatalog.js`, `TierCatalog.js` (Tiers 1–5, 1% Flawless jackpot).
- `scenes/`: `BootScene.js` (pre-bakes 2.5D textures, biome grounds `ground_tropical`, `ground_arid`, `ground_volcanic`, `workbench_25d`, `chest_25d`), `WorldScene.js` (lifecycle, dock travel, stash/blueprint/structure persistence, `moveStructure`, `BossBar` tracking).
- `entities/`: `Player.js` (20-slot ready, Tier 1–5 gear stats, `approachTarget` auto-approach), `Dinosaur.js` (Alpha Boss 3-pattern rotation + enraged phase + Tier 4/5 drops), `ResourceNode.js`, `Campfire.js` (cook, dismantle, move), `Workbench.js`, `ConstructionSite.js` (Durango blueprint site with partial deposits & refund), `LootItem.js`, `StashContainer.js` (60s `drop_bag`, 10-slot `chest`).
- `systems/`: `Inventory.js` (20 slots), `CraftingSystem.js`, `IslandSystem.js`, `SaveSystem.js` (saves `campfiresByIsland`, `workbenchesByIsland`, `chestsByIsland`, `blueprintsByIsland`), `SpawningSystem.js`, `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `CampfireSystem.js`, `StashSystem.js` (`transferSlot`, `transferAll`, `quickStack`), `PlacementSystem.js` (16px snap grid, collision & aura preview), `PoolManager.js`.
- `ui/`: `InventoryHUD.js` (3 quick buttons: ALAT, OBAT, MAKAN), `InventoryModal.js` (`KANTONG 1`/`2`), `CraftingUI.js` (`HAND` vs `WORKBENCH` lock, `TARUH BLUEPRINT`, `PINDAH`/`BONGKAR`), `ConstructionModal.js`, `IslandTravelUI.js`, `StashModal.js` (`KANTONG 1`/`2`, `AMBIL SEMUA`, `SIMPAN CEPAT`, `PINDAH`/`BONGKAR`), `BossBar.js`, `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js`, `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment & Combat:** `leather_armor`, Paper Doll, loot magnet immunity, joystick deadzone.
2. **Quality & Tier System (T1–T5):** 5 tiers (Biasa, Bagus, Langka, Epik, Sempurna), 1% Flawless jackpot, dynamic Tier 1–5 gear scaling.
3. **Inventory & Stash:** 20-slot inventory (`KANTONG 1`/`2`), 60s ground `drop_bag`, 10-slot permanent `chest` with `SIMPAN CEPAT` (Quick Stack), and 3 large HUD quick buttons.
4. **Visual Biome Overhaul:** Unique ground textures per island (Tropical, Arid, Volcanic), 2.5D prop lighting, and unified Dark Slate UIs.
5. **Alpha Boss (`alpha_rex`) on Island 3:** Single spawn on Pulau Purba with 5-minute cooldown, `BossBar`, enraged phase below 50% HP, 3 attack patterns, and Tier 4/5 drops.
6. **Base Building (Durango Style):** Auto-approach (`80–90px`) for all structures/dock, `PlacementSystem` (`16px` snap grid + aura preview), `ConstructionSite` blueprints (max 5 active, partial deposits, saved per island), and `PINDAH` / `BONGKAR` for Campfire, Workbench, and Chest.

## Next Roadmap
- **Priority 1 — Base Synergy:** Craft/deposit using materials from nearby `chest` stashes within Workbench `220px` radius.
- **Priority 2 — Durango Crafting Depth:** `AttributeCatalog.js`, 1-slot material attribute inheritance, and tag-based recipe slots (`Tags.js`).
- **Priority 3 — Progression:** Player stats (e.g., Luck scaling for Flawless drops), skills, and class/profession bonuses.
