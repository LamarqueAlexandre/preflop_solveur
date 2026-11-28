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
export type VillainStrategy = Schemas["VillainStrategyOut"];
export type VillainStrategySummary = Schemas["VillainStrategySummaryOut"];
export type VillainStrategyInput = Schemas["VillainStrategyIn"];
export type TopRange = Schemas["TopRangeOut"];
export type Job = Schemas["JobOut"];
export type BestResponse = Schemas["BestResponseOut"];
export type HandGain = Schemas["HandGainOut"];
export type HeroNode = Schemas["HeroNodeOut"];
export type HeroHand = Schemas["HeroHandOut"];
export type TrainingSessionInput = Schemas["TrainingSessionIn"];
export type TrainingSession = Schemas["TrainingSessionOut"];
export type TrainingSpot = Schemas["SpotOut"];
export type SpotAction = Schemas["SpotActionOut"];
export type Answer = Schemas["AnswerOut"];
export type AnswerResult = Schemas["AnswerResultOut"];
export type TrainingSummary = Schemas["TrainingSummaryOut"];
export type SpotType = TrainingSpot["spot_type"];
export type Grade = Answer["grade"];

/** Order of the per-position arrays sent by the API (`reach`, `ev`, …). */
export const POSITIONS: readonly Position[] = ["BTN", "SB", "BB"];

/** Prefix proxied to the API by the dev server (see vite.config.ts). */
export const API_PREFIX = "/api";

export class ApiError extends Error {
  readonly status: number;
  /** Parsed JSON body of the error response, if any (e.g. the invalid hands of a 422). */
  readonly body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function apiError(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    // Not JSON: fall back to the status text.
  }
  let message = response.statusText || `HTTP ${response.status}`;
  if (body && typeof body === "object" && "detail" in body) {
    const detail = body.detail;
    if (typeof detail === "string") message = detail;
    else if (detail && typeof detail === "object" && "message" in detail) {
      message = String(detail.message);
    }
  }
  return new ApiError(response.status, message, body);
}

/** GET `path` (e.g. "/solutions") and parse the JSON body; `ApiError` on a non-2xx status. */
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_PREFIX}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw await apiError(response);
  return (await response.json()) as T;
}

/**
 * Send `body` as JSON with `method` and parse the JSON answer (`undefined` for 204);
 * `ApiError` on a non-2xx status.
 */
export async function apiSend<T>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const init: RequestInit = { method, headers: { Accept: "application/json" } };
  if (body !== undefined) {
    init.headers = { Accept: "application/json", "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  const response = await fetch(`${API_PREFIX}${path}`, init);
  if (!response.ok) throw await apiError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Hand classes named by a 422 "invalid strategy" answer (`InvalidStrategyOut`), if any. */
export function invalidHands(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.status !== 422) return [];
  const body = error.body;
  if (!body || typeof body !== "object" || !("detail" in body)) return [];
  const detail = body.detail;
  if (!detail || typeof detail !== "object" || !("hands" in detail)) return [];
  return Array.isArray(detail.hands) ? detail.hands.map(String) : [];
}
