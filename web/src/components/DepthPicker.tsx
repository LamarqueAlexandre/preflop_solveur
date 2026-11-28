import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useId, useState } from "react";
import { useNavigate } from "react-router";
import { apiGet, type NearestSolution, type Solution } from "../api/client";
import { spotPath } from "../paths";
import { formatBb } from "./format";

export interface DepthPickerProps {
  /** Publishable solutions, by increasing depth (`GET /solutions`). */
  solutions: readonly Solution[];
  /** Solution shown now. */
  fingerprint: string;
  /** Node shown now; kept when the depth changes. */
  nodeId: string;
}

function solutionLabel(solution: Solution, solutions: readonly Solution[]): string {
  const sameDepth = solutions.filter((s) => s.depth === solution.depth).length > 1;
  const depth = formatBb(solution.depth);
  return sameDepth ? `${depth} (${solution.profile_name} v${solution.profile_version})` : depth;
}

/**
 * Depth choice: a list of the computed depths, and a free depth looked up with
 * `GET /solutions/nearest`, which proposes the closest one when it is not computed (US1-4).
 */
export function DepthPicker({ solutions, fingerprint, nodeId }: DepthPickerProps) {
  const navigate = useNavigate();
  const selectId = useId();
  const inputId = useId();
  const [requested, setRequested] = useState("");
  const nearest = useMutation({
    mutationFn: (stack: number) =>
      apiGet<NearestSolution>(`/solutions/nearest?stack=${encodeURIComponent(stack)}`),
    onSuccess: (found) => {
      if (found.exact) navigate(spotPath(found.solution.fingerprint, nodeId));
    },
  });
  const known = solutions.some((s) => s.fingerprint === fingerprint);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stack = Number(requested.replace(",", "."));
    if (Number.isFinite(stack) && stack > 0) nearest.mutate(stack);
  }

  const proposal = nearest.data && !nearest.data.exact ? nearest.data : null;

  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={selectId} className="text-slate-400">
            Profondeur
          </label>
          <select
            id={selectId}
            value={known ? fingerprint : ""}
            onChange={(event) => navigate(spotPath(event.target.value, nodeId))}
            className="rounded bg-slate-800 px-2 py-1"
          >
            {!known && <option value="">—</option>}
            {solutions.map((solution) => (
              <option key={solution.fingerprint} value={solution.fingerprint}>
                {solutionLabel(solution, solutions)}
              </option>
            ))}
          </select>
        </div>
        <form onSubmit={search} className="flex items-end gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={inputId} className="text-slate-400">
              Autre profondeur (bb)
            </label>
            <input
              id={inputId}
              type="number"
              min={1}
              max={1000}
              step="any"
              value={requested}
              onChange={(event) => setRequested(event.target.value)}
              className="w-24 rounded bg-slate-800 px-2 py-1"
            />
          </div>
          <button
            type="submit"
            disabled={nearest.isPending}
            className="rounded bg-slate-700 px-3 py-1 hover:bg-slate-600"
          >
            Afficher
          </button>
        </form>
      </div>
      {proposal && (
        <p role="status" className="text-amber-400">
          {formatBb(proposal.requested_stack)} n’est pas calculée. Profondeur disponible la plus
          proche : {formatBb(proposal.solution.depth)}.{" "}
          <button
            type="button"
            onClick={() => navigate(spotPath(proposal.solution.fingerprint, nodeId))}
            className="underline hover:text-amber-300"
          >
            Ouvrir {formatBb(proposal.solution.depth)}
          </button>
        </p>
      )}
      {nearest.isError && (
        <p role="alert" className="text-red-400">
          Recherche impossible : {nearest.error.message}
        </p>
      )}
    </div>
  );
}
