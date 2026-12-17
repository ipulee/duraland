# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, dual-thumb multi-touch control, in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js`, `RecipeCatalog.js` (`HAND`, `WORKBENCH`, `CAMPFIRE`), `AnimalCatalog.js` (`raptor`, `trike`, `alpha_rex` boss), `WorldCatalog.js` (10-minute dayDuration scaling), `TierCatalog.js` (Tiers 1–5, 1% Flawless jackpot).
- `scenes/`: `BootScene.js` (pre-bakes 2.5D textures, biome grounds `ground_tropical`, `ground_arid`, `ground_volcanic`, `workbench_25d`, `chest_25d`), `WorldScene.js` (lifecycle, dock travel, structure/stash/blueprint persistence, `moveStructure`, `BossBar`).
- `entities/`: `Player.js` (20-slot ready, Tier 1–5 gear stats, `approachTarget` auto-approach with 1s stuck / 5s timeout obstacle detection), `Dinosaur.js` (Alpha Boss 3-pattern rotation + enraged phase + Tier 4/5 drops), `ResourceNode.js` (T1-T3 harvest + 1% jackpot), `Campfire.js`, `Workbench.js`, `ConstructionSite.js` (Durango blueprint site with partial deposits & stack-aware refund), `LootItem.js`, `StashContainer.js` (60s `drop_bag`, 10-slot `chest`).
- `systems/`: `Inventory.js` (20 slots default), `CraftingSystem.js`, `IslandSystem.js`, `SaveSystem.js` (saves campfires, workbenches, chests, blueprints, and persistent `bossCooldownUntil`), `SpawningSystem.js` (single `alpha_rex` with 5-minute persistent cooldown), `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `CampfireSystem.js`, `StashSystem.js` (`transferSlot`, `transferAll`, `quickStack`), `PlacementSystem.js` (16px snap grid, collision & aura preview, bottom button touch deadzone), `PoolManager.js`.
- `ui/`: `InventoryHUD.js` (3 large quick buttons: ALAT, OBAT, MAKAN), `InventoryModal.js` (`KANTONG 1`/`2` tabs, Dark Slate theme), `CraftingUI.js` (`HAND` vs `WORKBENCH` lock, `TARUH BLUEPRINT`, `PINDAH`/`BONGKAR`), `ConstructionModal.js`, `IslandTravelUI.js`, `StashModal.js` (`KANTONG 1`/`2`, `AMBIL SEMUA`, `SIMPAN CEPAT`, `PINDAH`/`BONGKAR`), `BossBar.js`, `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js` (visibility toggle), `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment & Combat:** `leather_armor`, Paper Doll, loot magnet immunity, joystick deadzone.
2. **Quality & Tier System (T1–T5):** 5 tiers (Biasa, Bagus, Langka, Epik, Sempurna), 1% Flawless jackpot, dynamic Tier 1–5 gear scaling.
3. **Inventory & Stash:** 20-slot inventory (`KANTONG 1`/`2`), 60s ground `drop_bag`, 10-slot permanent `chest` with `SIMPAN CEPAT` (Quick Stack), and 3 large HUD quick buttons.
4. **Visual Biome Overhaul:** Unique ground textures per island (Tropical, Arid, Volcanic), 2.5D prop lighting, and unified Dark Slate UIs.
5. **Alpha Boss (`alpha_rex`) on Island 3:** Single spawn on Pulau Purba with 5-minute persistent cooldown across island travel, `BossBar`, enraged phase below 50% HP, 3 attack patterns, and Tier 4/5 drops.
6. **Base Building (Durango Style):** Auto-approach (`80–90px`) for all structures/dock with obstacle-stuck cancel, `PlacementSystem` (`16px` snap grid + aura preview + touch deadzone), `ConstructionSite` blueprints (max 5 active, partial deposits, stack-aware refund, saved per island), and `PINDAH` / `BONGKAR` for Campfire, Workbench, and Chest.
7. **Controls & Day Scale (Master Plan Jilid 2 - Step 1.1):**
   - Enabled 3-pointer multi-touch in `main.js` (`activePointers: 3`) for dual-thumb control (moving while attacking/eating).
   - Scaled day cycle to 10 minutes (5m day / 5m night) in `WorldCatalog.js`.

## Master Plan Jilid 2 Roadmap

### FASE 1: Kontrol Mobile & Sistem Kedinginan 3 Fase (CURRENT IN-PROGRESS)
- [x] **Step 1.1:** 3-pointer multi-touch & 10-minute day/night cycle.
- [ ] **Step 1.2 (NEXT TASK):** 3-Phase Progressive Hypothermia in `SurvivalTickSystem.js` & `Player.js`:
  - 0–20s away from heat: Normal warm tolerance.
  - 20–50s: Phase 1 (Cold / Warning) - shivering, no stat penalty.
  - 50–80s: Phase 2 (Freezing) - 50% movement speed slow.
  - 80s+: Phase 3 (Frostbite) - 50% slow + 1 HP/second damage drain.
  - `leather_armor` doubles tolerance duration across all phases.
  - Gradual thaw near heat sources: decreases 1 phase every 4 seconds (~12s full recovery).
- [ ] **Step 1.3:** Screen Frost Vignette overlay in `BootScene.js` & `WorldScene.js` (dynamic ice crystals on screen edges matching cold phase alpha 0.0 -> 0.3 -> 0.65 -> 0.9).
- [ ] **Step 1.4:** Smooth touch-drag gesture for blueprint preview in `PlacementSystem.js`.

### FASE 2: Markas Pintar & Perlengkapan Malam
- Auto-pull crafting/blueprint materials from nearby Chests within 220px radius.
- Handheld Torch (`torch` item: handheld mobile light + cold phase immunity).
- Simple Shelter/Tent (`shelter` structure: sleep through night to morning + full HP heal).

### FASE 3: Pertahanan Markas & Ransel Tambahan
- Wooden Fence & Gates (keep wild dinos out of base).
- Leather Backpack (`backpack` in Paper Doll: unlocks `[ KANTONG 3 ]` for 30 slots total).
- Universal Tag-based recipes (`TAGS.js`).
