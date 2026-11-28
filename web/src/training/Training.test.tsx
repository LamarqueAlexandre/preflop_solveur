import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { routes } from "../App";
import type { Answer } from "../api/client";
import {
  answerTo,
  decisionNode,
  fingerprintOf,
  mockApi,
  SESSION_ID,
  solution,
  trainingSession,
  trainingSpot,
  trainingSummary,
} from "../test/fixtures";
import { cardsText, parseCards } from "./cards";

const FP = fingerprintOf(15);
const SESSION = `/training/sessions/${SESSION_ID}`;

/** Even spots are A5o (Ah5d), odd spots KQs (KsQs), so that two spots in a row differ. */
function spotAt(index: number) {
  return index % 2 === 0
    ? trainingSpot(index)
    : trainingSpot(index, { hand: "KQs", cards: "KsQs" });
}

/**
 * Stub `fetch` with an in-memory trainer: a session of `count` spots, `answered` of them
 * already answered, served the way the API serves it (current spot, answers, summary).
 */
function fakeTrainer(count: number, answered = 0) {
  let given = answered;
  const answers: Answer[] = [];
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input).replace(/^\/api/, "");
    const method = init?.method ?? "GET";
    if (method === "POST" && path === "/training/sessions") {
      return json(201, trainingSession(count, given));
    }
    if (path === SESSION) return json(200, trainingSession(count, given));
    if (path === `${SESSION}/spot`) {
      return given >= count
        ? json(409, { detail: "the session is over" })
        : json(200, spotAt(given));
    }
    if (method === "POST" && path === `${SESSION}/answers`) {
      const { action } = JSON.parse(String(init?.body)) as { action: string };
      const answer = answerTo(spotAt(given), action);
      answers.push(answer);
      given += 1;
      return json(200, { ...answer, answered: given, finished: given >= count });
    }
    if (path === `${SESSION}/summary`) {
      const errors = answers.filter((answer) => answer.grade !== "best");
      return json(200, trainingSummary(count, given, errors));
    }
    return json(404, { detail: `no stub for ${method} ${path}` });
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

function calls(fetchMock: ReturnType<typeof vi.fn>, method: string, path: string) {
  return fetchMock.mock.calls.filter(
    ([input, init]) =>
      String(input) === `/api${path}` &&
      ((init as RequestInit | undefined)?.method ?? "GET") === method,
  );
}

describe("Cards of a combo", () => {
  it("shows the suit symbols, red for hearts and diamonds", () => {
    expect(parseCards("Ah5c")).toEqual([
      { rank: "A", symbol: "♥", red: true },
      { rank: "5", symbol: "♣", red: false },
    ]);
    expect(cardsText("KsQd")).toBe("K♠ Q♦");
  });
});

describe("Training set-up (US4-1)", () => {
  it("sends the chosen filters and opens the session", async () => {
    const user = userEvent.setup();
    const fetchMock = fakeTrainer(20);
    const router = renderAt("/training");

    await user.click(screen.getByRole("checkbox", { name: "SB" }));
    await user.click(screen.getByRole("checkbox", { name: "Face à une relance" }));
    await user.type(screen.getByLabelText("Profondeur minimale (bb)"), "10");
    await user.type(screen.getByLabelText("Profondeur maximale (bb)"), "15");
    await user.click(screen.getByRole("button", { name: "Lancer la session" }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/training/${SESSION_ID}`));
    const [created] = calls(fetchMock, "POST", "/training/sessions");
    expect(JSON.parse(String(created?.[1]?.body))).toEqual({
      positions: ["SB"],
      types: ["vs_raise"],
      min_stack: 10,
      max_stack: 15,
      count: 20,
    });
    expect(await screen.findByText("Spot 1/20")).toBeInTheDocument();
  });

  it("sends no bound and every position and type when nothing is chosen", async () => {
    const user = userEvent.setup();
    const fetchMock = fakeTrainer(20);
    renderAt("/training");
    await user.click(screen.getByRole("button", { name: "Lancer la session" }));
    await screen.findByText("Spot 1/20");
    const [created] = calls(fetchMock, "POST", "/training/sessions");
    expect(JSON.parse(String(created?.[1]?.body))).toEqual({
      positions: [],
      types: [],
      min_stack: null,
      max_stack: null,
      count: 20,
    });
  });

  it("explains why no session could be drawn", async () => {
    const user = userEvent.setup();
    mockApi({
      "POST /training/sessions": [422, { detail: "no spot matches the filters" }],
    });
    renderAt("/training");
    await user.click(screen.getByRole("button", { name: "Lancer la session" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Session impossible : no spot matches the filters",
    );
  });
});

describe("Training session (US4-2, US4-3)", () => {
  it("presents the spot without its answer key", async () => {
    fakeTrainer(3);
    renderAt(`/training/${SESSION_ID}`);
    const spot = await screen.findByRole("region", { name: "Spot" });
    expect(spot).toHaveTextContent("Spot 1/3");
    expect(spot).toHaveTextContent("15 bb");
    expect(spot).toHaveTextContent("Face à une relance");
    expect(within(spot).getByRole("heading")).toHaveTextContent("Vous êtes SB");
    expect(within(spot).getByRole("list", { name: "Actions précédentes" })).toHaveTextContent(
      "BTN : Raise 2 bb",
    );
    expect(within(spot).getByRole("img", { name: "Main : A♥ 5♦" })).toBeInTheDocument();
    const choices = within(spot).getByRole("group", { name: "Votre action" });
    expect(
      within(choices)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["Fold", "Call", "All-in 15 bb"]);
    expect(screen.queryByRole("region", { name: "Correction" })).not.toBeInTheDocument();
  });

  it("sends the token of the action and shows the grade, EV loss and strategy", async () => {
    const user = userEvent.setup();
    const fetchMock = fakeTrainer(3);
    renderAt(`/training/${SESSION_ID}`);
    await user.click(await screen.findByRole("button", { name: "Fold" }));

    const feedback = await screen.findByRole("region", { name: "Correction" });
    const [sent] = calls(fetchMock, "POST", `${SESSION}/answers`);
    expect(JSON.parse(String(sent?.[1]?.body))).toEqual({ action: "F" });
    expect(feedback).toHaveTextContent("Erreur");
    expect(feedback).toHaveTextContent("Perte d’EV : 0,80 bb");
    expect(feedback).toHaveTextContent("Votre choix : Fold (0 % à l’équilibre)");
    expect(feedback).toHaveTextContent("Meilleure action : All-in 15 bb");
    const rows = within(
      within(feedback).getByRole("table", { name: "Stratégie d’équilibre de la main" }),
    ).getAllByRole("row");
    expect(rows.map((row) => row.textContent)).toEqual([
      "ActionFréquenceEV",
      "Fold0 %0,00 bb",
      "Call30 %+0,70 bb",
      "All-in 15 bb70 %+0,80 bb",
    ]);
    expect(screen.getByRole("button", { name: "Fold" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Call" })).toBeDisabled();
    expect(
      screen.getByRole("link", { name: "Ouvrir ce spot dans la vue stratégie" }),
    ).toHaveAttribute("href", `/solutions/${FP}/R2.0?hand=A5o`);
  });

  it("counts a mixed action as correct", async () => {
    const user = userEvent.setup();
    fakeTrainer(3);
    renderAt(`/training/${SESSION_ID}`);
    await user.click(await screen.findByRole("button", { name: "Call" }));
    const feedback = await screen.findByRole("region", { name: "Correction" });
    expect(feedback).toHaveTextContent("Meilleure action");
    expect(feedback).toHaveTextContent("Perte d’EV : 0,10 bb");
  });

  it("shows the next spot from the cache, without waiting for the network (SC-008)", async () => {
    const user = userEvent.setup();
    const fetchMock = fakeTrainer(3);
    renderAt(`/training/${SESSION_ID}`);
    await user.click(await screen.findByRole("button", { name: "All-in 15 bb" }));
    await screen.findByRole("region", { name: "Correction" });
    // The next spot is prefetched while the feedback is read.
    await waitFor(() => expect(calls(fetchMock, "GET", `${SESSION}/spot`)).toHaveLength(2));

    await user.click(screen.getByRole("button", { name: "Spot suivant" }));
    const spot = screen.getByRole("region", { name: "Spot" });
    expect(spot).toHaveTextContent("Spot 2/3");
    expect(within(spot).getByRole("img", { name: "Main : K♠ Q♠" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Correction" })).not.toBeInTheDocument();
    expect(calls(fetchMock, "GET", `${SESSION}/spot`)).toHaveLength(2);
  });

  it("leads to the summary after the last spot", async () => {
    const user = userEvent.setup();
    const fetchMock = fakeTrainer(2, 1);
    const router = renderAt(`/training/${SESSION_ID}`);
    expect(await screen.findByText("Spot 2/2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fold" }));
    await screen.findByRole("region", { name: "Correction" });
    expect(screen.queryByRole("button", { name: "Spot suivant" })).not.toBeInTheDocument();
    // Nothing left to prefetch.
    expect(calls(fetchMock, "GET", `${SESSION}/spot`)).toHaveLength(1);

    await user.click(screen.getByRole("link", { name: "Voir le bilan" }));
    expect(router.state.location.pathname).toBe(`/training/${SESSION_ID}/summary`);
    expect(await screen.findByRole("heading", { name: "Bilan de la session" })).toBeInTheDocument();
  });

  it("opens a finished session on its summary", async () => {
    fakeTrainer(2, 2);
    const router = renderAt(`/training/${SESSION_ID}`);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/training/${SESSION_ID}/summary`),
    );
  });

  it("says when the session does not exist", async () => {
    mockApi({ [SESSION]: [404, { detail: "training session not found" }] });
    renderAt(`/training/${SESSION_ID}`);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Session d’entraînement introuvable.",
    );
  });
});

describe("Training summary (US4-4)", () => {
  it("shows the score, the EV loss and each error, linked to the strategy view", async () => {
    const errors = [answerTo(trainingSpot(0), "F"), answerTo(trainingSpot(3), "F")];
    mockApi({ [`${SESSION}/summary`]: [200, trainingSummary(4, 4, errors)] });
    renderAt(`/training/${SESSION_ID}/summary`);

    expect(await screen.findByText("50 %")).toBeInTheDocument();
    expect(screen.getByText("2 / 0 / 2")).toBeInTheDocument();
    expect(screen.getByText("1,60 bb")).toBeInTheDocument();
    expect(screen.getByText("0,40 bb")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Erreurs de la session" });
    const [, first] = within(table).getAllByRole("row");
    expect(first?.textContent).toBe(
      "115 bbSBBTN Raise 2 bbA♥ 5♦FoldAll-in 15 bb0,80 bbErreurOuvrir",
    );
    expect(
      within(table).getByRole("link", { name: "Ouvrir le spot 4 dans la vue stratégie" }),
    ).toHaveAttribute("href", `/solutions/${FP}/R2.0?hand=A5o`);
    expect(screen.queryByText(/Session en cours/)).not.toBeInTheDocument();
  });

  it("offers to resume a session that is not over", async () => {
    mockApi({ [`${SESSION}/summary`]: [200, trainingSummary(20, 0, [])] });
    renderAt(`/training/${SESSION_ID}/summary`);
    expect(await screen.findByText(/Session en cours : 0 spots joués sur 20/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reprendre la session" })).toHaveAttribute(
      "href",
      `/training/${SESSION_ID}`,
    );
    expect(screen.getByText("Aucune réponse pour l’instant.")).toBeInTheDocument();
  });
});

describe("Opening a training error in the strategy view (US4-4)", () => {
  function library() {
    mockApi({
      "/solutions": [200, [solution(15)]],
      [`/solutions/${FP}/nodes/root`]: [200, decisionNode(15)],
    });
  }

  it("outlines the hand and details it until another hand is hovered", async () => {
    const user = userEvent.setup();
    library();
    renderAt(`/solutions/${FP}/root?hand=AKs`);
    const grid = await screen.findByRole("table", { name: "Stratégie par main" });
    const aks = within(grid).getByRole("button", { name: "AKs" });
    expect(aks).toHaveAttribute("data-highlighted", "true");
    expect(within(grid).getByRole("button", { name: "AKo" })).not.toHaveAttribute(
      "data-highlighted",
    );
    const details = screen.getByRole("region", { name: "Détail de la main" });
    expect(within(details).getByRole("heading")).toHaveTextContent("AKs");

    await user.hover(within(grid).getByRole("button", { name: "72o" }));
    expect(within(details).getByRole("heading")).toHaveTextContent("72o");
    await user.unhover(within(grid).getByRole("button", { name: "72o" }));
    expect(within(details).getByRole("heading")).toHaveTextContent("AKs");
  });

  it("keeps the highlighted hand when another range is shown", async () => {
    const user = userEvent.setup();
    library();
    const router = renderAt(`/solutions/${FP}/root?hand=AKs`);
    await user.click(await screen.findByRole("button", { name: "Range SB" }));
    expect(new URLSearchParams(router.state.location.search).get("hand")).toBe("AKs");
    expect(new URLSearchParams(router.state.location.search).get("range")).toBe("SB");
  });
});
