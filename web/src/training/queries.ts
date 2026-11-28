/** TanStack Query definitions of the training sessions (`/training/sessions`, D-021). */

import {
  apiGet,
  type TrainingSession,
  type TrainingSpot,
  type TrainingSummary,
} from "../api/client";

const SESSIONS = "/training/sessions";

/** State of a session: spot count, answers given, finished. */
export function sessionQuery(sessionId: string) {
  return {
    queryKey: ["training", sessionId],
    queryFn: () => apiGet<TrainingSession>(`${SESSIONS}/${sessionId}`),
  } as const;
}

/**
 * Spot number `index` of a session, i.e. its current spot once `index` answers are given.
 * Spots never change once drawn (D-021), so a fetched spot is never refetched: the next spot
 * can be prefetched while the feedback is read (SC-008).
 */
export function spotQuery(sessionId: string, index: number) {
  return {
    queryKey: ["training", sessionId, "spot", index],
    queryFn: () => apiGet<TrainingSpot>(`${SESSIONS}/${sessionId}/spot`),
    staleTime: Number.POSITIVE_INFINITY,
  } as const;
}

/** Summary of the answers given so far. */
export function summaryQuery(sessionId: string) {
  return {
    queryKey: ["training", sessionId, "summary"],
    queryFn: () => apiGet<TrainingSummary>(`${SESSIONS}/${sessionId}/summary`),
  } as const;
}

/** API path of the sessions, for creation, and of the answers of a session. */
export const sessionsPath = SESSIONS;
export function answersPath(sessionId: string): string {
  return `${SESSIONS}/${sessionId}/answers`;
}
