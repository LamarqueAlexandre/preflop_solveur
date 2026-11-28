import { Link } from "react-router";
import type { PathStep, Position } from "../api/client";
import { spotPath } from "../paths";

export interface ActionPathProps {
  fingerprint: string;
  /** Actions from the root to the current node, as given by the API. */
  history: readonly PathStep[];
  /** Player to act at the current node; omitted at a terminal. */
  actor?: Position | undefined;
}

/**
 * Clickable action path (FR-022): one link per earlier decision, back to the node where it
 * was taken, then the current node.
 */
export function ActionPath({ fingerprint, history, actor }: ActionPathProps) {
  return (
    <nav aria-label="Fil d’actions" className="text-sm">
      <ol className="flex flex-wrap items-center gap-1">
        {history.map((step) => (
          <li key={step.node_id} className="flex items-center gap-1">
            <Link
              to={spotPath(fingerprint, step.node_id)}
              className="rounded bg-slate-800 px-2 py-0.5 hover:bg-slate-700"
            >
              <span className="text-slate-400">{step.actor}</span> {step.label}
            </Link>
            <span aria-hidden="true" className="text-slate-600">
              ›
            </span>
          </li>
        ))}
        <li>
          <span aria-current="page" className="rounded bg-slate-200 px-2 py-0.5 text-slate-900">
            {actor ?? "Fin du coup"}
          </span>
        </li>
      </ol>
    </nav>
  );
}
