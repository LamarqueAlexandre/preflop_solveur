import { describe, expect, it } from "vitest";
import {
  clearRow,
  invalidHands,
  invertRow,
  paint,
  reorderRows,
  sameActions,
  setRow,
  withRest,
} from "./strategy";

// Three actions (F, R, A) on three hands.
const START = [
  [1, 0.5, 0],
  [0, 0.5, 0.25],
  [0, 0, 0.75],
];

describe("editing a strategy", () => {
  it("gives the rest action what the others leave", () => {
    expect(
      withRest(
        [
          [0, 0, 0],
          [0.2, 1, 0],
          [0.3, 0.5, 0],
        ],
        0,
      ),
    ).toEqual([
      [0.5, 0, 1],
      [0.2, 1, 0],
      [0.3, 0.5, 0],
    ]);
  });

  it("paints an action on some hands and refills the rest", () => {
    expect(paint(START, 1, [0, 2], 0.6, 0)).toEqual([
      [0.4, 0.5, 0],
      [0.6, 0.5, 0.6],
      [0, 0, 0.75],
    ]);
  });

  it("never gives the rest a negative frequency: the hand becomes invalid instead", () => {
    const painted = paint(START, 1, [2], 1, 0);
    expect(painted[0]?.[2]).toBe(0);
    expect(invalidHands(painted)).toEqual([2]);
  });

  it("leaves sums alone without a rest action", () => {
    const painted = paint(START, 1, [0], 0.3, null);
    expect(painted[0]).toEqual([1, 0.5, 0]);
    expect(invalidHands(painted)).toEqual([0]);
  });

  it("replaces, clears and inverts a whole row", () => {
    expect(setRow(START, 2, [0.5, 0.5, 0.5], 0)[2]).toEqual([0.5, 0.5, 0.5]);
    expect(clearRow(START, 2, 0)).toEqual([
      [1, 0.5, 0.75],
      [0, 0.5, 0.25],
      [0, 0, 0],
    ]);
    // Hand 1 now has R 0.5 + A 1: over 100 %, the rest falls to 0 and the hand is invalid.
    const inverted = invertRow(START, 2, 0);
    expect(inverted).toEqual([
      [0, 0, 0.5],
      [0, 0.5, 0.25],
      [1, 1, 0.25],
    ]);
    expect(invalidHands(inverted)).toEqual([1]);
  });

  it("finds the hands that do not sum to 100 % or leave [0, 1]", () => {
    expect(invalidHands(START)).toEqual([]);
    expect(
      invalidHands([
        [0.5, 1.2, 0.1],
        [0.4, -0.2, 0.9 + 1e-12],
      ]),
    ).toEqual([0, 1]);
  });
});

describe("reusing a saved strategy (D-020)", () => {
  it("compares action labels in any order", () => {
    expect(sameActions(["F", "R2.0", "A"], ["A", "F", "R2.0"])).toBe(true);
    expect(sameActions(["F", "A"], ["F", "C", "A"])).toBe(false);
    expect(sameActions(["F", "F"], ["F", "A"])).toBe(false);
  });

  it("puts the rows in the order of the node's actions", () => {
    expect(reorderRows(["A", "F"], [[0.2], [0.8]], ["F", "A"])).toEqual([[0.8], [0.2]]);
    expect(reorderRows(["A", "F"], [[0.2], [0.8]], ["F", "C"])).toBeNull();
  });
});
