export type Cell = number | null;
export type GameMode = "running" | "paused" | "gameover";

export interface FallingTriad {
  x: number;
  y: number;
  colors: [number, number, number];
}

export interface MatchResult {
  cells: Set<string>;
  lines: number;
}

export interface GameState {
  width: number;
  height: number;
  board: Cell[][];
  mode: GameMode;
  score: number;
  level: number;
  linesCleared: number;
  seed: number;
  rngState: number;
  fallAccumulatorMs: number;
  falling: FallingTriad;
}

export interface GemSet {
  name: string;
  colors: string[];
  symbols: string[];
}

export interface GameSnapshot {
  mode: GameMode;
  score: number;
  level: number;
  linesCleared: number;
  activeGemSet: string;
  board: string[][];
  falling: {
    x: number;
    y: number;
    colors: number[];
  };
  seed: number;
}

const DIRECTIONS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1]
];

const COLOR_COUNT = 6;

export const GEM_SETS: GemSet[] = [
  {
    name: "Classic Runes",
    colors: ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#06b6d4"],
    symbols: ["A", "B", "C", "D", "E", "F"]
  },
  {
    name: "Neon Circuit",
    colors: ["#fb7185", "#60a5fa", "#4ade80", "#facc15", "#c084fc", "#22d3ee"],
    symbols: ["@", "#", "$", "%", "&", "*"]
  },
  {
    name: "Solar Metals",
    colors: ["#f97316", "#f43f5e", "#10b981", "#eab308", "#6366f1", "#14b8a6"],
    symbols: ["I", "II", "III", "IV", "V", "VI"]
  },
  {
    name: "Deep Ocean",
    colors: ["#f43f5e", "#38bdf8", "#34d399", "#fb923c", "#818cf8", "#2dd4bf"],
    symbols: ["~", "=", "+", "<", ">", "^"]
  }
];

function createEmptyBoard(width: number, height: number): Cell[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => null));
}

function hashSeed(seed: number): number {
  const normalized = Number.isFinite(seed) ? Math.floor(seed) : 1;
  const safe = Math.abs(normalized) || 1;
  return safe >>> 0;
}

function nextRandom(state: GameState): number {
  state.rngState = (1664525 * state.rngState + 1013904223) >>> 0;
  return state.rngState / 0x100000000;
}

function nextColor(state: GameState): number {
  return Math.floor(nextRandom(state) * COLOR_COUNT) % COLOR_COUNT;
}

function createFalling(state: GameState): FallingTriad {
  return {
    x: Math.floor(state.width / 2),
    y: -2,
    colors: [nextColor(state), nextColor(state), nextColor(state)]
  };
}

function inBounds(state: GameState, row: number, col: number): boolean {
  return row >= 0 && row < state.height && col >= 0 && col < state.width;
}

function canOccupy(state: GameState, row: number, col: number): boolean {
  if (col < 0 || col >= state.width) {
    return false;
  }
  if (row >= state.height) {
    return false;
  }
  if (row < 0) {
    return true;
  }
  return state.board[row][col] === null;
}

function canMoveTo(state: GameState, x: number, y: number, colors: readonly number[]): boolean {
  for (let index = 0; index < colors.length; index += 1) {
    const row = y + index;
    if (!canOccupy(state, row, x)) {
      return false;
    }
  }
  return true;
}

function getFallIntervalMs(level: number): number {
  return Math.max(120, 700 - (level - 1) * 45);
}

export function createInitialState(seed: number): GameState {
  const base: GameState = {
    width: 6,
    height: 13,
    board: createEmptyBoard(6, 13),
    mode: "running",
    score: 0,
    level: 1,
    linesCleared: 0,
    seed,
    rngState: hashSeed(seed),
    fallAccumulatorMs: 0,
    falling: {
      x: 0,
      y: 0,
      colors: [0, 1, 2]
    }
  };

  base.falling = createFalling(base);
  return base;
}

export function setBoardCell(state: GameState, row: number, col: number, value: Cell): void {
  if (!inBounds(state, row, col)) {
    throw new Error(`Out of bounds board write row=${row} col=${col}`);
  }
  state.board[row][col] = value;
}

export function rotateFalling(state: GameState): void {
  if (state.mode !== "running") {
    return;
  }
  const [a, b, c] = state.falling.colors;
  state.falling.colors = [c, a, b];
}

function clearMatchedCells(state: GameState, matches: MatchResult): number {
  let cleared = 0;
  for (const key of matches.cells) {
    const [rowText, colText] = key.split(",");
    const row = Number(rowText);
    const col = Number(colText);
    if (inBounds(state, row, col) && state.board[row][col] !== null) {
      state.board[row][col] = null;
      cleared += 1;
    }
  }
  return cleared;
}

export function findMatches(state: GameState): MatchResult {
  const cells = new Set<string>();
  let lines = 0;

  for (let row = 0; row < state.height; row += 1) {
    for (let col = 0; col < state.width; col += 1) {
      const color = state.board[row][col];
      if (color === null) {
        continue;
      }

      for (const [dRow, dCol] of DIRECTIONS) {
        const prevRow = row - dRow;
        const prevCol = col - dCol;
        if (inBounds(state, prevRow, prevCol) && state.board[prevRow][prevCol] === color) {
          continue;
        }

        const run: Array<[number, number]> = [];
        let cursorRow = row;
        let cursorCol = col;

        while (inBounds(state, cursorRow, cursorCol) && state.board[cursorRow][cursorCol] === color) {
          run.push([cursorRow, cursorCol]);
          cursorRow += dRow;
          cursorCol += dCol;
        }

        if (run.length >= 3) {
          lines += 1;
          for (const [matchRow, matchCol] of run) {
            cells.add(`${matchRow},${matchCol}`);
          }
        }
      }
    }
  }

  return { cells, lines };
}

export function applyGravity(state: GameState): void {
  for (let col = 0; col < state.width; col += 1) {
    let writeRow = state.height - 1;

    for (let row = state.height - 1; row >= 0; row -= 1) {
      const value = state.board[row][col];
      if (value === null) {
        continue;
      }
      state.board[writeRow][col] = value;
      if (writeRow !== row) {
        state.board[row][col] = null;
      }
      writeRow -= 1;
    }

    while (writeRow >= 0) {
      state.board[writeRow][col] = null;
      writeRow -= 1;
    }
  }
}

function updateLevelFromLines(state: GameState): void {
  state.level = 1 + Math.floor(state.linesCleared / 10);
}

function spawnNext(state: GameState): void {
  state.falling = createFalling(state);
  if (!canMoveTo(state, state.falling.x, state.falling.y, state.falling.colors)) {
    state.mode = "gameover";
  }
}

function resolveMatches(state: GameState): void {
  let combo = 0;

  while (true) {
    const matchResult = findMatches(state);
    if (matchResult.cells.size === 0) {
      break;
    }

    combo += 1;
    const cleared = clearMatchedCells(state, matchResult);
    state.linesCleared += matchResult.lines;
    updateLevelFromLines(state);
    state.score += cleared * 10 * state.level + Math.max(0, combo - 1) * 50;
    applyGravity(state);
  }
}

function lockFalling(state: GameState): void {
  for (let index = 0; index < 3; index += 1) {
    const row = state.falling.y + index;
    if (row < 0) {
      state.mode = "gameover";
      return;
    }
    state.board[row][state.falling.x] = state.falling.colors[index];
  }

  resolveMatches(state);
  if (state.mode !== "gameover") {
    spawnNext(state);
  }
}

function stepFall(state: GameState): void {
  if (state.mode !== "running") {
    return;
  }

  if (canMoveTo(state, state.falling.x, state.falling.y + 1, state.falling.colors)) {
    state.falling.y += 1;
    return;
  }

  lockFalling(state);
}

export function moveFalling(state: GameState, deltaX: number): void {
  if (state.mode !== "running") {
    return;
  }
  const nextX = state.falling.x + deltaX;
  if (canMoveTo(state, nextX, state.falling.y, state.falling.colors)) {
    state.falling.x = nextX;
  }
}

export function softDrop(state: GameState): void {
  if (state.mode !== "running") {
    return;
  }
  stepFall(state);
}

export function togglePause(state: GameState): void {
  if (state.mode === "gameover") {
    return;
  }
  state.mode = state.mode === "paused" ? "running" : "paused";
}

export function advanceState(state: GameState, elapsedMs: number): void {
  if (state.mode !== "running") {
    return;
  }

  state.fallAccumulatorMs += Math.max(0, elapsedMs);
  const interval = getFallIntervalMs(state.level);

  while (state.fallAccumulatorMs >= interval && state.mode === "running") {
    state.fallAccumulatorMs -= interval;
    stepFall(state);
  }
}

export function getActiveGemSet(state: GameState): GemSet {
  const index = (state.level - 1) % GEM_SETS.length;
  return GEM_SETS[index];
}

export function getSnapshot(state: GameState): GameSnapshot {
  return {
    mode: state.mode,
    score: state.score,
    level: state.level,
    linesCleared: state.linesCleared,
    activeGemSet: getActiveGemSet(state).name,
    board: state.board.map((row) => row.map((cell) => (cell === null ? "." : String(cell)))),
    falling: {
      x: state.falling.x,
      y: state.falling.y,
      colors: [...state.falling.colors]
    },
    seed: state.seed
  };
}
