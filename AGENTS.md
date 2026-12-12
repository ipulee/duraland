# AGENTS.md — Coding & Diff Rules

## 1. Strict Modularity
- Keep every file focused on a single responsibility and strictly under **250–300 lines**.
- Never dump new systems, UI panels, or data tables into existing large scene/manager files; extract them into dedicated modules under `src/` and import cleanly.
- Reuse existing state keys, constants, and helper functions instead of duplicating logic.

## 2. Clean Diff & Minimal Edits
- Output **minimal, surgical `SEARCH/REPLACE` diff blocks** touching only the lines required for the requested change.
- **NEVER rewrite entire files** or reformat untouched code, comments, or indentation.
- Keep `SEARCH` anchors short (3–6 unique surrounding lines) so patches apply cleanly without wasting tokens.

## 3. Preserve Existing Architecture
- Do NOT rename, remove, or alter existing public method signatures, event names, save/schema keys, or initialization order unless explicitly instructed.
- Do NOT delete existing features, assets, or fallback guards while adding new behavior.
- If a requested change conflicts with existing structure or requires touching another unadded file, **stop and state which file needs `/add`** instead of guessing imports or interfaces.

## 4. Mobile & Runtime Safety
- Avoid per-frame object/array allocations inside update/render loops (`update()` / `tick()`).
- Always clean up listeners, timers, and temporary objects on destroy/cancel states.
- Keep responses brief: output the diff blocks first, followed by at most 2–3 bullet points explaining what changed and how to test it.
