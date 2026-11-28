import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import type { NodeAction, PathStep } from "../api/client";
import { pathText } from "../bestResponse/comparison";
import { RangeEditor } from "../editor/RangeEditor";
import { decisionNode, openHands } from "../test/fixtures";
import { ActionPath } from "./ActionPath";
import { NodeSummary } from "./NodeSummary";
import { StrategyGrid } from "./StrategyGrid";

/** Real engine tokens, whose readable texts differ (issue #90). */
const ACTIONS: NodeAction[] = [
  { kind: "F", label: "F", text: "Fold", amount: 0, child_id: "F" },
  { kind: "C", label: "C", text: "Limp", amount: 1, child_id: "C" },
  { kind: "R", label: "R2.0", text: "Raise 2 bb", amount: 2, child_id: "R2.0" },
  { kind: "A", label: "A", text: "All-in 15 bb", amount: 15, child_id: "A" },
];

const HISTORY: PathStep[] = [
  { node_id: "root", actor: "BTN", kind: "R", amount: 2, label: "R2.0", text: "Raise 2 bb" },
  { node_id: "R2.0", actor: "SB", kind: "F", amount: 0.5, label: "F", text: "Fold" },
];

const HANDS = openHands({ AA: { strategy: [0, 0.5, 0.25, 0.25] } }).map((hand) => ({
  ...hand,
  strategy: hand.hand === "AA" ? hand.strategy : [1, 0, 0, 0],
  action_ev: [0, 0.1, 0.2, 0.3],
}));

function inRouter(element: React.ReactElement) {
  const router = createMemoryRouter([{ path: "*", element }]);
  render(<RouterProvider router={router} />);
}

describe("actions are shown by their readable text, not their token", () => {
  it("in the legend and the hovered hand of the strategy grid", async () => {
    render(<StrategyGrid actor="BTN" actions={ACTIONS} hands={HANDS} />);
    const legend = screen.getByRole("list", { name: "Légende des actions" });
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Fold", "Limp", "Raise 2 bb", "All-in 15 bb"]);
    await userEvent.hover(screen.getByRole("button", { name: "AA" }));
    const details = screen.getByRole("region", { name: "Détail de la main" });
    expect(details).toHaveTextContent("Raise 2 bb");
    expect(details).not.toHaveTextContent("R2.0");
  });

  it("in the node summary", () => {
    inRouter(
      <NodeSummary
        node={decisionNode(15, {
          actions: ACTIONS,
          hands: HANDS,
          summary: {
            reached: true,
            frequencies: [0.5, 0.1, 0.3, 0.1],
            range_fraction: [1, 1, 1],
            range_combos: [1326, 1326, 1326],
            pot: 1.5,
          },
        })}
        solution={undefined}
        actionPath={(action) => `/${action.child_id}`}
      />,
    );
    const frequencies = screen.getByRole("list", { name: "Fréquences globales" });
    expect(frequencies).toHaveTextContent("Limp");
    expect(frequencies).toHaveTextContent("Raise 2 bb");
    expect(frequencies).not.toHaveTextContent("R2.0");
  });

  it("in the action path", () => {
    inRouter(<ActionPath fingerprint="f" history={HISTORY} actor="BB" />);
    expect(screen.getByRole("link", { name: "BTN Raise 2 bb" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "SB Fold" })).toBeInTheDocument();
  });

  it("in the range editor", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RangeEditor
          node={decisionNode(15, { actions: ACTIONS, hands: HANDS })}
          strategy={ACTIONS.map((_, a) => HANDS.map((hand) => hand.strategy[a] ?? 0))}
          rest={0}
          rejected={[]}
          onChange={() => {}}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByRole("button", { name: /^Raise 2 bb/ })).toBeInTheDocument();
    expect(screen.queryByText("R2.0")).not.toBeInTheDocument();
  });

  it("in a one-line path", () => {
    expect(pathText([])).toBe("Début du coup");
    expect(pathText(HISTORY)).toBe("BTN Raise 2 bb › SB Fold");
  });
});
