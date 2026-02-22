# daily-classic-game-2026-02-22-columns-level-gem-sets

<p align="center"><strong>Deterministic Columns with a level-driven gem-set twist.</strong></p>
<p align="center">Match triads, trigger cascades, and watch gem symbols/colors rotate every level.</p>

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
- Pause/resume with `P` and restart with `R`.

## Rules
- The board is a 6x13 grid.
- A triad locks when it can no longer descend.
- Lines of 3+ matching gems clear in horizontal, vertical, and diagonal directions.
- Clears can cascade; each cascade resolves before the next triad spawn.

## Scoring
- Base score: `cleared_cells * 10 * level`.
- Cascade bonus: `+50` for each additional cascade wave in one lock resolution.

## Twist
- Every 10 cleared lines advances one level.
- Each level switches to a new gem set (symbol + palette cycle), changing visual identity while retaining deterministic mechanics.

## Verification
```bash
pnpm test
pnpm build
WEB_GAME_URL="http://127.0.0.1:4173/?scripted_demo=1&seed=20260222" node scripts/capture_playwright.mjs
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
