import { describe, expect, it } from "vitest";
import type { HandGain } from "../api/client";
import { heroNode, openHands } from "../test/fixtures";
import { comparedHands, gainColor, gainScale, nodeChanged, nodeLabel } from "./comparison";

function gains(...values: (number | null)[]): HandGain[] {
  return values.map((gain, i) => ({ hand: `H${i}`, row: 0, col: i, combos: 4, gain }));
}

describe("comparison", () => {
  it("scales colours on the largest gain, 1 when nothing is gained", () => {
    expect(gainScale(gains(0.1, -0.3, null))).toBe(0.3);
    expect(gainScale(gains(0, null))).toBe(1);
  });

  it("goes from neutral to green for a gain and to red for a loss", () => {
    expect(gainColor(0, 1)).toBe("rgb(51, 65, 85)");
    expect(gainColor(1, 1)).toBe("rgb(34, 197, 94)");
    expect(gainColor(2, 1)).toBe("rgb(34, 197, 94)");
    expect(gainColor(-1, 1)).toBe("rgb(239, 68, 68)");
    expect(gainColor(0.5, 1)).toBe("rgb(43, 131, 90)");
  });

  it("tells a node where the best response leaves equilibrium", () => {
    expect(nodeChanged(heroNode([]))).toBe(false);
    expect(nodeChanged(heroNode(["AA"]))).toBe(true);
  });

  it("shows a node id as its actions", () => {
    expect(nodeLabel("root")).toBe("Début du coup");
    expect(nodeLabel("R2.0-F-A")).toBe("R2.0 › F › A");
  });

  it("puts the chosen strategy on the node's hands, matched by name, at full height", () => {
    const hands = openHands(); // reverse engine order, unlike heroNode
    const best = comparedHands(hands, heroNode(["AA"]), "best");
    const equilibrium = comparedHands(hands, heroNode(["AA"]), "equilibrium");
    const aa = (list: typeof hands) => list.find((hand) => hand.hand === "AA");
    expect(aa(best)?.strategy).toEqual([0, 0, 1]);
    expect(aa(equilibrium)?.strategy).toEqual([1, 0, 0]);
    expect(aa(best)?.reach).toEqual([1, 1, 1]);
    expect(aa(best)?.row).toBe(0);
  });
});
