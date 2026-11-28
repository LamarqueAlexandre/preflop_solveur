/** Test data shaped like the API's node payload (GET /solutions/{fingerprint}/nodes/{node_id}). */

import { vi } from "vitest";
import type {
  Answer,
  BestResponse,
  DecisionNode,
  Hand,
  HeroNode,
  Job,
  NodeAction,
  PathStep,
  Solution,
  SpotAction,
  TrainingSession,
  TrainingSpot,
  TrainingSummary,
} from "../api/client";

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
  { kind: "F", label: "Fold", text: "Fold", amount: 0, child_id: "f" },
  { kind: "R", label: "Raise 2", text: "Raise 2", amount: 2, child_id: "r2" },
  { kind: "A", label: "All-in 15", text: "All-in 15", amount: 15, child_id: "a" },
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

/** SB facing the BTN raise to 2bb: fold, call, all-in for 15bb. */
export const VS_RAISE_ACTIONS: NodeAction[] = [
  { kind: "F", label: "Fold", text: "Fold", amount: 0.5, child_id: "R2-F" },
  { kind: "C", label: "Call", text: "Call", amount: 2, child_id: "R2-C" },
  { kind: "A", label: "All-in 15", text: "All-in 15", amount: 15, child_id: "R2-A" },
];

/** Path to the SB node `R2`: the BTN raised to 2bb. */
export const VS_RAISE_HISTORY: PathStep[] = [
  { node_id: "root", actor: "BTN", kind: "R", amount: 2, label: "Raise 2", text: "Raise 2" },
];

/** SB node after the BTN raise to 2bb (actions of `VS_RAISE_ACTIONS`). */
export function vsRaiseNode(depth: number): DecisionNode {
  return decisionNode(depth, {
    node_id: "R2",
    actor: "SB",
    history: VS_RAISE_HISTORY,
    actions: VS_RAISE_ACTIONS,
    hands: openHands({}).map((hand) => ({ ...hand, reach: [0.5, 0.8, 1] })),
  });
}

/**
 * Comparison at the SB node `R2`, every hand folding at equilibrium; the best response
 * shoves the hands of `shoves`, each gaining `gain` bb from this node on.
 */
export function heroNode(shoves: readonly string[], gain = 0.25): HeroNode {
  const hands = [...openHands()].reverse().map((hand) => {
    const shove = shoves.includes(hand.hand);
    return {
      hand: hand.hand,
      equilibrium: [1, 0, 0],
      best: shove ? [0, 0, 1] : [1, 0, 0],
      frequency_gap: shove ? [-1, 0, 1] : [0, 0, 0],
      ev_gain: shove ? gain : 0,
    };
  });
  return { node_id: "R2", history: VS_RAISE_HISTORY, actions: VS_RAISE_ACTIONS, hands };
}

/** Best response of the SB with the BTN locked at the root of the solution at `depth` bb. */
export function bestResponse(depth: number, overrides: Partial<BestResponse> = {}): BestResponse {
  return {
    fingerprint: fingerprintOf(depth),
    hero: "SB",
    locked_nodes: ["root"],
    locked: [{ node_id: "root", actor: "BTN", history: [] }],
    value: 0.1234,
    equilibrium_ev: 0.0609,
    gain: 0.0625,
    hands: [...openHands()].reverse().map((hand) => ({
      hand: hand.hand,
      row: hand.row,
      col: hand.col,
      combos: hand.combos,
      gain: hand.hand === "A5s" ? 0.125 : 0,
    })),
    nodes: [
      {
        node_id: "R2-C-X",
        history: [
          ...VS_RAISE_HISTORY,
          { node_id: "R2", actor: "SB", kind: "C", amount: 2, label: "Call", text: "Call" },
          { node_id: "R2-C", actor: "BB", kind: "X", amount: 2, label: "Check", text: "Check" },
        ],
        actions: VS_RAISE_ACTIONS,
        hands: heroNode([]).hands,
      },
      heroNode(["A5s", "K9s"]),
    ],
    limitations: ["Les vilains ne s'adaptent pas.", "Maximalement exploitante.", "Modèle."],
    ...overrides,
  };
}

/** A job of the API in `status`, with `result` once done. */
export function job(id: string, status: Job["status"], result?: BestResponse): Job {
  return {
    id,
    kind: "best_response",
    status,
    created_at: "2026-11-28T12:00:00Z",
    updated_at: "2026-11-28T12:00:01Z",
    error: status === "failed" ? "boom" : null,
    result: status === "done" ? (result ?? null) : null,
  };
}

/** Identifier of the test training session. */
export const SESSION_ID = "d".repeat(32);

/** SB facing the BTN raise to 2bb, as a training spot sees it: engine tokens and texts. */
export const SPOT_ACTIONS: SpotAction[] = [
  { kind: "F", amount: 0.5, label: "F", text: "Fold" },
  { kind: "C", amount: 2, label: "C", text: "Call" },
  { kind: "A", amount: 15, label: "A", text: "All-in 15 bb" },
];

/** Spot number `index` of the test session: the SB with Ah5d facing a BTN raise at 15bb. */
export function trainingSpot(index: number, overrides: Partial<TrainingSpot> = {}): TrainingSpot {
  return {
    index,
    fingerprint: fingerprintOf(15),
    stack: 15,
    node_id: "R2.0",
    hero: "SB",
    spot_type: "vs_raise",
    history: [{ actor: "BTN", kind: "R", amount: 2, label: "R2.0", text: "Raise 2 bb" }],
    hand: "A5o",
    cards: "Ah5d",
    actions: SPOT_ACTIONS,
    ...overrides,
  };
}

/** State of the test session: `count` spots, `answered` of them answered. */
export function trainingSession(count: number, answered = 0): TrainingSession {
  return {
    id: SESSION_ID,
    positions: ["SB"],
    types: [],
    min_stack: 10,
    max_stack: 15,
    seed: 42,
    count,
    answered,
    finished: answered >= count,
    created_at: "2026-11-28T12:00:00Z",
  };
}

/**
 * Answer key of `trainingSpot`: all-in is the best action (EV 0.8bb, 70 %), fold loses 0.8bb,
 * call loses 0.1bb; `action` is graded accordingly.
 */
export function answerTo(spot: TrainingSpot, action: string): Answer {
  const actionEv = [0, 0.7, 0.8];
  const strategy = [0, 0.3, 0.7];
  const chosen = spot.actions.findIndex((a) => a.label === action);
  const loss = 0.8 - (actionEv[chosen] ?? 0);
  return {
    spot,
    action,
    best_action: "A",
    grade: loss < 0.05 || (strategy[chosen] ?? 0) >= 0.01 ? "best" : "mistake",
    ev_loss: loss,
    frequency: strategy[chosen] ?? 0,
    strategy,
    action_ev: actionEv,
  };
}

/** Summary of a session of `count` spots whose `errors` are the answers not graded best. */
export function trainingSummary(
  count: number,
  answered: number,
  errors: Answer[],
): TrainingSummary {
  const totalLoss = errors.reduce((sum, error) => sum + error.ev_loss, 0);
  return {
    count,
    answered,
    best: answered - errors.length,
    inaccuracies: errors.filter((e) => e.grade === "inaccuracy").length,
    mistakes: errors.filter((e) => e.grade === "mistake").length,
    score: answered ? (answered - errors.length) / answered : 0,
    total_loss: totalLoss,
    mean_loss: answered ? totalLoss / answered : 0,
    errors,
  };
}
