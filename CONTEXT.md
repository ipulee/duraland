# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, dual-thumb multi-touch control (`activePointers: 3`), in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js` (Single Source of Truth untuk stats, consumables, tags, `isEquipable`, `isConsumable`, `getEquipSlot`), `RecipeCatalog.js` (`HAND`, `WORKBENCH`, `CAMPFIRE`), `AnimalCatalog.js` (`raptor`, `trike`, `alpha_rex` boss), `WorldCatalog.js` (10-minute dayDuration scaling), `TierCatalog.js` (Tiers 1–5, 1% Flawless jackpot).
- `scenes/`: `BootScene.js` (pre-bakes terpusat termasuk bioma grounds, `dock_25d`, `workbench_25d`, `chest_25d`, `shelter_25d`, `torch_glow` 170x170, `frost_vignette`), `WorldScene.js` (orkestrator lifecycle, physics groups: `structuresGroup`, `stashGroup`, `blueprintGroup`, `resourceNodes`, `dinoGroup`, `lootGroup`).
- `entities/`: `Player.js` (data-driven equipment via `ItemCatalog`, 3-phase cold slow & torch light aura, `approachTarget`), `Dinosaur.js`, `ResourceNode.js`, `Campfire.js`, `Workbench.js`, `Shelter.js`, `ConstructionSite.js`, `LootItem.js`, `StashContainer.js`.
- `systems/`: `Inventory.js` (20 slots), `CraftingSystem.js` (campuran tas + peti via `resolveSlot`), `StructureSystem.js` (manajemen struktur, dock, shelter, persistence), `IslandSystem.js`, `SaveSystem.js` (skema `*ByIsland`), `SpawningSystem.js`, `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `StashSystem.js`, `PlacementSystem.js`, `PoolManager.js`.
- `ui/`: `InventoryHUD.js`, `InventoryModal.js`, `CraftingUI.js` (scrollable, auto-pull peti), `ConstructionModal.js` (auto-pull peti), `IslandTravelUI.js`, `StashModal.js`, `BossBar.js`, `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js`, `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment, Combat & Data-Driven Gear:** `ItemCatalog` + `Player` + `InventoryModal` + `InventoryHUD` terpadu.
2. **Quality & Tier System (T1–T5):** 5 tiers, 1% Flawless jackpot, scaling stat Tier 1–5.
3. **Inventory & Stash:** 20-slot inventory (`KANTONG 1`/`2`), 60s `drop_bag`, 10-slot `chest` dengan `SIMPAN CEPAT`.
4. **Visual Biome Overhaul & Alpha Boss:** Bioma Tropical/Arid/Volcanic + Alpha Tyranno Purba (`alpha_rex`).
5. **FASE 1 (DONE):** 3-pointer multi-touch, 10m day cycle, 3-Phase Hypothermia, Soft Rime Frost Vignette, touch-drag placement, `scene.start` island travel.
6. **FASE 2 (DONE — Refactor Cleanup Needed):** Auto-pull Peti (220px) di Blueprint & Meja Kerja, Handheld Torch (`torch`), Simple Shelter (`shelter`), & ekstraksi `StructureSystem.js`.

## IMMEDIATE PRIORITY (NEXT SESSION — BEFORE PHASE 3)
- [ ] **BugFix-S1 (`SaveSystem.js` & `StructureSystem.js`):**
  1. Perbaiki nama group di `StructureSystem.js` agar cocok dengan `WorldScene.js` (`structuresGroup`, `stashGroup`, `blueprintGroup`).
  2. Tambah `sheltersByIsland` di `SaveSystem.js` dan selaraskan `collectSaveData` / `restoreForIsland` ke skema `*ByIsland` (bukan `islands`).
  3. Perbaiki `onShelterClicked` agar memakai `scene.timeCycle`, `scene.player`, `scene.healthBar`, dan `scene.showFloatingText` (bukan `dayNightSystem`/`playerStats`/`showToast`).
  4. Kembalikan `staticImage` + collider pada `createDock()`, serta teruskan `entity` sebagai `ignoreEntity` di `moveStructure()`.
- [ ] **BugFix-S2 (`WorldScene.js` & `HealthBar.js`):**
  1. Daftarkan `this.scale.on('resize', this._onSceneResize)` di `WorldScene.create()`.
  2. Selaraskan `WorldScene.saveGame()` dengan skema `*ByIsland` yang dikembalikan `StructureSystem.collectSaveData()`.
  3. Perbaiki `HealthBar.setGearInfo` agar menampilkan nama alat akurat (`torch` = `'Obor'`, bukan `'Tombak'`).
  4. Hapus dead code legacy `CampfireSystem.js` dan fallback duplikat `torch_glow` di `Player.js`.

## Master Plan Jilid 2 Roadmap

### FASE 3: Pertahanan Markas & Ransel Tambahan
- [ ] **Step 3.1: Pagar Kayu & Gerbang Markas (Wooden Fence & Gate):** Struktur penghalang untuk menahan dinosaurus liar di luar area markas, dengan pintu gerbang yang bisa dibuka/tutup pemain.
- [ ] **Step 3.2: Ransel Kulit (Leather Backpack):** Slot perlengkapan baru (`equipSlot: 'backpack'`) di Paper Doll yang membuka `[ KANTONG 3 ]` (+10 slot -> total 30 slot).
- [ ] **Step 3.3: Universal Tag-Based Crafting:** Mendukung resep crafting menggunakan `TAGS.js` (misal bahan kategori `WOOD` atau `FUEL` apa pun bisa dipakai secara fleksibel).
