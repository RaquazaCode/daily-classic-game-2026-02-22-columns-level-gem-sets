import { describe, expect, it } from "vitest";
import {
  createInitialState,
  findMatches,
  applyGravity,
  rotateFalling,
  setBoardCell,
  getSnapshot,
  advanceState
} from "./game";

describe("columns core rules", () => {
  it("detects diagonal line matches", () => {
    const state = createInitialState(42);
    setBoardCell(state, 0, 0, 1);
    setBoardCell(state, 1, 1, 1);
    setBoardCell(state, 2, 2, 1);

    const matches = findMatches(state);
    expect(matches.lines).toBeGreaterThanOrEqual(1);
    expect(matches.cells.size).toBe(3);
  });

  it("applies gravity after clear", () => {
    const state = createInitialState(77);
    const bottom = state.height - 1;
    setBoardCell(state, bottom - 3, 0, 2);
    setBoardCell(state, bottom - 2, 0, 3);
    setBoardCell(state, bottom, 0, 4);

    applyGravity(state);
    expect(state.board[bottom][0]).toBe(4);
    expect(state.board[bottom - 1][0]).toBe(3);
    expect(state.board[bottom - 2][0]).toBe(2);
  });

  it("rotates falling triad order", () => {
    const state = createInitialState(9);
    const before = [...state.falling.colors];
    rotateFalling(state);
    expect(state.falling.colors).toEqual([before[2], before[0], before[1]]);
  });

  it("progresses level every 10 lines and updates gem set", () => {
    const state = createInitialState(10);
    state.linesCleared = 9;
    state.falling.y = state.height - 3;

    for (let x = 0; x < state.width; x += 1) {
      setBoardCell(state, state.height - 1, x, 0);
    }

    state.falling.colors = [0, 0, 0];
    state.falling.x = 0;

    advanceState(state, 2000);
    const snap = getSnapshot(state);
    expect(snap.level).toBeGreaterThanOrEqual(2);
    expect(snap.activeGemSet).not.toBe("Classic Runes");
  });
});
