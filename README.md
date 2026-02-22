# daily-classic-game-2026-02-22-columns-level-gem-sets

<p align="center"><strong>Deterministic Columns with challenge presets, hold/hard-drop systems, and level-driven gem-set theming.</strong></p>
<p align="center">Match triads, trigger cascades, and watch gem symbols/colors rotate every level in a retro-editorial arcade shell.</p>

<p align="center">
  <img src="./playwright/main-actions/shot-0.png" width="70%" alt="Columns main board preview" />
</p>

## GIF Captures
- `Opening Descent`: `assets/gifs/opening-descent.gif`
- `Cascade Clear`: `assets/gifs/cascade-clear.gif`
- `Level Shift Gem Set`: `assets/gifs/level-shift-gem-set.gif`

## Quick Start
```bash
pnpm install
pnpm dev
```

## How To Play
- Move falling triads with `ArrowLeft` and `ArrowRight`.
- Rotate gem order with `ArrowUp`.
- Use `ArrowDown` for a soft drop.
- Use `Space` for hard drop scoring.
- Use `C` to hold/swap one triad per drop cycle.
- Pick challenge presets (`seed + starting level`) from the right-side control panel.
- Pause/resume with `P` and restart with `R`.
- Toggle accessibility contrast with `A` (or the UI toggle button).

## Rules
- The board is a 6x13 grid.
- A triad locks when it can no longer descend.
- Lines of 3+ matching gems clear in horizontal, vertical, and diagonal directions.
- Clears can cascade; each cascade resolves before the next triad spawn.
- Hold is limited to one swap per active drop cycle.
- Ghost projection row always previews the deterministic landing row.

## Scoring
- Base score: `cleared_cells * 10 * level`.
- Cascade bonus: `+50` for each additional cascade wave in one lock resolution.
- Hard drop bonus: `rows_travelled * 2 * level`.

## Twist
- Every 10 cleared lines advances one level.
- Each level switches to a new gem set (symbol + palette cycle), changing visual identity while retaining deterministic mechanics.
- Snapshot telemetry includes `comboDepth`, `holdPiece`, `ghostRow`, `themeId`, `accessibilityMode`, and `lastClearType` while preserving all original keys.

## Verification
```bash
pnpm test
pnpm build
WEB_GAME_URL="http://127.0.0.1:4173/?scripted_demo=1&seed=20260222" node scripts/capture_playwright.mjs
WEB_GAME_URL="http://127.0.0.1:4173/?scripted_demo=1&seed=20260222" node scripts/capture_playwright.mjs && \
  shasum playwright/main-actions/state-*.json
```

## Project Layout
```text
.
├── assets/
├── docs/plans/
├── playwright/main-actions/
├── scripts/
├── src/
├── design.md
├── progress.md
└── README.md
```
