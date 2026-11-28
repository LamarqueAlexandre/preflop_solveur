import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OPEN_ACTIONS, openHands } from "../test/fixtures";
import { HandDetails } from "./HandDetails";

function hand(name: string, overrides = {}) {
  const found = openHands({ [name]: overrides }).find((h) => h.hand === name);
  if (!found) throw new Error(name);
  return found;
}

function row(label: string): HTMLElement {
  const element = screen.getByRole("row", { name: new RegExp(`^${label}`) });
  return element;
}

describe("HandDetails", () => {
  it("shows the frequency and EV of each action, and the number of combos", () => {
    const a5s = hand("A5s", { strategy: [0.3, 0.7, 0], action_ev: [0, 0.4567, -1.2] });
    render(<HandDetails actor="BTN" actions={OPEN_ACTIONS} hand={a5s} />);

    expect(screen.getByRole("heading", { name: "A5s" })).toBeInTheDocument();
    expect(screen.getByText("4 combos")).toBeInTheDocument();
    expect(within(row("Fold")).getByText("30 %")).toBeInTheDocument();
    expect(within(row("Fold")).getByText("0,00 bb")).toBeInTheDocument();
    expect(within(row("Raise 2")).getByText("70 %")).toBeInTheDocument();
    expect(within(row("Raise 2")).getByText("+0,46 bb")).toBeInTheDocument();
    expect(within(row("All-in 15")).getByText("0 %")).toBeInTheDocument();
    expect(within(row("All-in 15")).getByText("-1,20 bb")).toBeInTheDocument();
  });

  it("says that EVs are relative to the model and the realization profile", () => {
    render(<HandDetails actor="BTN" actions={OPEN_ACTIONS} hand={hand("AA")} />);
    expect(
      screen.getByText(/EV relatives au modèle et au profil de réalisation/),
    ).toBeInTheDocument();
  });

  it("shows a dash for an unknown EV", () => {
    render(
      <HandDetails
        actor="BTN"
        actions={OPEN_ACTIONS}
        hand={hand("AA", { action_ev: [0, null, 3] })}
      />,
    );
    expect(within(row("Raise 2")).getByText("—")).toBeInTheDocument();
    expect(screen.getByText("6 combos")).toBeInTheDocument();
  });

  it("shows the share of the hand that reaches the node", () => {
    render(
      <HandDetails actor="SB" actions={OPEN_ACTIONS} hand={hand("KQo", { reach: [1, 0.25, 1] })} />,
    );
    expect(screen.getByText("12 combos")).toBeInTheDocument();
    expect(screen.getByText(/25 % de la main atteint ce nœud/)).toBeInTheDocument();
  });

  it("says when the hand is outside the actor's range", () => {
    render(
      <HandDetails actor="BTN" actions={OPEN_ACTIONS} hand={hand("72o", { reach: [0, 1, 1] })} />,
    );
    expect(screen.getByText(/Hors de la range/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("invites to hover a hand when none is active", () => {
    render(<HandDetails actor="BTN" actions={OPEN_ACTIONS} hand={null} />);
    expect(screen.getByText(/Survolez une main/)).toBeInTheDocument();
  });
});
