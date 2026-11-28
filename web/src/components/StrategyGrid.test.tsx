import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { OPEN_ACTIONS, openHands } from "../test/fixtures";
import { StrategyGrid } from "./StrategyGrid";

describe("StrategyGrid", () => {
  it("shows the hovered hand's details next to the grid", async () => {
    const user = userEvent.setup();
    const hands = openHands({ KJs: { strategy: [0.1, 0.9, 0], action_ev: [0, 0.31, -0.8] } });
    render(<StrategyGrid actor="BTN" actions={OPEN_ACTIONS} hands={hands} />);

    const details = screen.getByRole("region", { name: "Détail de la main" });
    expect(within(details).getByText(/Survolez une main/)).toBeInTheDocument();

    await user.hover(screen.getByRole("button", { name: "KJs" }));
    expect(within(details).getByRole("heading", { name: "KJs" })).toBeInTheDocument();
    expect(within(details).getByText("90 %")).toBeInTheDocument();
    expect(within(details).getByText("+0,31 bb")).toBeInTheDocument();
    expect(within(details).getByText("4 combos")).toBeInTheDocument();
  });

  it("has a legend with one entry per action", () => {
    render(<StrategyGrid actor="BTN" actions={OPEN_ACTIONS} hands={openHands()} />);
    const legend = screen.getByRole("list", { name: "Légende des actions" });
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Fold", "Raise 2", "All-in 15"]);
  });
});
