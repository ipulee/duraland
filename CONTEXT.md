# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (CANVAS renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, UI berbahasa Indonesia.

## Arsitektur Modular (`src/`)
- `scenes/BootScene.js`: Pre-bake seluruh tekstur 2.5D & ikon item (`icon_*`, `gear_*`, `leather_armor`, `ground_iso`).
- `scenes/WorldScene.js`: Scene lifecycle (`init` -> `create` -> `update` -> `shutdown`), `scene.restart({ islandId, fromTravel })` untuk pindah pulau, `createDock()`, `travelToIsland()`.
- `entities/`: `Player.js`, `Dinosaur.js` (`raptor` circle AoE, `trike` linear dash), `ResourceNode.js` (multi-resource + root depletion + quality berbasis `dangerLevel`), `Campfire.js`, `LootItem.js`.
- `systems/`: `Inventory.js`, `CraftingSystem.js`, `IslandSystem.js` (`tropical` Lv.1, `arid` Lv.2, `volcanic` Lv.3), `SaveSystem.js`, `SpawningSystem.js`, `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `CampfireSystem.js`, `PoolManager.js`.
- `ui/`: `InventoryHUD.js`, `InventoryModal.js`, `CraftingUI.js`, `IslandTravelUI.js`, `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js`, `ActionButton.js`, `GameOverUI.js`.

## Fitur Selesai
1. **Iterasi 1:** Armor (`leather_armor`), Paper Doll, Hotbar bawah bersprite, fix joystick deadzone & magnet immunity.
2. **Iterasi 2:** Durango Quality System (`Q:1–100`), Workbench pilih slot material + pewarisan rata-rata kualitas, stat senjata/armor dinamis, persistensi SaveSystem.
3. **Island Hopping:** 3 pulau (`tropical`, `arid`, `volcanic`) via `⛵ DERMAGA` & `scene.restart()`, campfire per pulau, no-cache dev server (`npm start`).
4. **Iterasi 3 — Survival Pressure:** Sistem suhu dingin malam hari (`SurvivalTickSystem`) dengan efek tint biru & floating text jika player di luar radius campfire (< 100px) tanpa armor.
5. **Iterasi 4:** Peningkatan agresivitas dino malam hari (`Dinosaur.js` aggro radius & chase speed meningkat saat malam).

## Roadmap Berikutnya
- **Iterasi 5:** Ekspansi fitur survival lanjutan dan penyempurnaan UI/UX mobile.
