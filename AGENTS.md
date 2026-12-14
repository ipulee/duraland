# AGENTS.md — Universal Engineering & Tool Rules

## 1. Read-Before-Edit & Tool Usage (CRITICAL)
- **Inspect First:** Always read the target section before editing. Never edit blindly.
- **Direct Execution:** When asked to modify, fix, or create files, apply minimal edits directly without unnecessary boilerplate.
- **Read-Only Mode for Questions:** If asked for an explanation, audit, or plan, reply concisely in text without modifying files.
- **Verify Names First:** Never guess file paths, texture keys, item IDs, or method signatures. Verify against existing files first.

## 2. Strict Modularity & File Size
- Keep every file focused on a single responsibility and strictly under **250–300 lines**.
- Keep pure data in `src/data/` (no Phaser dependencies) so Node tests (`npm test`) can import them directly.
- Reuse existing catalogs, state keys, and helper functions instead of duplicating logic.

## 3. Minimal Diffs & Architectural Integrity
- Make minimal, surgical edits touching only the lines required for the task. Do not rewrite untouched code.
- Do NOT rename, remove, or alter existing public method signatures, item/island IDs, save keys (`SaveSystem`), or initialization order unless explicitly instructed.
- Always wire new modules into lifecycle hooks (`create`, `update`, `shutdown`, `destroy`) so nothing is left isolated.

## 4. Runtime, Memory & Cleanup Safety
- Avoid per-frame object/array allocations inside hot loops (`update()`, `tick()`).
- Always clean up listeners, timers, tweens, and temporary objects on `destroy()` / `shutdown()`.
- Guard external references during teardown and verify `typeof fn === 'function'` before calling optional hooks.
- Never pass `undefined` to `.off(event, handler)`; store and pass the exact listener reference.

## 5. Phaser UI & Integration Guardrails
- **Viewport Pinning:** Every HUD and modal GameObject MUST call `.setScrollFactor(0)` so it stays fixed to the camera viewport rather than world coordinates.
- **Depth Hierarchy & Input Isolation:** Respect UI layers (`1000–1500` HUD/quick buttons, `2000+` standard modals, `3000–3001` VirtualJoystick, `3100+` / `5000+` top overlay modals) and call `if (e) e.stopPropagation();` inside UI `pointerdown` handlers.
- **Verify Return Shapes:** Always check exact return values of system methods (e.g., `{ moved }` object from `StashSystem.transferSlot` vs boolean) before writing `if` checks in UI.

## 6. Token-Efficient Responses
- Keep summaries concise (2–3 bullet points covering what changed and how to verify).
