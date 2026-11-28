/**
 * Display helpers of the comparison view (FR-024): colour scale of the EV gain and grid data.
 * Presentation only; every number comes from the engine's best response (D-019).
 */

import type { Hand, HandGain, HeroNode, PathStep } from "../api/client";

/** Strategy shown by the grid of a hero node. */
export type CompareMode = "equilibrium" | "best";

/** Frequency gap under which a hand counts as unchanged (display rounding of 0.1 pt). */
export const GAP_TOLERANCE = 5e-4;

const NEUTRAL: readonly number[] = [51, 65, 85]; // slate-700
const POSITIVE: readonly number[] = [34, 197, 94]; // green-500
const NEGATIVE: readonly number[] = [239, 68, 68]; // red-500

/** Largest absolute gain, the end of the colour scale (1 if every gain is 0 or unknown). */
export function gainScale(hands: readonly HandGain[]): number {
  const largest = hands.reduce((max, hand) => Math.max(max, Math.abs(hand.gain ?? 0)), 0);
  return largest > 0 ? largest : 1;
}

/** Diverging colour: neutral at 0, green for a gain, red for a loss, full at `±scale`. */
export function gainColor(gain: number, scale: number): string {
  const t = Math.min(1, Math.abs(gain) / scale);
  const end = gain >= 0 ? POSITIVE : NEGATIVE;
  const [r, g, b] = NEUTRAL.map((n, i) => Math.round(n + ((end[i] ?? n) - n) * t));
  return `rgb(${r}, ${g}, ${b})`;
}

/** Whether the best response plays some hand differently from equilibrium at this node. */
export function nodeChanged(node: HeroNode): boolean {
  return node.hands.some((hand) => hand.frequency_gap.some((gap) => Math.abs(gap) > GAP_TOLERANCE));
}

/** One-line action path, e.g. "BTN Raise 2 bb › SB Fold"; the root is "Début du coup". */
export function pathText(history: readonly PathStep[]): string {
  if (history.length === 0) return "Début du coup";
  return history.map((step) => `${step.actor} ${step.text}`).join(" › ");
}

/**
 * Hands of the node (grid position, combos) playing the equilibrium or the best response of
 * `heroNode`; matched by class name, so the two orders may differ. Frequencies are
 * conditional ("the hero is here with this hand"), so every bar is full height: the node's
 * reach is the equilibrium one, which the best response changes upstream.
 */
export function comparedHands(
  nodeHands: readonly Hand[],
  heroNode: HeroNode,
  mode: CompareMode,
): Hand[] {
  const byName = new Map(heroNode.hands.map((hand) => [hand.hand, hand]));
  return nodeHands.map((hand) => {
    const compared = byName.get(hand.hand);
    if (!compared) return hand;
    return {
      ...hand,
      strategy: mode === "best" ? compared.best : compared.equilibrium,
      reach: [1, 1, 1],
    };
  });
}
