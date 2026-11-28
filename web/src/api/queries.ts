/** TanStack Query definitions shared by several pages. */

import { apiGet, type Solution } from "./client";

/** Publishable solutions of the library, by increasing depth (`GET /solutions`). */
export const solutionsQuery = {
  queryKey: ["solutions"],
  queryFn: () => apiGet<Solution[]>("/solutions"),
} as const;
