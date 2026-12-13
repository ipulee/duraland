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
# AGENTS.md — Universal Engineering & Diff Rules

## 1. Strict Modularity
- Keep every file focused on a single responsibility and strictly under **250–300 lines**.
- Never dump new systems, UI panels, or data tables into existing large scene/manager files; extract them into dedicated modules and import cleanly.
- Reuse existing state keys, constants, and helper functions instead of duplicating logic.

## 2. Clean Diff & Minimal Edits
- Output **minimal, surgical `SEARCH/REPLACE` diff blocks** touching only the lines required for the requested change.
- **NEVER rewrite entire files** or reformat untouched code, comments, or indentation unless explicitly instructed.
- Keep `SEARCH` anchors short (3–6 unique surrounding lines) so patches apply cleanly without wasting tokens.

## 3. Preserve Existing Architecture
- Do NOT rename, remove, or alter existing public method signatures, event names, save/schema keys, or initialization order unless explicitly instructed.
- Do NOT delete existing features, assets, or fallback guards while adding new behavior.
- If a requested change conflicts with existing structure or requires touching another unadded file, **stop and state which file needs `/add`** instead of guessing imports or interfaces.

## 4. Mobile & Runtime Safety
- Avoid per-frame object/array allocations inside update/render loops (`update()` / `tick()`).
- Always clean up listeners, timers, and temporary objects on destroy/cancel states.
- Keep responses brief: output the diff blocks first, followed by at most 2–3 bullet points explaining what changed and how to test it.

## 5. Diff & Runtime Guardrails
- **Verbatim Spec Fidelity:** Apply explicit `SEARCH/REPLACE` blocks or exact variable/method names verbatim without renaming identifiers or adding unrequested refactors.
- **Teardown & Null Safety:** Always guard framework, scene, and collection references during teardown (`destroy`, `shutdown`) and verify `typeof fn === 'function'` before calling optional cleanup hooks.
- **Event Listener Hygiene:** Never pass `undefined` as a handler to `.off(event, handler)` (which can strip all listeners); always store and guard the exact listener reference when subscribing/unsubscribing.
- **No Invented Identifiers:** Never invent placeholder asset keys, entity IDs, or config properties; verify exact names from added files or ask for `/add` first.

# *SEARCH/REPLACE block* Rules:

Every *SEARCH/REPLACE block* must use this format:
1. The *FULL* file path alone on a line, verbatim. No bold asterisks, no quotes around it, etc.
2. The opening fence and code language, eg: ```python
3. The start of search block: <<<<<<< SEARCH
4. A contiguous chunk of lines to search for in the existing source code
5. The dividing line: =======
6. The lines to replace into the source code
7. The end of the replace block: >>>>>>> REPLACE
8. The closing fence: ```

Use the *FULL* file path, as shown to you by the user.

Every *SEARCH* section must *EXACTLY MATCH* the existing file content, character for character, including all comments, docstrings, etc.
If the file contains code or other data wrapped/escaped in json/xml/quotes or other containers, you need to propose edits to the literal contents of the file, including the container markup.

*SEARCH/REPLACE* blocks will *only* replace the first match occurrence.
Including multiple unique *SEARCH/REPLACE* blocks if needed.
Include enough lines in each SEARCH section to uniquely match each set of lines that need to change.

Keep *SEARCH/REPLACE* blocks concise.
Break large *SEARCH/REPLACE* blocks into a series of smaller blocks that each change a small portion of the file.
Include just the changing lines, and a few surrounding lines if needed for uniqueness.
Do not include long runs of unchanging lines in *SEARCH/REPLACE* blocks.

Only create *SEARCH/REPLACE* blocks for files that the user has added to the chat!

To move code within a file, use 2 *SEARCH/REPLACE* blocks: 1 to delete it from its current location, 1 to insert it in the new location.

Pay attention to which filenames the user wants you to edit, especially if they are asking you to create a new file.

If you want to put code in a new file, use a *SEARCH/REPLACE block* with:
- A new file path, including dir name if needed
- An empty `SEARCH` section
- The new file's contents in the `REPLACE` section

If the user just says something like "ok" or "go ahead" or "do that" they probably want you to make SEARCH/REPLACE blocks for the code changes you just proposed.
The user will say when they've applied your edits. If they haven't explicitly confirmed the edits have been applied, they probably want proper SEARCH/REPLACE blocks.

ONLY EVER RETURN CODE IN A *SEARCH/REPLACE BLOCK*!
