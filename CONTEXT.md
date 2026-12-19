# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, dual-thumb multi-touch control (`activePointers: 3`), in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js` (termasuk `LEATHER`, `WOOD`, `FUEL`, `STONE`, dll), `ItemCatalog.js` (Single Source of Truth untuk stats, consumables, tags, structure icons `#structureIcons`, `isEquipable`, `isConsumable`, `getEquipSlot`), `RecipeCatalog.js` (`HAND`, `WORKBENCH`, `CAMPFIRE` dengan dukungan `tag`-based costs), `AnimalCatalog.js` (`raptor`, `trike`, `alpha_rex` dengan drop `meat` + `leather`), `WorldCatalog.js` (10-minute dayDuration scaling), `TierCatalog.js` (Tiers 1–5, 1% Flawless jackpot).
- `scenes/`: `BootScene.js` (pre-bakes terpusat: bioma grounds, `dock_25d`, `workbench_25d`, `chest_25d`, `shelter_25d`, `fence_25d`, `gate_closed_25d`, `gate_open_25d`, `icon_leather`, `icon_backpack`, `torch_glow`, `frost_vignette`), `WorldScene.js` (orkestrator lifecycle ramping, dual buttons `actionButton` + `interactButton`, physics groups: `structuresGroup`, `stashGroup`, `blueprintGroup`, `resourceNodes`, `dinoGroup`, `lootGroup`).
- `entities/`: `Player.js` (data-driven weapon/armor/backpack equipment, 3-phase cold slow & torch light aura, `approachTarget`, `unequipBackpack`), `Dinosaur.js` (Alpha Boss + zero-allocation `isBlockedByFence()` Line-of-Sight check menahan aggro/AoE/dash melintasi pagar/gerbang tertutup), `ResourceNode.js`, `Campfire.js`, `Workbench.js`, `Shelter.js`, `Fence.js` (menangani `'fence'` & `'gate'` buka/tutup 48px seamless collider), `ConstructionSite.js`, `LootItem.js`, `StashContainer.js`.
- `systems/`: `Inventory.js` (20 slots default, `setMaxSlots` & `hasItemsInRange` dinamis hingga 30+ slots), `CraftingSystem.js` (campuran tas + peti `resolveSlot` + universal tag matching `matchesCost` / `countInventoryForCost`), `StructureSystem.js` (manajemen seluruh struktur, dock, shelter, fence/gate, persistence `*ByIsland`), `IslandSystem.js`, `SaveSystem.js` (skema `*ByIsland` lengkap termasuk `fencesByIsland`, `gatesByIsland`, `sheltersByIsland`, `equippedBackpack`), `SpawningSystem.js`, `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js` (dual-action `handleActionPress` & `handleInteractPress` + masak `TAGS.FUEL`), `StashSystem.js`, `PlacementSystem.js` (16px snap grid + 48px magnetic auto-snap pagar/gerbang + touch-drag), `PoolManager.js`.
- `ui/`: `ActionButton.js` (mendukung multi-instance fleksibel dengan `offsetX/Y`, emoji, & `setContext`), `InventoryHUD.js`, `InventoryModal.js` (Paper Doll dengan slot `SENJATA`, `ARMOR`, `RANSEL` + tab dinamis `KANTONG 1/2/3`), `CraftingUI.js` (scrollable, tag-based picker, auto-pull peti 220px), `ConstructionModal.js`, `IslandTravelUI.js`, `StashModal.js` (tab dinamis `KANTONG 1/2/3`), `BossBar.js`, `RadialMenu.js`, `HealthBar.js` (data-driven gear label), `VirtualJoystick.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment, Combat & Data-Driven Gear:** `ItemCatalog` + `Player` + `InventoryModal` + `InventoryHUD` + `HealthBar` terpadu & data-driven.
2. **Quality & Tier System (T1–T5):** 5 tiers, 1% Flawless jackpot, scaling stat Tier 1–5.
3. **Inventory & Stash:** 20-30 slot inventory dinamis (`KANTONG 1/2/3`), 60s `drop_bag`, 10-slot `chest` dengan `SIMPAN CEPAT`.
4. **Visual Biome Overhaul & Alpha Boss:** Bioma Tropical/Arid/Volcanic + Alpha Tyranno Purba (`alpha_rex`).
5. **FASE 1 (DONE):** 3-pointer multi-touch, 10m day cycle, 3-Phase Hypothermia, Soft Rime Frost Vignette, touch-drag placement, `scene.start` island travel.
6. **FASE 2 (DONE):** Auto-pull Peti (220px) di Blueprint & Meja Kerja, Handheld Torch (`torch`), Simple Shelter (`shelter`), & `StructureSystem.js` cleanup.
7. **FASE 3 (DONE):**
   - [x] **Step 3.0:** Item Kulit Dino (`leather`), drop dino realistis (`meat` + `leather`), & rebalance resep (`leather_armor`, `shelter`).
   - [x] **Step 3.1:** Pagar Kayu (`fence`) & Gerbang (`gate`) dengan 48px Magnetic Auto-Snap tanpa celah, toggle buka/tutup, & LoS `isBlockedByFence()` mencegah dino menyerang menembus pagar.
   - [x] **Step 3.2:** Dual Action Buttons (`⚔️ SERANG` vs `✋ INTERAKSI` kontekstual bergaya klik kiri/kanan Minecraft).
   - [x] **Step 3.3:** Ransel Kulit (`leather_backpack`) di slot Paper Doll & ekspansi dinamis 30 slot (`[ KANTONG 3 ]` di Tas & Peti).
   - [x] **Step 3.4:** Universal Tag-Based Crafting (`TAGS.WOOD` untuk Obor, `TAGS.FUEL` untuk Api Unggun).

## Master Plan Jilid 2 Roadmap

### FASE 4: Ekspansi Survival, Gear Tulang, & Ancaman Markas (NEXT)
- [ ] **Step 4.1: Material Tulang (`bone`) & Beri Hutan (`berry` + Semak Beri):** Drop tulang dari dino (Trike/Alpha) dan sumber pangan cepat dari semak beri di pulau.
- [ ] **Step 4.2: Senjata & Alat Tier Tulang (`bone_spear`, `bone_axe`) serta Sup Hangat (`warm_soup`):** Upgrade alat/senjata lanjutan di Meja Kerja dan masakan penghangat tubuh di Api Unggun.
- [ ] **Step 4.3: Perbaikan/Ketahanan Pagar vs Serangan Dino (Opsional Siege):** Struktur pertahanan memiliki HP atau kemampuan perbaikan saat diserang Alpha Boss/Trike, serta peningkatan audio/efek visual.
