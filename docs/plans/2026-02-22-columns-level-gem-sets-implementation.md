# Columns Level Gem Sets Implementation Plan

> **For Implementer:** Optional process aid: use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a deterministic Columns web game with level-based gem-set twists and automation hooks.

**Architecture:** Keep gameplay logic pure in `src/game.ts` and UI/runtime wiring in `src/main.ts`. Drive deterministic automation through hook methods (`window.advanceTime`, `window.render_game_to_text`) and scripted Playwright actions.

**Tech Stack:** TypeScript, Vite, Vitest, Playwright capture script.

---

## Completed Scope
- Deterministic 6x13 grid Columns loop with falling triads.
- Horizontal/vertical/diagonal match detection and cascading clears.
- Level progression every 10 lines with gem-set cycling twist.
- Keyboard controls: left/right/down, rotate, pause (`P`), reset (`R`).
- Browser hooks for automation replay and state snapshots.
- Unit tests and production build validation.

## Files
- `src/game.ts`: deterministic rules engine and snapshot serializer.
- `src/main.ts`: rendering, input bridge, and hook exposure.
- `src/game.test.ts`: match, gravity, rotation, and progression tests.
- `scripts/capture_playwright.mjs`: deterministic screenshot/state capture runner.
- `playwright_actions.json`: scripted input action sequence.

## Verification Commands
- `pnpm test`
- `pnpm build`
- `WEB_GAME_URL="http://127.0.0.1:4173/?scripted_demo=1&seed=20260222" node scripts/capture_playwright.mjs`
