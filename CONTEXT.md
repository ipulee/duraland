# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js`, `RecipeCatalog.js`, `AnimalCatalog.js`, `WorldCatalog.js`, `TierCatalog.js` (Tiers 1–5, jackpot roll, average crafting tier).
- `scenes/`: `BootScene.js` (pre-bakes 2.5D textures, biome grounds `ground_tropical`, `ground_arid`, `ground_volcanic`), `WorldScene.js` (lifecycle `init` -> `create` -> `update` -> `shutdown`, dock travel, stash management, dynamic biomes).
- `entities/`: `Player.js` (20-slot ready, tier-scaled stats), `Dinosaur.js`, `ResourceNode.js` (Tier 1–3 island harvest + 1% Flawless jackpot), `Campfire.js`, `LootItem.js`, `StashContainer.js` (60s drop_bag).
- `systems/`: `Inventory.js` (20 slots default), `CraftingSystem.js` (tier averaging), `IslandSystem.js`, `SaveSystem.js`, `SpawningSystem.js`, `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `CampfireSystem.js`, `StashSystem.js`, `PoolManager.js`.
- `ui/`: `InventoryHUD.js` (3 large quick buttons: ALAT, OBAT, MAKAN), `InventoryModal.js` (modern Dark Slate theme, 5x2 large slots with KANTONG 1/2 tabs), `CraftingUI.js`, `IslandTravelUI.js`, `StashModal.js`, `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js` (visibility toggle), `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment & Combat:** `leather_armor`, Paper Doll, loot magnet immunity, joystick deadzone.
2. **Quality & Tier System (T1–T5):** Replaced raw Q:1–100 with 5 tiers (Biasa, Bagus, Langka, Epik, Sempurna). 1% Flawless harvest jackpot. Dynamic gear stats scaling.
3. **Inventory Expansion:** 20-slot inventory with clean 5x2 large slot pagination (`KANTONG 1` and `KANTONG 2`).
4. **Visual Biome Overhaul:** Unique ground textures per island (Tropical lush forest, Arid savanna clay, Volcanic basalt ash) with polished 2.5D tree/rock lighting and matching ocean tones.
5. **Drop Stash & Quick HUD:** 60s auto-expiry ground drop bags, StashModal transfer, and 3 large thumb-friendly HUD quick buttons.

## Next Roadmap
- **Session 1 (Quick Patch):** Fix CraftingUI element depths (`depth: 3502+`), correct Dinosaur meat drop tier scaling (`TierCatalog.rollHarvestTier`), clean up InventoryModal tab text (`KANTONG 1` / `KANTONG 2`), and normalize HUD button depths to 1500.
- **Session 2 (Boss Alpha Dino):** Spawn 1 Alpha Boss on Island 3 (Pulau Purba) with Ender Dragon style top-screen BossBar, 5-minute respawn cooldown, unique combat AI, and guaranteed Tier 4 drop with 1% Tier 5 Flawless jackpot.
- **Session 3 (Base Building):** Placeable Workbench and permanent Storage Chest (`chest`) saved per island in `SaveSystem`.
