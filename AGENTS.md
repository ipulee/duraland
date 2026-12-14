# AGENTS.md — Universal Engineering & Tool Rules

## 1. Read-Before-Edit & Tool Usage (CRITICAL)
- **Inspect First:** Before editing any file, always read the target section first using the file-reading tool (`read` with `offset`/`limit` for large files). Never edit blindly.
- **Direct Tool Execution:** When asked to modify, fix, or create files, apply changes directly using the workspace editing tools (`edit` / `write`) instead of outputting raw code blocks in chat.
- **Read-Only Mode for Questions:** If the user asks a question, explanation, audit, or implementation plan ("explain", "check", "review", "plan"), reply in concise text only without modifying any files.
- **Discover Before Guessing:** Never invent file paths, asset keys, entity IDs, or API endpoints. Use directory/search tools (`list_dir`, `glob`, `grep`) or read related files to verify exact names first.

## 2. Strict Modularity & File Size
- Keep every file focused on a single responsibility and strictly under **250–300 lines**.
- Never dump new systems, UI panels, or large data tables into existing core/manager files; extract them into dedicated modules and import cleanly.
- Reuse existing state keys, constants, and helper functions instead of duplicating logic.

## 3. Minimal Diffs & Architectural Integrity
- Make minimal, surgical edits touching only the lines required for the requested change. Never rewrite entire files or reformat untouched code unless explicitly instructed.
- Do NOT rename, remove, or alter existing public method signatures, event names, save/schema keys, or initialization order unless explicitly instructed.
- Do NOT delete existing features, assets, or fallback guards while adding new behavior.
- **End-to-End Integration:** Whenever creating a new module, component, or system, always wire it into the main entry point, lifecycle hooks, or frame loop so it is never left isolated.

## 4. Runtime, Memory & Cleanup Safety
- Avoid per-frame object/array allocations inside hot loops (`update()`, `tick()`, `render()`).
- Always clean up event listeners, timers, subscriptions, and temporary objects on destroy/cancel states.
- **Teardown & Null Safety:** Guard external references during teardown (`destroy`, `shutdown`) and verify `typeof fn === 'function'` before calling optional cleanup hooks.
- **Listener Hygiene:** Never pass `undefined` as a handler when unsubscribing (e.g., `.off(event, handler)`); store and guard the exact listener reference.

## 5. Token-Efficient Responses
- Keep explanations concise (2–3 bullet points max summarizing what changed and how to test it) to conserve context and API quota.