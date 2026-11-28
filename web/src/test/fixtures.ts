/** Test data shaped like the API's node payload (GET /solutions/{fingerprint}/nodes/{node_id}). */

import { vi } from "vitest";
import type { DecisionNode, Hand, NodeAction, Solution } from "../api/client";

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

/** A library solution at `depth` bb; the fingerprint is derived from the depth. */
export function solution(depth: number, overrides: Partial<Solution> = {}): Solution {
  return {
    fingerprint: fingerprintOf(depth),
    depth,
    stacks: [depth, depth, depth],
    tranche: "medium",
    profile_name: "default",
    profile_version: "1.0.0",
    engine_version: "0.1.0",
    nash_conv_percent: 0.0331,
    iterations: 200,
    created_at: "2026-11-28T12:00:00Z",
    ...overrides,
  };
}

/** Deterministic 64-hex fingerprint of the test solution at `depth` bb. */
export function fingerprintOf(depth: number): string {
  return Math.round(depth * 10)
    .toString(16)
    .padStart(64, "0");
}

/** BTN open node of the solution at `depth` bb (actions of `OPEN_ACTIONS`). */
export function decisionNode(depth: number, overrides: Partial<DecisionNode> = {}): DecisionNode {
  return {
    type: "decision",
    fingerprint: fingerprintOf(depth),
    node_id: "root",
    actor: "BTN",
    history: [],
    folded: [false, false, false],
    actions: OPEN_ACTIONS,
    summary: {
      reached: true,
      frequencies: [0.579, 0.001, 0.42],
      range_fraction: [1, 1, 1],
      range_combos: [1326, 1326, 1326],
      pot: 1.5,
    },
    nash_conv_percent: 0.0331,
    profile_name: "default",
    profile_version: "1.0.0",
    hands: openHands(),
    ...overrides,
  };
}

/** A canned API answer: status and JSON body. */
export type Reply = [status: number, body: unknown];

/**
 * Stub `fetch` with answers keyed by API path (without the `/api` prefix, query included),
 * or by "METHOD path" for another method than GET; an unknown request answers 404.
 */
export function mockApi(replies: Record<string, Reply>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input).replace(/^\/api/, "");
    const method = init?.method ?? "GET";
    const reply = replies[`${method} ${path}`] ?? (method === "GET" ? replies[path] : undefined);
    const [status, body] = reply ?? [404, { detail: `no stub for ${method} ${path}` }];
    return status === 204
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
