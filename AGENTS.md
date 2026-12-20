# AGENTS.md — Universal Tool & Coding Rules for Aider CLI

## 1. Read-Before-Edit & Tool Usage (CRITICAL)
- **Inspect First:** Always read the target section before editing. Never edit blindly.
- **Direct Execution:** Apply surgical, minimal edits without unnecessary boilerplate.
- **Verify Exact Identifiers First (CRITICAL):** Always inspect `WorldScene.js`, `SaveSystem.js`, and target files before writing references. Never invent property names! Always use exact canonical names:
  - Physics Groups: `structuresGroup`, `stashGroup`, `blueprintGroup`, `resourceNodes`, `dinoGroup`, `lootGroup`.
  - Scene Systems & Helpers: `scene.timeCycle`, `scene.player`, `scene.healthBar`, `scene.structureSystem`, `scene.interactionSystem`, `scene.showFloatingText(...)`.
  - Save Keys: `campfiresByIsland`, `workbenchesByIsland`, `chestsByIsland`, `blueprintsByIsland`, `sheltersByIsland`, `fencesByIsland`, `gatesByIsland`, `equippedWeapon`, `equippedArmor`, `equippedBackpack`.
  - Never invent non-existent Phaser APIs (e.g., `textures.addAlias`, `virtualJoystick.isPointerInDeadZone`).
- **Test Files in `/add`:** Whenever a task modifies or adds unit tests, place the test file inside `/add` (never under `/read-only`).

## 2. Strict Modularity & File Size
- Keep every file focused on a single responsibility and strictly under **250–300 lines**.
- Keep pure data in `src/data/` (zero Phaser dependencies) so Node tests (`npm test`) run cleanly.
- **Data-Driven Design:** Never hardcode item IDs, weapon stats, consumable effects, icon keys, or equip slots inside `Player.js`, `InventoryModal.js`, `InventoryHUD.js`, `CraftingUI.js`, or `HealthBar.js`. Always query `ItemCatalog`, `RecipeCatalog` (including tag-based costs via `CraftingSystem.matchesCost`), `AnimalCatalog`, and `WorldCatalog`.
- **Structure Lifecycle:** Register all new base structures inside `src/systems/StructureSystem.js`, `src/systems/PlacementSystem.js` (`getTextureKey`), `src/entities/ConstructionSite.js`, and `ItemCatalog.#structureIcons`, keeping `WorldScene.js` lean as a pure lifecycle orchestrator.
- **Centralized Textures:** Pre-bake all shared 2.5D sprites, icons, glow overlays, and UI textures inside `BootScene.js` (`bakeAllTextures`).
- Edit at most **1–2 files per Aider session** (or max 3–4 when tightly coupled across data/UI/tests).

## 3. Minimal Diffs & Architectural Integrity
- Make minimal edits touching only required lines. Do not reformat untouched code.
- Do NOT alter public method signatures, item/island IDs, save schemas, or initialization order unless instructed.
- Always wire new modules, event listeners (e.g., `scale.on('resize', ...)`), and physics colliders into lifecycle hooks (`create`, `update`, `shutdown`, `destroy`).

## 4. Runtime, Memory & Cleanup Safety
- Avoid per-frame allocations inside hot loops (`update()`, `tick()`, `updateAI()`). Pre-allocate reusable `Phaser.Geom` / text objects in constructors.
- Always clean up listeners, timers, tweens, and temporary objects on `destroy()` / `shutdown()`.
- Guard external references during teardown and verify `typeof fn === 'function'`.
- Never pass `undefined` to `.off(event, handler)`.
- Use `this.scene.start(...)` instead of `scene.restart(...)` for clean island transitions.
- `WorldScene.shutdown()` vs `destroy()`: Island transitions call `WorldScene.shutdown()` (not `destroy()`), so all UI/HUD components registering `scale.on('resize')` or event listeners MUST be destroyed and nulled in `shutdown()`.
- `Inventory.removeItem(id, count)` returns **boolean (`true`/`false`)**, not item count; use `removeFromSlot(idx, count)` when exact count/quality is required, and query `inventory.canAddItem()` / `inventory.canAddItems()` before refund/dismantle.
- Always call `showFloatingText(x, y, message, color)` with coordinates `(x, y)` as the first two arguments.

## 5. Phaser UI, Physics & Depth Guardrails
- **Viewport Pinning:** Every HUD and modal GameObject MUST call `.setScrollFactor(0)`.
- **Depth Hierarchy:** HUD/Quick buttons (`1000–1500`), Standard modals (`2000+`), VirtualJoystick (`3000–3001`), Overlays/Modals (`3500+`). Ensure modal child elements sit above their modal card background.
- **HUD Button Accessors:** Top-right HUD buttons live in `scene.inventoryModal?.bagButton` and `scene.craftingUI?.toggleButton` (never directly on `scene`).
- **Input Isolation:** Call `if (e) e.stopPropagation();` and check joystick deadzone (`pointer.x < 180 && pointer.y > scene.scale.height - 180`) inside interactive world entity `pointerdown` handlers.
- **Modal Symmetry:** Always toggle `VirtualJoystick.setEnabled(false)` and hide top-right HUD buttons on `openModal()`, and symmetrically restore them on `closeModal()`.
- **StaticBody Sync:** When relocating a static Arcade Sprite (e.g., `moveStructure`), preserve and restore custom `body.width`/`height`/`offset` after calling `body.updateFromGameObject()`, and reposition attached sprites (`glowSprite`, labels), passing `entity` as `ignoreEntity` to `PlacementSystem`.

## 6. Token-Efficient Responses
- Keep explanations and summaries concise (2–3 bullet points).
