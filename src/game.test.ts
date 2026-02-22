import { describe, expect, it } from "vitest";
import {
  applyGravity,
  createInitialState,
  findMatches,
  getSnapshot,
  hardDrop,
  holdCurrent,
  rotateFalling,
  setBoardCell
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

  it("enforces one hold swap per active drop", () => {
    const state = createInitialState(1324);
    const firstFalling = [...state.falling.colors];

    holdCurrent(state);
    expect(state.holdPiece).toEqual(firstFalling);
    const afterFirstHold = [...(state.holdPiece ?? [])];

    holdCurrent(state);
    expect(state.holdPiece).toEqual(afterFirstHold);

    hardDrop(state);
    holdCurrent(state);
    expect(state.holdUsedThisTurn).toBe(true);
  });

  it("hard drop lands on ghost row and gives deterministic bonus", () => {
    const state = createInitialState(4411);
    const startingY = state.falling.y;
    const ghostY = state.ghostRow;

    hardDrop(state);

    expect(state.score).toBe((ghostY - startingY) * 2);
    expect(state.board[ghostY][state.falling.x]).not.toBeNull();
  });

  it("supports challenge start levels and extended snapshot keys", () => {
    const state = createInitialState(2050, 4, "high_contrast");
    const snapshot = getSnapshot(state);

    expect(snapshot.level).toBe(4);
    expect(snapshot.linesCleared).toBe(30);

    expect(snapshot).toHaveProperty("mode");
    expect(snapshot).toHaveProperty("score");
    expect(snapshot).toHaveProperty("level");
    expect(snapshot).toHaveProperty("linesCleared");
    expect(snapshot).toHaveProperty("activeGemSet");
    expect(snapshot).toHaveProperty("board");
    expect(snapshot).toHaveProperty("falling");
    expect(snapshot).toHaveProperty("seed");

    expect(snapshot).toHaveProperty("comboDepth");
    expect(snapshot).toHaveProperty("holdPiece");
    expect(snapshot).toHaveProperty("ghostRow");
    expect(snapshot).toHaveProperty("themeId");
    expect(snapshot).toHaveProperty("accessibilityMode");
    expect(snapshot).toHaveProperty("lastClearType");
    expect(snapshot.accessibilityMode).toBe("high_contrast");
  });
});
