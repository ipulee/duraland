# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js`, `RecipeCatalog.js`, `AnimalCatalog.js`, `WorldCatalog.js`.
- `scenes/`: `BootScene.js` (pre-bakes 2.5D & item textures), `WorldScene.js` (scene lifecycle `init` -> `create` -> `update` -> `shutdown`, island travel via `scene.restart`, `createDock`, `createStash`, `onStashClicked`).
- `entities/`: `Player.js`, `Dinosaur.js` (`raptor` circle AoE, `trike` linear dash), `ResourceNode.js` (multi-resource + root depletion + quality scaling), `Campfire.js`, `LootItem.js` (uses `ItemCatalog` icons), `StashContainer.js` (`drop_bag` 60s expiry, `chest` ready).
- `systems/`: `Inventory.js`, `CraftingSystem.js`, `IslandSystem.js`, `SaveSystem.js`, `SpawningSystem.js`, `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `CampfireSystem.js`, `StashSystem.js`, `PoolManager.js`.
- `ui/`: `InventoryHUD.js` (3 large `60x60` quick-action buttons: Gear Swap, Bandage, Food), `InventoryModal.js`, `CraftingUI.js`, `IslandTravelUI.js`, `StashModal.js` (2-panel transfer UI + live countdown timer), `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js`, `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment & Combat:** `leather_armor`, Paper Doll modal, joystick deadzone, loot magnet immunity.
2. **Quality System (`Q:1–100`):** Island-scaled resource quality, slot-picking Workbench crafting with average quality inheritance, dynamic gear stats, `SaveSystem` persistence.
3. **Island Hopping:** 3 islands (`tropical` Lv.1, `arid` Lv.2, `volcanic` Lv.3) via `⛵ DERMAGA` & `scene.restart()`, per-island campfires, no-cache dev server (`npm start`).
4. **Night Survival Pressure:** Night cold check (`SurvivalTickSystem` + `Player.setColdEffect`) and stronger night dinosaur aggro/chase speed.
5. **Data Catalogs (`src/data/`):** Centralized items, tags, crafting/cooking recipes, dinosaur stats/drops, and islands/resource nodes, plus `ItemCatalog` icons for `LootItem`.
6. **Drop Stash & Quick HUD:** Ground `drop_bag` (`StashContainer` 60s auto-expiry, `StashSystem`, `StashModal` 2-panel UI), 3 large quick-action HUD buttons (`ALAT`, `OBAT`, `MAKAN`), and fixes for `TimeCycleSystem.isNight()`, `HealthBar`, `RadialMenu`, `Player.respawn()`, and full-bag gathering.

## Next Roadmap
- **Audit Bug Fixes:** Guard `Dinosaur.takeDamage`/`die` with `isDead` + add island quality to dino drops; sync `ALAT` quick button on save load & `InventoryModal` equip; check full bag before `Campfire` dismantle; fix `Player.updateAutoApproach` queue-icon centering & `flipX`; fix `StashModal` close button origin; populate `test/stash.test.js`.
- **Base Structures:** Placeable Workbench structure & permanent Storage Chest (`chest`) persisted per island in `SaveSystem`.
- **Durango Crafting Depth:** `AttributeCatalog.js`, material attribute inheritance, and tag-based recipe slots.
