import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { routes } from "../App";
import type { TerminalNode, VillainStrategy, VillainStrategySummary } from "../api/client";
import { decisionNode, fingerprintOf, mockApi, type Reply, solution } from "../test/fixtures";

const FP = fingerprintOf(15);
const NODE = decisionNode(15); // BTN open: Fold, Raise 2, All-in 15; every hand folds
const EDIT = `/solutions/${FP}/root/edit`;
const ID = "a".repeat(32);

function summary(name: string, actions: string[], id = ID): VillainStrategySummary {
  return {
    id,
    name,
    description: "",
    actor: "BTN",
    actions,
    fingerprint: FP,
    node_id: "root",
    created_at: "2026-11-28T12:00:00Z",
    updated_at: "2026-11-28T12:00:00Z",
  };
}

/** "Shove" saved with its actions in another order: All-in 15 with KK only. */
const SHOVE: VillainStrategy = {
  ...summary("Shove", ["All-in 15", "Fold", "Raise 2"]),
  description: "KK seulement",
  frequencies: [
    NODE.hands.map((h) => (h.hand === "KK" ? 1 : 0)),
    NODE.hands.map((h) => (h.hand === "KK" ? 0 : 1)),
    NODE.hands.map(() => 0),
  ],
};

function library(extra: Record<string, Reply> = {}) {
  return mockApi({
    "/solutions": [200, [solution(15)]],
    [`/solutions/${FP}/nodes/root`]: [200, NODE],
    "/villain-strategies": [
      200,
      [
        { ...summary("Shove", SHOVE.actions), description: SHOVE.description },
        summary("Limp", ["Fold", "C"], "b".repeat(32)),
      ],
    ],
    ...extra,
  });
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

function cell(hand: string): HTMLElement {
  return within(screen.getByRole("table", { name: "Stratégie par main" })).getByRole("button", {
    name: hand,
  });
}

async function hoveredMix(hand: string): Promise<string[]> {
  await userEvent.hover(cell(hand));
  const panel = screen.getByRole("region", { name: "Main survolée" });
  return within(panel)
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "");
}

function sentBody(fetchMock: ReturnType<typeof mockApi>, method: string) {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === method);
  return call ? JSON.parse(String(call[1]?.body)) : undefined;
}

describe("EditorPage", () => {
  it("opens from the node page and starts from equilibrium", async () => {
    const user = userEvent.setup();
    library();
    const router = renderAt(`/solutions/${FP}/root`);
    await user.click(await screen.findByRole("link", { name: "Modifier la stratégie de BTN" }));
    expect(router.state.location.pathname).toBe(EDIT);
    expect(
      await screen.findByRole("heading", { name: "Stratégie de BTN à ce nœud" }),
    ).toBeInTheDocument();
    expect(await hoveredMix("AA")).toEqual(["Fold100 %", "Raise 20 %", "All-in 150 %"]);
  });

  it("saves the strategy under a name with its node of origin (FR-017)", async () => {
    const user = userEvent.setup();
    const fetchMock = library({
      "POST /villain-strategies": [201, { ...SHOVE, name: "Open AKs" }],
    });
    renderAt(EDIT);
    await user.click(await screen.findByRole("button", { name: "AKs" }));
    await user.type(screen.getByLabelText("Nom"), "Open AKs");
    await user.type(screen.getByLabelText("Description"), "test");
    await user.click(screen.getByRole("button", { name: "Enregistrer comme nouvelle stratégie" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Stratégie « Open AKs » enregistrée.",
    );
    const body = sentBody(fetchMock, "POST");
    expect(body).toMatchObject({
      name: "Open AKs",
      description: "test",
      actor: "BTN",
      actions: ["Fold", "Raise 2", "All-in 15"],
      fingerprint: FP,
      node_id: "root",
    });
    const aks = NODE.hands.findIndex((h) => h.hand === "AKs");
    expect(body.frequencies.map((row: number[]) => row[aks])).toEqual([0, 1, 0]);
    expect(body.frequencies.map((row: number[]) => row.length)).toEqual([169, 169, 169]);
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.filter(
          ([url, init]) => url === "/api/villain-strategies" && !init?.method,
        ),
      ).toHaveLength(2),
    );
  });

  it("refuses to save while hands do not sum to 100 %", async () => {
    const user = userEvent.setup();
    library();
    renderAt(EDIT);
    await user.click(await screen.findByRole("button", { name: "AA" })); // Raise 2 100 %
    await user.click(screen.getByRole("button", { name: "All-in 15" }));
    await user.click(cell("AA")); // All-in 100 % on top: 200 %
    await user.type(screen.getByLabelText("Nom"), "Trop");
    expect(
      screen.getByRole("button", { name: "Enregistrer comme nouvelle stratégie" }),
    ).toBeDisabled();
    expect(screen.getByText(/Enregistrement impossible tant que/)).toBeInTheDocument();
  });

  it("says when the name is taken", async () => {
    const user = userEvent.setup();
    library({ "POST /villain-strategies": [409, { detail: "name already used" }] });
    renderAt(EDIT);
    await user.type(await screen.findByLabelText("Nom"), "Shove");
    await user.click(screen.getByRole("button", { name: "Enregistrer comme nouvelle stratégie" }));
    expect(await screen.findByText("Le nom « Shove » est déjà pris.")).toBeInTheDocument();
  });

  it("outlines the hands the API refuses", async () => {
    const user = userEvent.setup();
    library({
      "POST /villain-strategies": [
        422,
        { detail: { message: "frequencies must sum to 1", hands: ["AKs", "72o"] } },
      ],
    });
    renderAt(EDIT);
    await user.type(await screen.findByLabelText("Nom"), "X");
    await user.click(screen.getByRole("button", { name: "Enregistrer comme nouvelle stratégie" }));
    expect(
      await screen.findByText("Enregistrement impossible : frequencies must sum to 1"),
    ).toBeInTheDocument();
    expect(cell("AKs")).toHaveAttribute("data-invalid", "true");
    expect(cell("72o")).toHaveAttribute("data-invalid", "true");
  });

  it("lists only the saved strategies with the node's actions (D-020)", async () => {
    library();
    renderAt(EDIT);
    const saved = await screen.findByRole("region", { name: "Stratégies enregistrées" });
    expect(await within(saved).findByText("Shove")).toBeInTheDocument();
    expect(within(saved).queryByText("Limp")).not.toBeInTheDocument();
    expect(saved).toHaveTextContent(
      "1 autre stratégie enregistrée a d’autres actions et ne s’applique pas ici.",
    );
  });

  it("loads a saved strategy in the node's action order, then updates it", async () => {
    const user = userEvent.setup();
    const fetchMock = library({
      [`/villain-strategies/${ID}`]: [200, SHOVE],
      [`PUT /villain-strategies/${ID}`]: [200, SHOVE],
    });
    renderAt(EDIT);
    await user.click(await screen.findByRole("button", { name: "Charger Shove" }));
    await waitFor(async () =>
      expect(await hoveredMix("KK")).toEqual(["Fold0 %", "Raise 20 %", "All-in 15100 %"]),
    );
    expect(screen.getByLabelText("Nom")).toHaveValue("Shove");
    expect(screen.getByLabelText("Description")).toHaveValue("KK seulement");

    await user.click(screen.getByRole("button", { name: "Mettre à jour « Shove »" }));
    expect(await screen.findByRole("status")).toHaveTextContent("enregistrée");
    expect(sentBody(fetchMock, "PUT")).toMatchObject({
      name: "Shove",
      actions: ["Fold", "Raise 2", "All-in 15"],
    });
  });

  it("deletes a saved strategy after confirmation", async () => {
    const user = userEvent.setup();
    const fetchMock = library({ [`DELETE /villain-strategies/${ID}`]: [204, null] });
    renderAt(EDIT);
    await user.click(await screen.findByRole("button", { name: "Supprimer Shove" }));
    expect(fetchMock).not.toHaveBeenCalledWith(
      `/api/villain-strategies/${ID}`,
      expect.objectContaining({ method: "DELETE" }),
    );
    await user.click(screen.getByRole("button", { name: "Confirmer la suppression de Shove" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/villain-strategies/${ID}`,
        expect.objectContaining({ method: "DELETE" }),
      ),
    );
  });

  it("has nothing to edit at a terminal node", async () => {
    const terminal: TerminalNode = {
      type: "terminal",
      fingerprint: FP,
      node_id: "F-F",
      kind: "fold",
      history: [],
      reached: true,
      pot: 1.5,
      contributions: [0, 0.5, 1],
      folded: [true, true, false],
      ev: [0, -0.5, 0.5],
    };
    library({ [`/solutions/${FP}/nodes/F-F`]: [200, terminal] });
    renderAt(`/solutions/${FP}/F-F/edit`);
    expect(await screen.findByText(/n’a pas de stratégie à modifier/)).toBeInTheDocument();
  });
});
