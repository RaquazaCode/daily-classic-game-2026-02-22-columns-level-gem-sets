# Design

## Core Loop
Columns runs on a deterministic fixed-step loop on a 6x13 board. A falling triad descends one row at each interval and locks when blocked. When locked, the engine scans for horizontal, vertical, and diagonal lines of 3+ matching gems. Matched cells clear, gravity compacts each column, and cascades resolve until stable.

## Expansion Systems
- **Hold mechanic**: one hold/swap allowed per active drop cycle.
- **Ghost projection**: each frame calculates deterministic landing row for the active triad.
- **Hard drop**: instant lock to ghost row with deterministic score bonus.
- **Challenge presets**: selectable startup presets with fixed `seed + startingLevel` pairs.
- **Accessibility mode**: `standard` and `high_contrast` rendering profiles.

## Twist
The active gem set changes with level. Every 10 cleared lines increments level, and each level maps to a deterministic gem-set index (`(level - 1) % setCount`). This changes color/symbol presentation without changing core collision logic.

## Determinism
A seeded LCG drives triad color generation. In scripted mode (`?scripted_demo=1`), no realtime frame loop is required for verification; automation advances state only through `window.advanceTime(ms)`. State snapshots come from `window.render_game_to_text()` and include:
- `mode`
- `score`
- `level`
- `linesCleared`
- `activeGemSet`
- `board`
- `falling`
- `seed`
- `comboDepth`
- `holdPiece`
- `ghostRow`
- `themeId`
- `accessibilityMode`
- `lastClearType`

## Controls
- `ArrowLeft` / `ArrowRight`: move triad horizontally
- `ArrowDown`: soft drop
- `ArrowUp`: rotate triad order
- `Space`: hard drop
- `C`: hold / swap
- `A`: accessibility mode toggle
- `P`: pause/resume
- `R`: reset to initial seeded state
