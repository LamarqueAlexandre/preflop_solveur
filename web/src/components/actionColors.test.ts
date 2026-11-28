import { describe, expect, it } from "vitest";
import type { NodeAction } from "../api/client";
import { ALL_IN_COLOR, actionColors, CALL_COLOR, FOLD_COLOR, RAISE_COLORS } from "./actionColors";

function action(kind: NodeAction["kind"], amount: number): NodeAction {
  const label = `${kind}${amount}`;
  return { kind, label, text: label, amount, child_id: label };
}

describe("actionColors", () => {
  it("colours fold, call, check and all-in by kind", () => {
    const actions = [action("F", 0), action("C", 1), action("X", 1), action("A", 15)];
    expect(actionColors(actions)).toEqual([FOLD_COLOR, CALL_COLOR, CALL_COLOR, ALL_IN_COLOR]);
  });

  it("gives larger raises darker shades, whatever the action order", () => {
    const actions = [action("R", 4), action("F", 0), action("R", 2), action("R", 3)];
    expect(actionColors(actions)).toEqual([
      RAISE_COLORS[2],
      FOLD_COLOR,
      RAISE_COLORS[0],
      RAISE_COLORS[1],
    ]);
  });

  it("keeps the darkest raise shade when sizings outnumber the palette", () => {
    const actions = Array.from({ length: RAISE_COLORS.length + 2 }, (_, i) => action("R", i + 2));
    const colors = actionColors(actions);
    expect(colors.at(-1)).toBe(RAISE_COLORS.at(-1));
    expect(colors.at(-2)).toBe(RAISE_COLORS.at(-1));
  });
});
