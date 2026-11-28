import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { routes } from "../App";
import type { DecisionNode, NodeAction, PathStep, TerminalNode } from "../api/client";
import { UNREACHABLE_TITLE } from "../components/NodeSummary";
import {
  decisionNode,
  fingerprintOf,
  mockApi,
  openHands,
  type Reply,
  solution,
} from "../test/fixtures";

// A small line of the 15bb tree: BTN opens 2bb, SB shoves, BB folds, BTN decides.
const FP = fingerprintOf(15);

function action(kind: NodeAction["kind"], label: string, amount: number, child: string) {
  return { kind, label, text: label, amount, child_id: child };
}

function step(node_id: string, actor: PathStep["actor"], label: string): PathStep {
  return { node_id, actor, kind: label === "F" ? "F" : "R", amount: 0, label, text: label };
}

const ROOT = decisionNode(15, {
  actions: [action("F", "F", 0, "F"), action("C", "C", 1, "C"), action("R", "R2.0", 2, "R2.0")],
  summary: { ...decisionNode(15).summary, frequencies: [0.7, 0, 0.3] },
});

const SB_VS_OPEN = decisionNode(15, {
  node_id: "R2.0",
  actor: "SB",
  history: [step("root", "BTN", "R2.0")],
  actions: [
    action("F", "F", 0.5, "R2.0-F"),
    action("C", "C", 2, "R2.0-C"),
    action("A", "A", 15, "R2.0-A"),
  ],
  summary: { ...decisionNode(15).summary, frequencies: [0.5, 0.2, 0.3] },
  hands: openHands({ A5s: { reach: [0.3, 1, 1] }, "72o": { reach: [0, 1, 1] } }),
});

const BB_VS_SHOVE = decisionNode(15, {
  node_id: "R2.0-A",
  actor: "BB",
  history: [step("root", "BTN", "R2.0"), step("R2.0", "SB", "A")],
  actions: [action("F", "F", 1, "R2.0-A-F"), action("C", "C", 15, "R2.0-A-C")],
  summary: { ...decisionNode(15).summary, frequencies: [0.9, 0.1] },
});

const BTN_VS_SHOVE = decisionNode(15, {
  node_id: "R2.0-A-F",
  actor: "BTN",
  folded: [false, false, true],
  history: [step("root", "BTN", "R2.0"), step("R2.0", "SB", "A"), step("R2.0-A", "BB", "F")],
  actions: [action("F", "F", 2, "R2.0-A-F-F"), action("C", "C", 15, "R2.0-A-F-C")],
  summary: { ...decisionNode(15).summary, frequencies: [0.6, 0.4] },
});

const NEVER_LIMPED = decisionNode(15, {
  node_id: "C",
  actor: "SB",
  history: [step("root", "BTN", "C")],
  actions: [action("F", "F", 0.5, "C-F"), action("C", "C", 1, "C-C")],
  summary: { ...decisionNode(15).summary, reached: false, frequencies: null },
});

const BTN_FOLDS: TerminalNode = {
  type: "terminal",
  fingerprint: FP,
  node_id: "R2.0-A-F-F",
  kind: "fold",
  history: [...BTN_VS_SHOVE.history, step("R2.0-A-F", "BTN", "F")],
  reached: true,
  pot: 18,
  contributions: [2, 15, 1],
  folded: [true, false, true],
  ev: [-2, 3.5, -1],
};

function nodeReply(node: DecisionNode | TerminalNode): [string, Reply] {
  return [`/solutions/${FP}/nodes/${encodeURIComponent(node.node_id)}`, [200, node]];
}

function mockTree() {
  mockApi(
    Object.fromEntries([
      ["/solutions", [200, [solution(15)]]],
      ...[ROOT, SB_VS_OPEN, BB_VS_SHOVE, BTN_VS_SHOVE, NEVER_LIMPED, BTN_FOLDS].map(nodeReply),
    ]),
  );
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

/** Link of an action in the node summary, by its label. */
async function actionLink(label: string): Promise<HTMLElement> {
  const summary = await screen.findByRole("region", { name: "Résumé du nœud" });
  const links = within(summary).getAllByRole("link");
  const link = links.find((l) => l.textContent?.startsWith(label));
  if (!link) throw new Error(`no action ${label}`);
  return link;
}

function pathItems(): string[] {
  const path = screen.getByRole("navigation", { name: "Fil d’actions" });
  return within(path)
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace("›", "").trim() ?? "");
}

async function actorIs(actor: string) {
  const summary = await screen.findByRole("region", { name: "Résumé du nœud" });
  await waitFor(() =>
    expect(within(summary).getByText("Acteur").nextElementSibling).toHaveTextContent(actor),
  );
}

describe("Navigation in the tree (US2, FR-022)", () => {
  it("goes through three nodes by their actions, then back through the path", async () => {
    const user = userEvent.setup();
    mockTree();
    const router = renderAt(`/solutions/${FP}/root`);

    await user.click(await actionLink("R2.0"));
    await actorIs("SB");
    await user.click(await actionLink("A"));
    await actorIs("BB");
    await user.click(await actionLink("F"));
    await actorIs("BTN");
    expect(router.state.location.pathname).toBe(`/solutions/${FP}/R2.0-A-F`);
    expect(pathItems()).toEqual(["BTN R2.0", "SB A", "BB F", "BTN"]);

    const path = screen.getByRole("navigation", { name: "Fil d’actions" });
    await user.click(within(path).getByRole("link", { name: "SB A" }));
    await actorIs("SB");
    expect(router.state.location.pathname).toBe(`/solutions/${FP}/R2.0`);
    expect(pathItems()).toEqual(["BTN R2.0", "SB"]);
  });

  it("rebuilds the path and the node from a reloaded URL", async () => {
    mockTree();
    renderAt(`/solutions/${FP}/R2.0-A-F`);
    await actorIs("BTN");
    expect(pathItems()).toEqual(["BTN R2.0", "SB A", "BB F", "BTN"]);
    const path = screen.getByRole("navigation", { name: "Fil d’actions" });
    expect(within(path).getByRole("link", { name: "BTN R2.0" })).toHaveAttribute(
      "href",
      `/solutions/${FP}/root`,
    );
  });

  it("shows the result of the pot at a terminal reached by an action (US2-4)", async () => {
    const user = userEvent.setup();
    mockTree();
    renderAt(`/solutions/${FP}/R2.0-A-F`);
    await user.click(await actionLink("F"));
    const terminal = await screen.findByRole("region", { name: "Nœud terminal" });
    expect(within(terminal).getByText(/tous les autres joueurs ont foldé/)).toBeInTheDocument();
    expect(within(terminal).getByRole("row", { name: /^SB/ })).toHaveTextContent("+3,50 bb");
    expect(pathItems()).toEqual(["BTN R2.0", "SB A", "BB F", "BTN F", "Fin du coup"]);
  });
});

describe("Unreachable nodes (empty villain range)", () => {
  it("greys an action no hand takes, and keeps it reachable by link", async () => {
    mockTree();
    renderAt(`/solutions/${FP}/root`);
    const limp = await actionLink("C");
    expect(limp).toHaveAttribute("title", UNREACHABLE_TITLE);
    expect(await actionLink("R2.0")).not.toHaveAttribute("title");
  });

  it("shows a message instead of an empty grid at an unreachable node", async () => {
    const user = userEvent.setup();
    mockTree();
    renderAt(`/solutions/${FP}/root`);
    await user.click(await actionLink("C"));
    expect(await screen.findByRole("note")).toHaveTextContent(/Aucune main n’atteint ce nœud/);
    expect(screen.queryByRole("table", { name: "Stratégie par main" })).not.toBeInTheDocument();
    expect(pathItems()).toEqual(["BTN C", "SB"]);
  });
});

describe("Range of a player (US2-3)", () => {
  it("shows the chosen player's range, each hand as high as its reach", async () => {
    const user = userEvent.setup();
    mockTree();
    const router = renderAt(`/solutions/${FP}/R2.0`);
    await actorIs("SB");

    await user.click(screen.getByRole("button", { name: "Range BTN" }));
    expect(router.state.location.search).toBe("?range=BTN");
    expect(screen.getByRole("button", { name: "Range BTN" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const grid = screen.getByRole("table", { name: "Stratégie par main" });
    const a5s = within(grid).getByRole("button", { name: "A5s" });
    expect(within(a5s).getByTestId("bar")).toHaveStyle({ height: "30%" });
    expect(within(a5s).getByTestId("segment-range")).toBeInTheDocument();
    expect(within(grid).getByRole("button", { name: "72o" })).toHaveAttribute(
      "data-out-of-range",
      "true",
    );

    await user.hover(a5s);
    const details = screen.getByRole("region", { name: "Détail de la main" });
    expect(details).toHaveTextContent("BTN arrive ici avec 30 % de ses A5s.");

    await user.click(screen.getByRole("button", { name: "Stratégie SB" }));
    expect(router.state.location.search).toBe("");
    expect(within(a5s).queryByTestId("segment-range")).not.toBeInTheDocument();
  });

  it("only offers the players still in the hand", async () => {
    mockTree();
    renderAt(`/solutions/${FP}/R2.0-A-F?range=BB`);
    await actorIs("BTN");
    expect(screen.getByRole("button", { name: "Range BTN" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Range SB" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Range BB" })).not.toBeInTheDocument();
    // The folded BB in the URL is ignored: the strategy is shown.
    expect(screen.getByRole("button", { name: "Stratégie BTN" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const summary = screen.getByRole("region", { name: "Résumé du nœud" });
    expect(within(summary).queryByText("Range de BB")).not.toBeInTheDocument();
  });
});
