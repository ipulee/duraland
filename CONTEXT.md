# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, dual-thumb multi-touch control (`activePointers: 3`), in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js` (single source of truth untuk equipment stats, consumables, tags, dan helpers `isEquipable`, `isConsumable`, `getEquipSlot`), `RecipeCatalog.js` (`HAND`, `WORKBENCH`, `CAMPFIRE`), `AnimalCatalog.js` (`raptor`, `trike`, `alpha_rex` boss), `WorldCatalog.js` (10-minute dayDuration scaling), `TierCatalog.js` (Tiers 1–5, 1% Flawless jackpot).
- `scenes/`: `BootScene.js` (pre-bakes 2.5D textures terpusat termasuk bioma grounds, `dock_25d`, `workbench_25d`, `chest_25d`, `shelter_25d`, `torch_glow`, `frost_vignette`), `WorldScene.js` (orkestrator lifecycle Phaser yang ramping, delegasi struktur ke `StructureSystem`, transisi pulau bersih via `scene.start`).
- `entities/`: `Player.js` (data-driven equipment dari `ItemCatalog`, 3-phase cold slow & torch light aura, `approachTarget` auto-approach), `Dinosaur.js` (Alpha Boss 3-pattern rotation + enraged phase + Tier 4/5 drops), `ResourceNode.js` (T1-T3 harvest + 1% jackpot), `Campfire.js`, `Workbench.js`, `Shelter.js`, `ConstructionSite.js` (blueprint site dengan chest auto-pull & refund), `LootItem.js`, `StashContainer.js` (60s `drop_bag`, 10-slot `chest`).
- `systems/`: `Inventory.js` (20 slots default), `CraftingSystem.js` (mendukung campuran bahan tas + peti via `resolveSlot`), `StructureSystem.js` (mengelola seluruh pembuatan, interaksi, perpindahan, dock, respawn shelter, dan save/restore struktur per pulau), `IslandSystem.js`, `SaveSystem.js`, `SpawningSystem.js`, `TimeCycleSystem.js` (termasuk `skipToMorning()`), `SurvivalTickSystem.js` (3-phase hypothermia + thawing + proteksi torch/campfire/armor), `InteractionSystem.js`, `StashSystem.js` (`findNearbyChests`, `pullItemFromChests`, `transferSlot`, `transferAll`, `quickStack`), `PlacementSystem.js` (16px snap grid + touch-drag gesture + collision & aura preview), `PoolManager.js`.
- `ui/`: `InventoryHUD.js` (data-driven quick buttons: ALAT, OBAT, MAKAN), `InventoryModal.js` (data-driven Paper Doll & `KANTONG 1`/`2` tabs), `CraftingUI.js` (scrollable recipe list, `HAND` vs `WORKBENCH`, auto-pull bahan dari peti sekitar 220px), `ConstructionModal.js` (auto-pull bahan peti sekitar 220px), `IslandTravelUI.js`, `StashModal.js` (`KANTONG 1`/`2`, `AMBIL SEMUA`, `SIMPAN CEPAT`, `PINDAH`/`BONGKAR`), `BossBar.js`, `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js`, `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment, Combat & Data-Driven Gear:** `ItemCatalog` sebagai Single Source of Truth untuk senjata, alat, obor, armor, & consumable; Paper Doll dinamis.
2. **Quality & Tier System (T1–T5):** 5 tiers (Biasa–Sempurna), 1% Flawless jackpot, scaling stat Tier 1–5.
3. **Inventory & Stash:** 20-slot inventory (`KANTONG 1`/`2`), 60s ground `drop_bag`, 10-slot `chest` dengan `SIMPAN CEPAT`, dan 3 tombol HUD cepat data-driven.
4. **Visual Biome Overhaul & Alpha Boss:** Bioma Tropical/Arid/Volcanic + Alpha Tyranno Purba (`alpha_rex`) dengan persistent cooldown & `BossBar`.
5. **Base Building (Durango Style):** `StructureSystem` terpusat, `PlacementSystem` dengan touch-drag & snap grid 16px, `ConstructionSite` blueprint, serta `PINDAH`/`BONGKAR`.
6. **FASE 1 — Kontrol Mobile & Hipotermia 3 Fase:**
   - [x] 3-pointer multi-touch & siklus hari 10 menit.
   - [x] 3-Phase Progressive Hypothermia (Cold -> Freezing 50% slow -> Frostbite -1 HP/s) + 2x toleransi `leather_armor` + thawing bertahap.
   - [x] Soft Rime Frost Vignette screen overlay (mengikuti `coldPhase` 0–3).
   - [x] Smooth touch-drag gesture di `PlacementSystem` + transisi pulau bersih (`scene.start`).
7. **FASE 2 — Markas Pintar & Perlengkapan Malam:**
   - [x] Auto-pull material dari Peti sekitar (radius 220px) di `ConstructionModal` dan `CraftingUI` (Meja Kerja).
   - [x] Handheld Torch (`torch`): sprite di tangan, aura cahaya malam lembut mengikuti pemain, dan kekebalan hipotermia.
   - [x] Simple Shelter (`shelter`): tidur lewati malam (`skipToMorning` + camera fade + full HP heal) dan titik respawn sekunder per pulau.

## Master Plan Jilid 2 Roadmap

### FASE 3: Pertahanan Markas & Ransel Tambahan (NEXT)
- [ ] **Step 3.1: Pagar Kayu & Gerbang Markas (Wooden Fence & Gate):** Struktur penghalang untuk menahan dinosaurus liar agar tidak masuk ke area markas pemain, dengan pintu gerbang yang dapat dibuka/tutup pemain.
- [ ] **Step 3.2: Ransel Kulit (Leather Backpack):** Slot perlengkapan baru (`equipSlot: 'backpack'`) di Paper Doll yang membuka `[ KANTONG 3 ]` (+10 slot -> total 30 slot).
- [ ] **Step 3.3: Universal Tag-Based Crafting:** Mendukung resep crafting menggunakan `TAGS.js` (misal bahan kategori `WOOD` atau `FUEL` apa pun bisa dipakai secara fleksibel).
