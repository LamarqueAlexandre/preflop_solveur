import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { handName, OPEN_ACTIONS, openHands } from "../test/fixtures";
import { HandGrid } from "./HandGrid";

function cell(hand: string): HTMLElement {
  return screen.getByRole("button", { name: hand });
}

/** 1-based (row, column) of a hand, read from the ARIA grid attributes. */
function position(hand: string): [number, number] {
  const gridcell = cell(hand).closest("td");
  const row = gridcell?.closest("tr");
  return [
    Number(row?.getAttribute("aria-rowindex")),
    Number(gridcell?.getAttribute("aria-colindex")),
  ];
}

function segments(hand: string): HTMLElement[] {
  return within(cell(hand)).queryAllByTestId(/^segment-/);
}

describe("HandGrid", () => {
  it("lays out 169 hands with pairs on the diagonal, suited above and offsuit below", () => {
    render(<HandGrid actor="BTN" actions={OPEN_ACTIONS} hands={openHands()} />);

    const grid = screen.getByRole("table", { name: "Stratégie par main" });
    expect(within(grid).getAllByRole("row")).toHaveLength(13);
    expect(within(grid).getAllByRole("cell")).toHaveLength(169);
    expect(screen.getAllByRole("button")).toHaveLength(169);
    expect(position("AA")).toEqual([1, 1]);
    expect(position("AKs")).toEqual([1, 2]);
    expect(position("AKo")).toEqual([2, 1]);
    expect(position("22")).toEqual([13, 13]);
    expect(position("A2s")).toEqual([1, 13]);
    expect(position("72o")).toEqual([13, 8]);
    for (let row = 0; row < 13; row++) {
      for (let col = 0; col < 13; col++) {
        expect(position(handName(row, col))).toEqual([row + 1, col + 1]);
      }
    }
  });

  it("draws one segment per played action, as wide as its frequency", () => {
    const hands = openHands({
      A5s: { strategy: [0.3, 0.7, 0] },
      AA: { strategy: [0, 0.25, 0.75] },
    });
    render(<HandGrid actor="BTN" actions={OPEN_ACTIONS} hands={hands} />);

    const a5s = segments("A5s");
    expect(a5s.map((s) => s.dataset.testid)).toEqual(["segment-Fold", "segment-Raise 2"]);
    expect(a5s.map((s) => s.style.width)).toEqual(["30%", "70%"]);

    expect(segments("AA").map((s) => s.style.width)).toEqual(["25%", "75%"]);
    expect(segments("72o").map((s) => s.style.width)).toEqual(["100%"]);
  });

  it("scales the bar height by the actor's reach and greys out hands outside the range", () => {
    const hands = openHands({
      KQs: { reach: [0.4, 1, 1] },
      "72o": { reach: [0, 1, 1] },
      AA: { reach: [1, 0, 1] },
    });
    render(<HandGrid actor="BTN" actions={OPEN_ACTIONS} hands={hands} />);

    expect(within(cell("KQs")).getByTestId("bar").style.height).toBe("40%");
    expect(within(cell("AA")).getByTestId("bar").style.height).toBe("100%");
    expect(within(cell("72o")).queryByTestId("bar")).toBeNull();
    expect(cell("72o")).toHaveAttribute("data-out-of-range", "true");
  });

  it("reports the hand under the pointer or the keyboard focus", async () => {
    const onActiveHandChange = vi.fn();
    const user = userEvent.setup();
    render(
      <HandGrid
        actor="BTN"
        actions={OPEN_ACTIONS}
        hands={openHands()}
        onActiveHandChange={onActiveHandChange}
      />,
    );

    await user.hover(cell("QJs"));
    expect(onActiveHandChange).toHaveBeenLastCalledWith(expect.objectContaining({ hand: "QJs" }));
    await user.unhover(cell("QJs"));
    expect(onActiveHandChange).toHaveBeenLastCalledWith(null);

    cell("T9o").focus();
    expect(onActiveHandChange).toHaveBeenLastCalledWith(expect.objectContaining({ hand: "T9o" }));
  });
});
