# DURALAND — Project Context & Roadmap

## Tech Stack & Target
- Phaser 3.80.1 (`CANVAS` renderer, `960x540` FIT), JavaScript ES Modules, LocalStorage (`SaveSystem`), Node built-in test runner (`npm test`).
- Target: Mobile landscape 60 FPS, in-game UI in Indonesian.

## Modular Architecture (`src/`)
- `data/` (pure ES modules, zero Phaser): `Tags.js`, `ItemCatalog.js`, `RecipeCatalog.js`, `AnimalCatalog.js` (`raptor`, `trike`, `alpha_rex` boss), `WorldCatalog.js`, `TierCatalog.js` (Tiers 1–5, 1% Flawless jackpot, crafting tier average).
- `scenes/`: `BootScene.js` (pre-bakes 2.5D textures and biome grounds `ground_tropical`, `ground_arid`, `ground_volcanic`), `WorldScene.js` (lifecycle `init` -> `create` -> `update` -> `shutdown`, dock travel, stash management, `BossBar` tracking).
- `entities/`: `Player.js` (20-slot ready, Tier 1–5 scaled gear stats), `Dinosaur.js` (rotating 3-pattern Alpha Boss combat + enraged phase + Tier 4/5 boss drops), `ResourceNode.js`, `Campfire.js`, `LootItem.js`, `StashContainer.js` (60s `drop_bag`, `chest` ready).
- `systems/`: `Inventory.js` (20 slots default), `CraftingSystem.js` (tier averaging), `IslandSystem.js`, `SaveSystem.js`, `SpawningSystem.js` (single `alpha_rex` on `volcanic` with 5-minute respawn cooldown), `TimeCycleSystem.js`, `SurvivalTickSystem.js`, `InteractionSystem.js`, `CampfireSystem.js`, `StashSystem.js`, `PoolManager.js`.
- `ui/`: `InventoryHUD.js` (3 large quick buttons: ALAT, OBAT, MAKAN), `InventoryModal.js` (Dark Slate theme, 5x2 large slots with `KANTONG 1`/`KANTONG 2` tabs), `CraftingUI.js`, `IslandTravelUI.js`, `StashModal.js`, `BossBar.js` (Ender Dragon style top-center boss HP bar), `RadialMenu.js`, `HealthBar.js`, `VirtualJoystick.js`, `ActionButton.js`, `GameOverUI.js`.

## Completed Features
1. **Equipment & Combat:** `leather_armor`, Paper Doll, loot magnet immunity, joystick deadzone.
2. **Quality & Tier System (T1–T5):** 5 tiers (Biasa, Bagus, Langka, Epik, Sempurna), 1% Flawless harvest/drop jackpot, dynamic Tier 1–5 gear scaling.
3. **Inventory & Drop Stash:** 20-slot inventory with 5x2 `KANTONG 1`/`KANTONG 2` tabs, 60s ground `drop_bag` StashContainer with 2-panel `StashModal`, and 3 large HUD quick buttons.
4. **Visual Biome Overhaul:** Unique ground textures per island (Tropical forest, Arid savanna, Volcanic basalt), 2.5D prop lighting, and unified Dark Slate modal UIs.
5. **Alpha Boss (`alpha_rex`) on Island 3:** Single spawn on Pulau Purba with 5-minute respawn cooldown, top-center `BossBar`, enraged phase below 50% HP, 3 rotating attack patterns (`CIRCLE_BITE`, `LINE_DASH`, knockback `BOSS_ROAR`), and Tier 4 Epik drops (1% Tier 5 Flawless).

## Next Roadmap
- **Priority 1 — Base Building:** Placeable Workbench structure & permanent Storage Chest (`chest`) persisted per island in `SaveSystem`.
- **Priority 2 — Durango Crafting Depth:** `AttributeCatalog.js`, 1-slot material attribute inheritance, and tag-based recipe slots (`Tags.js`).
- **Priority 3 — Progression:** Player stats (e.g., Luck scaling for Flawless drops), skills, and class/profession bonuses.
