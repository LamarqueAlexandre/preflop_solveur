import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { routes } from "../App";
import type { Solution } from "../api/client";

function solution(depth: number, overrides: Partial<Solution> = {}): Solution {
  return {
    fingerprint: depth.toString().padStart(64, "0"),
    depth,
    stacks: [depth, depth, depth],
    tranche: "10-15",
    profile_name: "default",
    profile_version: "1",
    engine_version: "0.1.0",
    nash_conv_percent: 0.123,
    iterations: 1000,
    created_at: "2026-11-28T12:00:00Z",
    ...overrides,
  };
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: ["/"] });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("SolutionsPage", () => {
  it("lists the publishable solutions from the API", async () => {
    const fetchMock = mockFetch(200, [solution(10), solution(12.5)]);
    renderHome();
    expect(await screen.findByText("10 bb")).toBeInTheDocument();
    expect(screen.getByText("12,5 bb")).toBeInTheDocument();
    expect(screen.getAllByText("0,123 % du pot")).toHaveLength(2);
    expect(screen.getByText(/relative au modèle/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/solutions", expect.anything());
  });

  it("links each solution to its BTN open spot", async () => {
    mockFetch(200, [solution(10)]);
    renderHome();
    expect(await screen.findByRole("link", { name: "10 bb" })).toHaveAttribute(
      "href",
      `/solutions/${solution(10).fingerprint}/root`,
    );
  });

  it("says when the library is empty", async () => {
    mockFetch(200, []);
    renderHome();
    expect(await screen.findByText(/Aucune solution publiable/)).toBeInTheDocument();
  });

  it("shows the API error", async () => {
    mockFetch(503, { detail: "store unavailable" });
    renderHome();
    expect(await screen.findByRole("alert")).toHaveTextContent("store unavailable");
  });
});
