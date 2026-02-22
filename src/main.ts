import {
  GEM_SETS,
  advanceState,
  createInitialState,
  getActiveGemSet,
  getSnapshot,
  moveFalling,
  rotateFalling,
  softDrop,
  togglePause,
  type GameState
} from "./game";

const canvasNode = document.querySelector<HTMLCanvasElement>("#game");
const hudTextNode = document.querySelector<HTMLElement>("#hud-text");
const metricScoreNode = document.querySelector<HTMLElement>("#metric-score");
const metricLevelNode = document.querySelector<HTMLElement>("#metric-level");
const metricLinesNode = document.querySelector<HTMLElement>("#metric-lines");
const metricModeNode = document.querySelector<HTMLElement>("#metric-mode");
const metricSetNode = document.querySelector<HTMLElement>("#metric-set");
const cycleNode = document.querySelector<HTMLElement>("#cycle-display");
const sceneBannerNode = document.querySelector<HTMLElement>("#scene-banner");
const appShellNode = document.querySelector<HTMLElement>(".app-shell");
const footerNoteNode = document.querySelector<HTMLElement>("#footer-note");

if (
  !canvasNode ||
  !hudTextNode ||
  !metricScoreNode ||
  !metricLevelNode ||
  !metricLinesNode ||
  !metricModeNode ||
  !metricSetNode ||
  !cycleNode ||
  !sceneBannerNode ||
  !appShellNode ||
  !footerNoteNode
) {
  throw new Error("Missing required UI elements.");
}

const canvas = canvasNode;
const hudText = hudTextNode;
const metricScore = metricScoreNode;
const metricLevel = metricLevelNode;
const metricLines = metricLinesNode;
const metricMode = metricModeNode;
const metricSet = metricSetNode;
const cycleDisplay = cycleNode;
const sceneBanner = sceneBannerNode;
const appShell = appShellNode;
const footerNote = footerNoteNode;

const contextNode = canvas.getContext("2d");
if (!contextNode) {
  throw new Error("Canvas 2D context unavailable.");
}
const context = contextNode;

const params = new URLSearchParams(window.location.search);
const scriptedDemo = params.get("scripted_demo") === "1";
const requestedSeed = Number(params.get("seed") ?? 20260222);

let state: GameState = createInitialState(Number.isFinite(requestedSeed) ? requestedSeed : 20260222);
let lastFrame = performance.now();
let priorMode = state.mode;
let priorLevel = state.level;
let bannerTimer: number | null = null;

const boardPadding = 26;
const cellSize = 36;
const boardTop = 126;
const boardLeft = boardPadding;

function toRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) {
    return `rgba(58, 217, 255, ${alpha})`;
  }
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyThemeVariables(): void {
  const gemSet = getActiveGemSet(state);
  const primary = gemSet.colors[1] ?? "#3ad9ff";
  const secondary = gemSet.colors[3] ?? "#ffbd4a";
  document.documentElement.style.setProperty("--theme-primary", primary);
  document.documentElement.style.setProperty("--theme-secondary", secondary);
  document.documentElement.style.setProperty("--theme-glow", toRgba(primary, 0.3));
}

function flashBanner(label: string, holdMs = 1120): void {
  if (bannerTimer !== null) {
    window.clearTimeout(bannerTimer);
  }
  sceneBanner.textContent = label;
  sceneBanner.classList.remove("scene-banner--hidden");
  sceneBanner.classList.add("scene-banner--show");
  bannerTimer = window.setTimeout(() => {
    sceneBanner.classList.remove("scene-banner--show");
    sceneBanner.classList.add("scene-banner--hidden");
  }, holdMs);
}

function syncSceneState(): void {
  appShell.dataset.scene = state.mode;

  if (state.mode !== priorMode) {
    if (state.mode === "paused") {
      flashBanner("Pause", 30000);
    } else if (state.mode === "gameover") {
      flashBanner("Game Over", 30000);
    } else if (state.mode === "running" && priorMode === "paused") {
      flashBanner("Resume", 700);
    }
    priorMode = state.mode;
  }

  if (state.level > priorLevel) {
    const gemSet = getActiveGemSet(state);
    flashBanner(`Level ${state.level} - ${gemSet.name}`, 1600);
    priorLevel = state.level;
  }
}

function drawBackground(): void {
  const gemSet = getActiveGemSet(state);
  const topGradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  topGradient.addColorStop(0, "#02070d");
  topGradient.addColorStop(0.55, "#03111a");
  topGradient.addColorStop(1, "#02050a");
  context.fillStyle = topGradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = toRgba(gemSet.colors[1] ?? "#3ad9ff", 0.17);
  context.fillRect(boardLeft - 5, boardTop - 5, state.width * cellSize + 10, state.height * cellSize + 10);

  context.strokeStyle = toRgba(gemSet.colors[3] ?? "#ffbd4a", 0.5);
  context.lineWidth = 2;
  context.strokeRect(boardLeft - 3, boardTop - 3, state.width * cellSize + 6, state.height * cellSize + 6);

  context.fillStyle = "rgba(151, 191, 211, 0.9)";
  context.font = "26px VT323, monospace";
  context.fillText("Different gems on each level", boardLeft, 78);
}

function drawBoard(): void {
  const gemSet = getActiveGemSet(state);

  for (let row = 0; row < state.height; row += 1) {
    for (let col = 0; col < state.width; col += 1) {
      const x = boardLeft + col * cellSize;
      const y = boardTop + row * cellSize;
      const cell = state.board[row][col];

      context.strokeStyle = "rgba(96, 149, 180, 0.16)";
      context.strokeRect(x, y, cellSize, cellSize);

      if (cell === null) {
        continue;
      }

      const colorIndex = cell % gemSet.colors.length;
      const fillColor = gemSet.colors[colorIndex];
      const cardGradient = context.createLinearGradient(x, y, x + cellSize, y + cellSize);
      cardGradient.addColorStop(0, toRgba(fillColor, 0.8));
      cardGradient.addColorStop(1, toRgba(fillColor, 1));

      context.fillStyle = cardGradient;
      context.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

      context.strokeStyle = "rgba(1, 8, 14, 0.7)";
      context.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

      context.fillStyle = "#02121c";
      context.font = "24px VT323, monospace";
      context.fillText(gemSet.symbols[colorIndex], x + 11, y + 24);
    }
  }
}

function drawFalling(): void {
  if (state.mode === "gameover") {
    return;
  }

  const gemSet = getActiveGemSet(state);

  for (let index = 0; index < 3; index += 1) {
    const row = state.falling.y + index;
    if (row < 0) {
      continue;
    }

    const x = boardLeft + state.falling.x * cellSize;
    const y = boardTop + row * cellSize;
    const colorIndex = state.falling.colors[index] % gemSet.colors.length;
    const fillColor = gemSet.colors[colorIndex];

    context.fillStyle = toRgba(fillColor, 0.95);
    context.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

    context.strokeStyle = toRgba(fillColor, 0.45);
    context.lineWidth = 2;
    context.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

    context.fillStyle = "#03131b";
    context.font = "25px VT323, monospace";
    context.fillText(gemSet.symbols[colorIndex], x + 11, y + 24);
  }
}

function drawOverlay(): void {
  if (state.mode === "running") {
    return;
  }

  const message = state.mode === "paused" ? "PAUSED" : "GAME OVER";
  context.fillStyle = "rgba(2, 8, 14, 0.66)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = state.mode === "paused" ? "#ffc266" : "#ff8076";
  context.font = "46px VT323, monospace";
  context.fillText(message, 160, 370);
}

function render(): void {
  applyThemeVariables();
  syncSceneState();

  drawBackground();
  drawBoard();
  drawFalling();
  drawOverlay();

  const gemSet = getActiveGemSet(state).name;
  const gemNames = GEM_SETS.map((set) => set.name).join(" / ");

  metricScore.textContent = String(state.score);
  metricLevel.textContent = String(state.level);
  metricLines.textContent = String(state.linesCleared);
  metricMode.textContent = state.mode;
  metricSet.textContent = gemSet;
  cycleDisplay.textContent = `Cycle: ${gemNames}`;

  hudText.textContent = `Seed ${state.seed} | Mode ${state.mode.toUpperCase()} | Tap P to pause`;
  footerNote.textContent = `Current theme: ${gemSet}. Clear 10 lines to rotate the gem language.`;
}

function tick(now: number): void {
  const delta = now - lastFrame;
  lastFrame = now;
  advanceState(state, delta);
  render();
  if (!scriptedDemo) {
    requestAnimationFrame(tick);
  }
}

window.addEventListener("keydown", (event) => {
  switch (event.key) {
    case "ArrowLeft": {
      moveFalling(state, -1);
      break;
    }
    case "ArrowRight": {
      moveFalling(state, 1);
      break;
    }
    case "ArrowDown": {
      softDrop(state);
      break;
    }
    case "ArrowUp": {
      rotateFalling(state);
      break;
    }
    case "p":
    case "P": {
      togglePause(state);
      break;
    }
    case "r":
    case "R": {
      state = createInitialState(state.seed);
      priorMode = state.mode;
      priorLevel = state.level;
      break;
    }
    default:
      return;
  }

  event.preventDefault();
  render();
});

declare global {
  interface Window {
    advanceTime: (ms: number) => void;
    render_game_to_text: () => string;
  }
}

window.advanceTime = (ms: number) => {
  advanceState(state, Math.max(0, ms));
  render();
};

window.render_game_to_text = () => {
  return JSON.stringify(getSnapshot(state), null, 2);
};

render();
if (!scriptedDemo) {
  requestAnimationFrame(tick);
}
