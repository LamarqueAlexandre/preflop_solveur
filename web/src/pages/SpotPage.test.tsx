import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { routes } from "../App";
import type { TerminalNode } from "../api/client";
import { NODE_MEASURE_PREFIX } from "../perf";
import { decisionNode, fingerprintOf, mockApi, type Reply, solution } from "../test/fixtures";

const FP13 = fingerprintOf(13);
const FP15 = fingerprintOf(15);
const LIBRARY: Reply = [200, [solution(13), solution(15)]];

function sbNode(depth: number) {
  return decisionNode(depth, { node_id: "F", actor: "SB" });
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

afterEach(() => {
  performance.clearMeasures();
});

describe("SpotPage", () => {
  it("shows the summary and the grid of the node in the URL (US1-1, US1-3)", async () => {
    const fetchMock = mockApi({
      "/solutions": LIBRARY,
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
    });
    renderAt(`/solutions/${FP15}/root`);

    const summary = await screen.findByRole("region", { name: "Résumé du nœud" });
    expect(within(summary).getByText("Range de BTN")).toBeInTheDocument();
    expect(within(summary).getByText(/relative au modèle/)).toBeInTheDocument();
    expect(await within(summary).findByText("15 bb")).toBeInTheDocument();
    const grid = screen.getByRole("table", { name: "Stratégie par main" });
    expect(within(grid).getAllByRole("button")).toHaveLength(169);
    expect(fetchMock).toHaveBeenCalledWith(`/api/solutions/${FP15}/nodes/root`, expect.anything());
  });

  it("opens the BTN open spot when the URL has no node", async () => {
    mockApi({
      "/solutions": LIBRARY,
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
    });
    renderAt(`/solutions/${FP15}`);
    expect(await screen.findByText("Range de BTN")).toBeInTheDocument();
  });

  it("switches to the SB spot after a BTN fold", async () => {
    const user = userEvent.setup();
    mockApi({
      "/solutions": LIBRARY,
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
      [`/solutions/${FP15}/nodes/F`]: [200, sbNode(15)],
    });
    const router = renderAt(`/solutions/${FP15}/root`);
    const spots = screen.getByRole("navigation", { name: "Spot" });
    expect(within(spots).getByRole("link", { name: "BTN, premier à parler" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await user.click(within(spots).getByRole("link", { name: "SB, après fold du BTN" }));
    expect(await screen.findByText("Range de SB")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/solutions/${FP15}/F`);
    expect(within(spots).getByRole("link", { name: "SB, après fold du BTN" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("keeps the spot when another computed depth is chosen", async () => {
    const user = userEvent.setup();
    mockApi({
      "/solutions": LIBRARY,
      [`/solutions/${FP15}/nodes/F`]: [200, sbNode(15)],
      [`/solutions/${FP13}/nodes/F`]: [200, sbNode(13)],
    });
    const router = renderAt(`/solutions/${FP15}/F`);

    const select = await screen.findByRole("combobox", { name: "Profondeur" });
    expect(select).toHaveValue(FP15);
    await user.selectOptions(select, "13 bb");
    await waitFor(() => expect(router.state.location.pathname).toBe(`/solutions/${FP13}/F`));
    expect(await screen.findByText("13 bb", { selector: "dd" })).toBeInTheDocument();
  });

  it("opens a typed depth directly when it is computed", async () => {
    const user = userEvent.setup();
    mockApi({
      "/solutions": LIBRARY,
      "/solutions/nearest?stack=13": [
        200,
        { requested_stack: 13, exact: true, solution: solution(13) },
      ],
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
      [`/solutions/${FP13}/nodes/root`]: [200, decisionNode(13)],
    });
    const router = renderAt(`/solutions/${FP15}/root`);

    await user.type(await screen.findByLabelText("Autre profondeur (bb)"), "13");
    await user.click(screen.getByRole("button", { name: "Afficher" }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/solutions/${FP13}/root`));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says when a depth is not computed and proposes the closest one (US1-4)", async () => {
    const user = userEvent.setup();
    mockApi({
      "/solutions": LIBRARY,
      "/solutions/nearest?stack=14": [
        200,
        { requested_stack: 14, exact: false, solution: solution(13) },
      ],
      [`/solutions/${FP15}/nodes/F`]: [200, sbNode(15)],
      [`/solutions/${FP13}/nodes/F`]: [200, sbNode(13)],
    });
    const router = renderAt(`/solutions/${FP15}/F`);

    await user.type(await screen.findByLabelText("Autre profondeur (bb)"), "14");
    await user.click(screen.getByRole("button", { name: "Afficher" }));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent(
      "14 bb n’est pas calculée. Profondeur disponible la plus proche : 13 bb.",
    );
    expect(router.state.location.pathname).toBe(`/solutions/${FP15}/F`);

    await user.click(within(status).getByRole("button", { name: "Ouvrir 13 bb" }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/solutions/${FP13}/F`));
  });

  it("looks up a fractional depth", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      "/solutions": LIBRARY,
      "/solutions/nearest?stack=12.5": [
        200,
        { requested_stack: 12.5, exact: false, solution: solution(13) },
      ],
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
    });
    renderAt(`/solutions/${FP15}/root`);
    const input = await screen.findByLabelText("Autre profondeur (bb)");
    await user.type(input, "12.5");
    await user.click(screen.getByRole("button", { name: "Afficher" }));
    expect(await screen.findByRole("status")).toHaveTextContent("12,5 bb n’est pas calculée");
    expect(fetchMock).toHaveBeenCalledWith("/api/solutions/nearest?stack=12.5", expect.anything());
  });

  it("shows the API error when the depth lookup fails", async () => {
    const user = userEvent.setup();
    mockApi({
      "/solutions": LIBRARY,
      "/solutions/nearest?stack=14": [404, { detail: "the library has no publishable solution" }],
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
    });
    renderAt(`/solutions/${FP15}/root`);
    await user.type(await screen.findByLabelText("Autre profondeur (bb)"), "14");
    await user.click(screen.getByRole("button", { name: "Afficher" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "the library has no publishable solution",
    );
  });

  it("says when the node does not exist, with a way back to the open spot", async () => {
    mockApi({
      "/solutions": LIBRARY,
      [`/solutions/${FP15}/nodes/R9-X`]: [404, { detail: "node 'R9-X' not found" }],
    });
    renderAt(`/solutions/${FP15}/R9-X`);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Spot introuvable dans cette solution.");
    expect(within(alert).getByRole("link", { name: /spot d’ouverture/ })).toHaveAttribute(
      "href",
      `/solutions/${FP15}/root`,
    );
  });

  it("shows the pot and each player's EV at a terminal node", async () => {
    const terminal: TerminalNode = {
      type: "terminal",
      fingerprint: FP15,
      node_id: "F-F",
      kind: "fold",
      history: [
        { node_id: "root", actor: "BTN", kind: "F", amount: 0, label: "F", text: "F" },
        { node_id: "F", actor: "SB", kind: "F", amount: 0.5, label: "F", text: "F" },
      ],
      reached: true,
      pot: 1.5,
      contributions: [0, 0.5, 1],
      folded: [true, true, false],
      ev: [0, -0.5, 0.5],
    };
    mockApi({ "/solutions": LIBRARY, [`/solutions/${FP15}/nodes/F-F`]: [200, terminal] });
    renderAt(`/solutions/${FP15}/F-F`);

    const section = await screen.findByRole("region", { name: "Nœud terminal" });
    expect(within(section).getByText(/tous les autres joueurs ont foldé/)).toBeInTheDocument();
    expect(within(section).getByRole("row", { name: /^BB/ })).toHaveTextContent("BB1 bb+0,50 bb");
    expect(within(section).getByText(/EV relatives au modèle/)).toBeInTheDocument();
  });

  it("records how long the node took to show (SC-004)", async () => {
    mockApi({
      "/solutions": LIBRARY,
      [`/solutions/${FP15}/nodes/root`]: [200, decisionNode(15)],
    });
    renderAt(`/solutions/${FP15}/root`);
    await screen.findByRole("table", { name: "Stratégie par main" });
    await waitFor(() =>
      expect(
        performance.getEntriesByName(`${NODE_MEASURE_PREFIX} /solutions/${FP15}/root`, "measure"),
      ).toHaveLength(1),
    );
  });
});
