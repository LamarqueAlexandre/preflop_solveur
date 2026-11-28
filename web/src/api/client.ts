/** Typed access to the HTTP API; types are generated from its OpenAPI schema (`npm run gen:api`). */

import type { components } from "./schema";

export type Schemas = components["schemas"];
export type Solution = Schemas["SolutionOut"];
export type DecisionNode = Schemas["DecisionNodeOut"];
export type TerminalNode = Schemas["TerminalNodeOut"];
export type NearestSolution = Schemas["NearestSolutionOut"];
export type NodeAction = Schemas["ActionOut"];
export type PathStep = Schemas["PathStepOut"];
export type Hand = Schemas["HandOut"];
export type Position = DecisionNode["actor"];

/** Order of the per-position arrays sent by the API (`reach`, `ev`, …). */
export const POSITIONS: readonly Position[] = ["BTN", "SB", "BB"];

/** Prefix proxied to the API by the dev server (see vite.config.ts). */
export const API_PREFIX = "/api";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") {
      return body.detail;
    }
  } catch {
    // Not JSON: fall back to the status text.
  }
  return response.statusText || `HTTP ${response.status}`;
}

/** GET `path` (e.g. "/solutions") and parse the JSON body; `ApiError` on a non-2xx status. */
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_PREFIX}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ApiError(response.status, await errorMessage(response));
  }
  return (await response.json()) as T;
}
