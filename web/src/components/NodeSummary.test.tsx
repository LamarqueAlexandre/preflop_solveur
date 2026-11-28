import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { decisionNode, solution } from "../test/fixtures";
import { NodeSummary } from "./NodeSummary";

function term(label: string): HTMLElement {
  const dt = screen.getByText(label, { selector: "dt" });
  const dd = dt.nextElementSibling;
  if (!(dd instanceof HTMLElement)) throw new Error(`no value for ${label}`);
  return dd;
}

describe("NodeSummary", () => {
  it("shows the range-wide frequency of each action, in action order", () => {
    render(<NodeSummary node={decisionNode(15)} solution={solution(15)} />);
    const list = screen.getByRole("list", { name: "Fréquences globales" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Fold57,9 %", "Raise 20,1 %", "All-in 1542 %"]);
  });

  it("draws one bar segment per action played, as wide as its frequency", () => {
    const node = decisionNode(15, {
      summary: { ...decisionNode(15).summary, frequencies: [0.6, 0, 0.4] },
    });
    render(<NodeSummary node={node} solution={solution(15)} />);
    const bar = screen.getByTestId("summary-bar");
    expect([...bar.children].map((s) => (s as HTMLElement).style.width)).toEqual(["60%", "40%"]);
  });

  it("gives the actor's range size, depth, pot, exploitability and realization profile", () => {
    const node = decisionNode(15, {
      node_id: "F",
      actor: "SB",
      summary: {
        reached: true,
        frequencies: [0.23, 0, 0.77],
        range_fraction: [0.579, 0.5, 1],
        range_combos: [767.8, 663, 1326],
        pot: 1.5,
      },
      nash_conv_percent: 0.0009,
    });
    render(<NodeSummary node={node} solution={solution(15)} />);
    expect(term("Acteur")).toHaveTextContent("SB");
    expect(term("Range de SB")).toHaveTextContent("50 % · 663 combos");
    expect(term("Profondeur")).toHaveTextContent("15 bb");
    expect(term("Pot")).toHaveTextContent("1,5 bb");
    expect(term("Exploitabilité")).toHaveTextContent("0,001 % du pot");
    expect(term("Profil de réalisation")).toHaveTextContent("default v1.0.0");
  });

  it("says that exploitability is relative to the model and the realization profile", () => {
    render(<NodeSummary node={decisionNode(15)} solution={solution(15)} />);
    expect(screen.getByText(/relative au modèle et au profil de réalisation/)).toBeInTheDocument();
  });

  it("works before the solution metadata is loaded", () => {
    render(<NodeSummary node={decisionNode(15)} />);
    expect(screen.queryByText("Profondeur", { selector: "dt" })).not.toBeInTheDocument();
    expect(term("Exploitabilité")).toHaveTextContent("0,033 % du pot");
  });

  it("says when equilibrium never reaches the node", () => {
    const node = decisionNode(15, {
      summary: { ...decisionNode(15).summary, reached: false, frequencies: null },
    });
    render(<NodeSummary node={node} solution={solution(15)} />);
    expect(screen.getByText(/jamais atteint/)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Fréquences globales" })).not.toBeInTheDocument();
  });
});
