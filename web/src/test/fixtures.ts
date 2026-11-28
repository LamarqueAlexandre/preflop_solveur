/** Test data shaped like the API's node payload (GET /solutions/{fingerprint}/nodes/{node_id}). */

import type { Hand, NodeAction } from "../api/client";

const RANKS = "AKQJT98765432";

/** Class name at a grid position: pairs on the diagonal, suited above, offsuit below. */
export function handName(row: number, col: number): string {
  const high = RANKS[Math.min(row, col)] ?? "";
  const low = RANKS[Math.max(row, col)] ?? "";
  if (row === col) return high + low;
  return high + low + (col > row ? "s" : "o");
}

function combos(row: number, col: number): number {
  if (row === col) return 6;
  return col > row ? 4 : 12;
}

/** BTN open spot: fold, raise to 2bb, all-in for 15bb. */
export const OPEN_ACTIONS: NodeAction[] = [
  { kind: "F", label: "Fold", amount: 0, child_id: "f" },
  { kind: "R", label: "Raise 2", amount: 2, child_id: "r2" },
  { kind: "A", label: "All-in 15", amount: 15, child_id: "a" },
];

/**
 * The 169 hands of an open spot, in *reverse* engine order so that a grid relying on
 * array order instead of `row`/`col` would misplace them. Every hand folds unless overridden.
 */
export function openHands(overrides: Record<string, Partial<Hand>> = {}): Hand[] {
  const hands: Hand[] = [];
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const hand = handName(row, col);
      hands.push({
        hand,
        row,
        col,
        combos: combos(row, col),
        strategy: [1, 0, 0],
        action_ev: [0, -0.5, -1],
        ev: [0, 0.2, 0.4],
        reach: [1, 1, 1],
        ...overrides[hand],
      });
    }
  }
  return hands.reverse();
}
