/** French names of the training enums sent by the API (spot types, grades). */

import type { Grade, SpotType } from "../api/client";

/** Spot types in the order of the filters (US4-1). */
export const SPOT_TYPES: readonly SpotType[] = [
  "open",
  "vs_limp",
  "vs_raise",
  "vs_3bet",
  "vs_4bet",
];

export const SPOT_TYPE_TEXT: Readonly<Record<SpotType, string>> = {
  open: "Open",
  vs_limp: "Face à un limp",
  vs_raise: "Face à une relance",
  vs_3bet: "Face à un 3-bet",
  vs_4bet: "Face à un 4-bet",
};

export const GRADE_TEXT: Readonly<Record<Grade, string>> = {
  best: "Meilleure action",
  inaccuracy: "Imprécision",
  mistake: "Erreur",
};

/** Tailwind classes of a grade badge. */
export const GRADE_CLASS: Readonly<Record<Grade, string>> = {
  best: "bg-green-700 text-white",
  inaccuracy: "bg-amber-500 text-slate-900",
  mistake: "bg-red-700 text-white",
};
