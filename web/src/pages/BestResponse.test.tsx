import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { routes } from "../App";
import { addLock, type Lock, readLocks } from "../bestResponse/locks";
import {
  bestResponse,
  decisionNode,
  fingerprintOf,
  job,
  mockApi,
  type Reply,
  solution,
  vsRaiseNode,
} from "../test/fixtures";

const FP = fingerprintOf(15);
const NODE = decisionNode(15); // BTN open: Fold, Raise 2, All-in 15; every hand folds
const JOB_ID = "c".repeat(32);

/** BTN locked at the root: all-in with every hand. */
const SHOVE_ALL: Lock = {
  nodeId: "root",
  actor: "BTN",
  history: [],
  actions: ["Fold", "Raise 2", "All-in 15"],
  frequencies: [NODE.hands.map(() => 0), NODE.hands.map(() => 0), NODE.hands.map(() => 1)],
};

function library(extra: Record<string, Reply> = {}) {
  return mockApi({
    "/solutions": [200, [solution(15)]],
    [`/solutions/${FP}/nodes/root`]: [200, NODE],
    [`/solutions/${FP}/nodes/R2`]: [200, vsRaiseNode(15)],
    [`/solutions/${FP}/nodes/R2-C-X`]: [200, { ...vsRaiseNode(15), node_id: "R2-C-X" }],
    "/villain-strategies": [200, []],
    ...extra,
  });
}

/** Stub `fetch` so that successive reads of the job answer `states` in turn (then the last). */
function jobSequence(states: unknown[]) {
  const base = library();
  let read = 0;
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === `/api/jobs/${JOB_ID}`) {
      const body = states[Math.min(read, states.length - 1)];
      read += 1;
      return new Response(JSON.stringify(body), { status: 200 });
    }
    return base(input, init);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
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

function sentBody(fetchMock: ReturnType<typeof mockApi>, method: string) {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === method);
  return call ? JSON.parse(String(call[1]?.body)) : undefined;
}

function strategyCell(hand: string): HTMLElement {
  return within(screen.getByRole("table", { name: "Stratégie par main" })).getByRole("button", {
    name: hand,
  });
}

describe("locking a node in the range editor", () => {
  it("locks the edited strategy and links to the best response", async () => {
    const user = userEvent.setup();
    library();
    renderAt(`/solutions/${FP}/root/edit`);
    await user.click(await screen.findByRole("button", { name: "Verrouiller ce nœud" }));

    const lock = readLocks(FP).root;
    expect(lock?.actor).toBe("BTN");
    expect(lock?.actions).toEqual(["Fold", "Raise 2", "All-in 15"]);
    expect(lock?.frequencies[0]?.every((f) => f === 1)).toBe(true);
    expect(screen.getByRole("button", { name: "Remplacer le verrou" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Meilleure réponse (1 verrou)" })).toHaveAttribute(
      "href",
      `/solutions/${FP}/best-response`,
    );
  });

  it("reopens a locked node with its locked strategy, and can unlock it", async () => {
    const user = userEvent.setup();
    library();
    addLock(FP, SHOVE_ALL);
    renderAt(`/solutions/${FP}/root/edit`);
    await screen.findByRole("table", { name: "Stratégie par main" });
    expect(within(strategyCell("72o")).getByTestId("segment-All-in 15")).toHaveStyle({
      width: "100%",
    });

    await user.click(screen.getByRole("button", { name: "Retirer le verrou" }));
    expect(readLocks(FP)).toEqual({});
    expect(screen.getByRole("button", { name: "Verrouiller ce nœud" })).toBeInTheDocument();
  });

  it("shows the lock count on the node page", async () => {
    library();
    addLock(FP, SHOVE_ALL);
    renderAt(`/solutions/${FP}/root`);
    expect(
      await screen.findByRole("link", { name: "Meilleure réponse (1 verrou)" }),
    ).toBeInTheDocument();
  });
});

describe("BestResponsePage", () => {
  it("explains how to lock a node when there is none", async () => {
    library();
    renderAt(`/solutions/${FP}/best-response`);
    expect(await screen.findByText(/Aucun nœud verrouillé/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Calculer/ })).not.toBeInTheDocument();
  });

  it("offers only unlocked players as hero and launches the job", async () => {
    const user = userEvent.setup();
    const fetchMock = library({ "POST /best-response": [202, job(JOB_ID, "pending")] });
    addLock(FP, SHOVE_ALL);
    const router = renderAt(`/solutions/${FP}/best-response`);

    const heroes = within(await screen.findByRole("group", { name: "Héros" }));
    expect(heroes.getAllByRole("radio")).toHaveLength(2);
    expect(heroes.queryByRole("radio", { name: "BTN" })).not.toBeInTheDocument();
    await user.click(heroes.getByRole("radio", { name: "BB" }));
    await user.click(screen.getByRole("button", { name: "Calculer la meilleure réponse de BB" }));

    expect(sentBody(fetchMock, "POST")).toEqual({
      fingerprint: FP,
      hero: "BB",
      locks: { root: SHOVE_ALL.frequencies },
    });
    await waitFor(() => expect(router.state.location.pathname).toBe(`/best-response/${JOB_ID}`));
  });

  it("removes a lock", async () => {
    const user = userEvent.setup();
    library();
    addLock(FP, SHOVE_ALL);
    renderAt(`/solutions/${FP}/best-response`);
    await user.click(
      await screen.findByRole("button", { name: "Retirer le verrou de BTN au nœud root" }),
    );
    expect(readLocks(FP)).toEqual({});
    expect(screen.getByText(/Aucun nœud verrouillé/)).toBeInTheDocument();
  });

  it("shows why the API refuses the locks", async () => {
    const user = userEvent.setup();
    library({ "POST /best-response": [422, { detail: "node 'root' belongs to the hero" }] });
    addLock(FP, SHOVE_ALL);
    renderAt(`/solutions/${FP}/best-response`);
    await user.click(await screen.findByRole("button", { name: /Calculer/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Calcul refusé : node 'root' belongs to the hero",
    );
  });
});

describe("BestResponseResultPage", () => {
  it("follows the job until it is done, then shows the limits and the totals", async () => {
    jobSequence([
      job(JOB_ID, "pending"),
      job(JOB_ID, "running"),
      job(JOB_ID, "done", bestResponse(15)),
    ]);
    renderAt(`/best-response/${JOB_ID}`);
    expect(await screen.findByRole("status")).toHaveTextContent("Calcul en attente…");
    expect(await screen.findByText("Calcul en cours…", {}, { timeout: 2000 })).toBeInTheDocument();
    const limits = await screen.findByRole(
      "complementary",
      { name: "Limites du calcul" },
      { timeout: 2000 },
    );
    expect(
      within(limits)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Les vilains ne s'adaptent pas.", "Maximalement exploitante.", "Modèle."]);
    const totals = within(screen.getByRole("region", { name: "Résultat global" }));
    expect(totals.getByText("EV gagnée").nextSibling).toHaveTextContent("+0,063 bb/main");
    expect(totals.getByText("EV à l’équilibre").nextSibling).toHaveTextContent("+0,061 bb/main");
    expect(totals.getByRole("link", { name: "Début du coup" })).toHaveAttribute(
      "href",
      `/solutions/${FP}/root`,
    );
  });

  it("shows the error of a failed job", async () => {
    jobSequence([job(JOB_ID, "failed")]);
    renderAt(`/best-response/${JOB_ID}`);
    expect(await screen.findByRole("status")).toHaveTextContent("Le calcul a échoué. boom");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("shows the gain of the hovered hand", async () => {
    const user = userEvent.setup();
    jobSequence([job(JOB_ID, "done", bestResponse(15))]);
    renderAt(`/best-response/${JOB_ID}`);
    const grid = await screen.findByRole("table", { name: "EV gagnée par main" });
    await user.hover(within(grid).getByRole("button", { name: "A5s" }));
    expect(screen.getByRole("region", { name: "Gain de la main" })).toHaveTextContent(
      "EV gagnée avec cette main : +0,125 bb",
    );
  });

  it("opens on the first node that changes and compares a hand action by action", async () => {
    const user = userEvent.setup();
    jobSequence([job(JOB_ID, "done", bestResponse(15))]);
    renderAt(`/best-response/${JOB_ID}`);
    const select = await screen.findByRole("combobox", { name: "Nœud" });
    expect(select).toHaveValue("R2");
    expect(
      screen.getByText("1 nœud sur 2 où la meilleure réponse s’écarte de l’équilibre."),
    ).toBeInTheDocument();

    await screen.findByRole("table", { name: "Stratégie par main" });
    expect(within(strategyCell("A5s")).getByTestId("segment-All-in 15")).toHaveStyle({
      width: "100%",
    });
    expect(within(strategyCell("A5s")).getByTestId("bar")).toHaveStyle({ height: "100%" });

    await user.hover(strategyCell("A5s"));
    const panel = within(screen.getByRole("region", { name: "Comparaison de la main" }));
    const rows = panel.getAllByRole("row").map((row) => row.textContent);
    expect(rows).toContain("Fold100 %0 %-100 pts");
    expect(rows).toContain("All-in 150 %100 %+100 pts");
    expect(panel.getByText(/EV gagnée à partir de ce nœud/)).toHaveTextContent("+0,250 bb");

    await user.click(screen.getByRole("radio", { name: "Équilibre" }));
    expect(within(strategyCell("A5s")).getByTestId("segment-Fold")).toHaveStyle({
      width: "100%",
    });
  });

  it("switches node from the list, keeping it in the URL", async () => {
    const user = userEvent.setup();
    jobSequence([job(JOB_ID, "done", bestResponse(15))]);
    const router = renderAt(`/best-response/${JOB_ID}`);
    await user.selectOptions(await screen.findByRole("combobox", { name: "Nœud" }), "R2-C-X");
    expect(router.state.location.search).toBe("?node=R2-C-X");
    await screen.findByRole("table", { name: "Stratégie par main" });
    await user.hover(strategyCell("A5s"));
    expect(screen.getByRole("region", { name: "Comparaison de la main" })).toHaveTextContent(
      "Fold100 %100 %0 pts",
    );
  });

  it("says when a node is never reached by the villains", async () => {
    const user = userEvent.setup();
    const result = bestResponse(15);
    const changed = result.nodes[1];
    if (!changed) throw new Error("fixture without a changed node");
    const unreached = {
      ...result,
      nodes: [{ ...changed, hands: changed.hands.map((hand) => ({ ...hand, ev_gain: null })) }],
    };
    jobSequence([job(JOB_ID, "done", unreached)]);
    renderAt(`/best-response/${JOB_ID}`);
    await screen.findByRole("table", { name: "Stratégie par main" });
    await user.hover(strategyCell("AA"));
    const panel = screen.getByRole("region", { name: "Comparaison de la main" });
    expect(panel).toHaveTextContent("EV gagnée à partir de ce nœud : —");
    expect(panel).toHaveTextContent("Les vilains n’atteignent jamais ce nœud");
  });
});
