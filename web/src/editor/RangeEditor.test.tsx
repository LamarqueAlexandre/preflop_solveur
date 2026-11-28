import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { DecisionNode } from "../api/client";
import { decisionNode, mockApi, openHands } from "../test/fixtures";
import { defaultRest, equilibrium, RangeEditor } from "./RangeEditor";
import { type Strategy, withRest } from "./strategy";

// BTN open: F, Raise 2, All-in 15. At equilibrium every hand folds except AA (all-in).
const NODE: DecisionNode = decisionNode(15, {
  hands: openHands({ AA: { strategy: [0, 0, 1] } }),
});
const F = 0;
const RAISE = 1;
const ALL_IN = 2;

function index(hand: string): number {
  return NODE.hands.findIndex((h) => h.hand === hand);
}

function Harness({ rest: initialRest = defaultRest(NODE) }: { rest?: number | null }) {
  const [rest, setRest] = useState<number | null>(initialRest);
  const [strategy, setStrategy] = useState<Strategy>(() =>
    withRest(equilibrium(NODE), initialRest),
  );
  return (
    <>
      <RangeEditor
        node={NODE}
        strategy={strategy}
        rest={rest}
        onChange={(next, nextRest) => {
          setStrategy(next);
          setRest(nextRest);
        }}
      />
      <output data-testid="state">{JSON.stringify(strategy)}</output>
    </>
  );
}

function renderEditor(rest?: number | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Harness rest={rest} />
    </QueryClientProvider>,
  );
}

function state(): number[][] {
  return JSON.parse(screen.getByTestId("state").textContent ?? "[]");
}

/** Frequencies of `hand` for F, Raise 2, All-in 15. */
function mix(hand: string): number[] {
  return state().map((row) => row[index(hand)] ?? Number.NaN);
}

function cell(hand: string): HTMLElement {
  return within(screen.getByRole("table", { name: "Stratégie par main" })).getByRole("button", {
    name: hand,
  });
}

describe("RangeEditor", () => {
  it("starts from the given strategy, edits the first action that is not the rest", () => {
    renderEditor();
    expect(mix("AA")).toEqual([0, 0, 1]);
    expect(mix("72o")).toEqual([1, 0, 0]);
    expect(screen.getByRole("button", { name: "Fold (reste)" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Raise 2" })).toHaveAttribute("aria-pressed", "true");
  });

  it("paints a clicked hand with the brush; the rest action takes what is left", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(cell("AKs"));
    expect(mix("AKs")).toEqual([0, 1, 0]);

    await user.click(screen.getByRole("button", { name: "25 %" }));
    await user.click(cell("AQs"));
    expect(mix("AQs")).toEqual([0.75, 0.25, 0]);
  });

  it("sets the brush frequency with the slider", async () => {
    const user = userEvent.setup();
    renderEditor();
    fireEvent.change(screen.getByLabelText(/^Pinceau/), { target: { value: "40" } });
    expect(screen.getByText("Pinceau : Raise 2 à 40 %")).toBeInTheDocument();
    await user.click(cell("KQo"));
    expect(mix("KQo")).toEqual([0.6, 0.4, 0]);
  });

  it("paints every hand dragged over, until the button is released", () => {
    renderEditor();
    fireEvent.mouseDown(cell("AKs"));
    fireEvent.mouseEnter(cell("AQs"));
    fireEvent.mouseEnter(cell("AJs"));
    fireEvent.mouseUp(window);
    fireEvent.mouseEnter(cell("ATs"));
    expect(mix("AKs")).toEqual([0, 1, 0]);
    expect(mix("AQs")).toEqual([0, 1, 0]);
    expect(mix("AJs")).toEqual([0, 1, 0]);
    expect(mix("ATs")).toEqual([1, 0, 0]);
  });

  it("paints with the keyboard", async () => {
    const user = userEvent.setup();
    renderEditor();
    cell("KK").focus();
    await user.keyboard("{Enter}");
    expect(mix("KK")).toEqual([0, 1, 0]);
  });

  it("edits the action chosen in the tabs", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole("button", { name: "All-in 15" }));
    await user.click(cell("KK"));
    expect(mix("KK")).toEqual([0, 0, 1]);
  });

  it("sets the action to the top X % of the hands (API)", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      "/ranges/top?percent=10": [
        200,
        {
          percent: 10,
          hands: NODE.hands.map((h) => ({
            hand: h.hand,
            frequency: h.hand === "KK" ? 1 : h.hand === "AKs" ? 0.5 : 0,
          })),
        },
      ],
    });
    renderEditor();
    const input = screen.getByLabelText("Top (% des mains)");
    await user.clear(input);
    await user.type(input, "10");
    await user.click(screen.getByRole("button", { name: "Raise 2 = top 10 %" }));
    expect(fetchMock).toHaveBeenCalledWith("/api/ranges/top?percent=10", expect.anything());
    expect(await screen.findByText("Raise 2 = top 10 %")).toBeInTheDocument();
    expect(mix("KK")).toEqual([0, 1, 0]);
    expect(mix("AKs")).toEqual([0.5, 0.5, 0]);
    expect(mix("72o")).toEqual([1, 0, 0]);
  });

  it("clears the action on every hand", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole("button", { name: "All-in 15" }));
    await user.click(screen.getByRole("button", { name: "Effacer All-in 15" }));
    expect(mix("AA")).toEqual([1, 0, 0]);
    expect(state()[ALL_IN]?.every((v) => v === 0)).toBe(true);
  });

  it("inverts the action: hands in leave, hands out enter", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole("button", { name: "All-in 15" }));
    await user.click(screen.getByRole("button", { name: "Inverser All-in 15" }));
    expect(mix("AA")).toEqual([1, 0, 0]);
    expect(mix("72o")).toEqual([0, 0, 1]);
  });

  it("starts over from equilibrium, or gives everything to the rest", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole("button", { name: "Tout au reste" }));
    expect(mix("AA")).toEqual([1, 0, 0]);
    await user.click(screen.getByRole("button", { name: "Repartir de l’équilibre" }));
    expect(mix("AA")).toEqual([0, 0, 1]);
  });

  it("flags the hands that go over 100 %", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(cell("AA")); // Raise 2 at 100 % on top of All-in 100 %
    expect(mix("AA")).toEqual([0, 1, 1]);
    expect(cell("AA")).toHaveAttribute("data-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("1 main ne totalise pas 100 % : AA.");
    await user.click(screen.getByRole("button", { name: "0 %" }));
    await user.click(cell("AA"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("without a rest action, flags the hands left under 100 %", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.selectOptions(
      screen.getByLabelText("Le reste va à"),
      "Aucune action (compléter main par main)",
    );
    expect(screen.getByRole("button", { name: "Fold" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "50 %" }));
    await user.click(screen.getByRole("button", { name: "Fold" }));
    await user.click(cell("72o"));
    expect(mix("72o")).toEqual([0.5, 0, 0]);
    expect(screen.getByRole("alert")).toHaveTextContent("72o");
  });

  it("moving the rest to another action refills that action", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.selectOptions(screen.getByLabelText("Le reste va à"), "Raise 2");
    expect(screen.getByRole("button", { name: "Raise 2 (reste)" })).toBeDisabled();
    expect(mix("72o")).toEqual([1, 0, 0]); // F + Raise 2 + All-in still 100 %
    await user.click(screen.getByRole("button", { name: "Fold" }));
    await user.click(screen.getByRole("button", { name: "0 %" }));
    await user.click(cell("72o"));
    expect(mix("72o")).toEqual([0, 1, 0]);
    expect(state()[F]?.[index("72o")]).toBe(0);
    expect(state()[RAISE]?.[index("72o")]).toBe(1);
  });

  it("shows the hovered hand's mix", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole("button", { name: "50 %" }));
    await user.click(cell("AKo"));
    const panel = screen.getByRole("region", { name: "Main survolée" });
    expect(within(panel).getByRole("heading", { name: "AKo" })).toBeInTheDocument();
    expect(within(panel).getAllByText("50 %")).toHaveLength(2);
  });
});
