/** Display colour of each action of a node: purely presentational, no poker logic. */

import type { NodeAction } from "../api/client";

export const FOLD_COLOR = "#3b82f6";
export const CALL_COLOR = "#22c55e";
/** Raise shades, from the smallest sizing to the largest. */
export const RAISE_COLORS: readonly string[] = [
  "#f59e0b",
  "#f97316",
  "#ef4444",
  "#dc2626",
  "#b91c1c",
];
export const ALL_IN_COLOR = "#7f1d1d";

const DARKEST_RAISE = "#b91c1c";

/** Colour of each action, in action order; larger raises get darker shades. */
export function actionColors(actions: readonly Pick<NodeAction, "kind" | "amount">[]): string[] {
  const raiseAmounts = [
    ...new Set(actions.filter((a) => a.kind === "R").map((a) => a.amount)),
  ].sort((a, b) => a - b);
  return actions.map((action) => {
    if (action.kind === "F") return FOLD_COLOR;
    if (action.kind === "C" || action.kind === "X") return CALL_COLOR;
    if (action.kind === "A") return ALL_IN_COLOR;
    return RAISE_COLORS[raiseAmounts.indexOf(action.amount)] ?? DARKEST_RAISE;
  });
}
