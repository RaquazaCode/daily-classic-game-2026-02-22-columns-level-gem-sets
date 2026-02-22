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

if (!canvasNode || !hudTextNode) {
  throw new Error("Missing required HUD or canvas element.");
}
const canvas = canvasNode;
const hudText = hudTextNode;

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

const boardPadding = 24;
const cellSize = 36;
const boardTop = 120;
const boardLeft = boardPadding;

function drawBackground(): void {
  context.fillStyle = "#020617";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = "#164e63";
  context.lineWidth = 2;
  context.strokeRect(boardLeft - 3, boardTop - 3, state.width * cellSize + 6, state.height * cellSize + 6);

  context.fillStyle = "#94a3b8";
  context.font = "16px Avenir Next, sans-serif";
  context.fillText("Different gems appear each level", boardLeft, 88);
}

function drawBoard(): void {
  const gemSet = getActiveGemSet(state);
  const colors = gemSet.colors;
  const symbols = gemSet.symbols;

  for (let row = 0; row < state.height; row += 1) {
    for (let col = 0; col < state.width; col += 1) {
      const x = boardLeft + col * cellSize;
      const y = boardTop + row * cellSize;
      const cell = state.board[row][col];

      context.strokeStyle = "rgba(56, 189, 248, 0.14)";
      context.strokeRect(x, y, cellSize, cellSize);

      if (cell === null) {
        continue;
      }

      const colorIndex = cell % colors.length;
      context.fillStyle = colors[colorIndex];
      context.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

      context.fillStyle = "#020617";
      context.font = "600 15px Avenir Next, sans-serif";
      context.fillText(symbols[colorIndex], x + 11, y + 22);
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

    context.fillStyle = gemSet.colors[colorIndex];
    context.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);
    context.fillStyle = "#020617";
    context.font = "600 15px Avenir Next, sans-serif";
    context.fillText(gemSet.symbols[colorIndex], x + 11, y + 22);
  }
}

function drawOverlay(): void {
  if (state.mode === "running") {
    return;
  }

  const message = state.mode === "paused" ? "PAUSED" : "GAME OVER";
  context.fillStyle = "rgba(2, 6, 23, 0.65)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#f8fafc";
  context.font = "700 34px Avenir Next, sans-serif";
  context.fillText(message, 180, 370);
}

function render(): void {
  drawBackground();
  drawBoard();
  drawFalling();
  drawOverlay();

  const gemNames = GEM_SETS.map((set) => set.name).join(" / ");
  const gemSet = getActiveGemSet(state).name;
  hudText.textContent = `Score ${state.score} | Level ${state.level} | Lines ${state.linesCleared} | Set ${gemSet} | Cycle ${gemNames}`;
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
