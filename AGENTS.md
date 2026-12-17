# AGENTS.md — Universal Engineering & Tool Rules

## 1. Read-Before-Edit & Tool Usage (CRITICAL)
- **Inspect First:** Always inspect target sections before editing. Never edit blindly.
- **Direct Execution:** Apply surgical, minimal edits without unnecessary boilerplate.
- **Read-Only Mode for Questions:** Reply concisely in text when asked to explain, audit, or plan.
- **Verify Names First:** Verify file paths, texture keys, item IDs, and Phaser 3.80 APIs before using them. Never invent non-existent methods (e.g., `textures.addAlias`).

## 2. Strict Modularity & File Size
- Keep every file focused on a single responsibility and strictly under **250–300 lines**.
- Keep pure data in `src/data/` (zero Phaser dependencies) so Node tests (`npm test`) run cleanly.
- Reuse existing catalogs, state keys, and helper functions instead of duplicating logic.
- Edit at most **1–2 files per Aider session**.

## 3. Minimal Diffs & Architectural Integrity
- Make minimal edits touching only required lines. Do not reformat untouched code.
- Do NOT alter public method signatures, item/island IDs, save schemas, or initialization order unless instructed.
- Always wire new modules into lifecycle hooks (`create`, `update`, `shutdown`, `destroy`).

## 4. Runtime, Memory & Cleanup Safety
- Avoid per-frame allocations inside hot loops (`update()`, `tick()`).
- Always clean up listeners, timers, tweens, and temporary objects on `destroy()` / `shutdown()`.
- Guard external references during teardown and verify `typeof fn === 'function'`.
- Never pass `undefined` to `.off(event, handler)`.

## 5. Phaser UI, Physics & Depth Guardrails
- **Viewport Pinning:** Every HUD and modal GameObject MUST call `.setScrollFactor(0)`.
- **Depth Hierarchy:** HUD/Quick buttons (`1000–1500`), Standard modals (`2000+`), VirtualJoystick (`3000–3001`), Overlays/Modals (`3500+`). Ensure modal child elements sit above their modal card background.
- **Input Isolation:** Call `if (e) e.stopPropagation();` inside UI `pointerdown` handlers.
- **Modal Symmetry:** Always toggle `VirtualJoystick.setEnabled(false)` and hide top-right HUD buttons on `openModal()`, and symmetrically restore them on `closeModal()`.
- **StaticBody Sync:** When relocating a static Arcade Sprite (e.g., `moveStructure`), always call `body.updateFromGameObject()` and reposition attached sprites.

## 6. Aider CLI Prompt Formatting Rules (STRICT)
Whenever generating an implementation plan for Aider CLI, output **EXACTLY ONE markdown code block** (` ```markdown `) containing:
1. Top lines for context reset and file management:
   `/res`
   `/read-only plan.md`
   `/read-only AGENTS.md`
   `/read-only <specific-code-reference-files-if-any>`
   `/add <target-edit-files-max-2>`
2. Followed by:
   - **Tujuan:** (Short summary of the task)
   - **Target File & Spesifikasi Kode:** (Exact technical specification)
   - **Unit Test:** (Unit test requirements)
3. Do NOT include terminal verification commands (`npm test` / `node --check`) inside the block (Aider runs them automatically).
4. NEVER include `CONTEXT.md` in `/read-only` or `/add`.
5. Outside the block, provide a clear stage title heading above and git commit command below.
