import type { ReactNode } from "react";
import { type DecisionNode, POSITIONS, type Solution } from "../api/client";
import { actionColors } from "./actionColors";
import { EXPLOITABILITY_DISCLAIMER } from "./disclaimers";
import { formatBb, formatCombos, formatExploitability, formatFrequency } from "./format";

export interface NodeSummaryProps {
  node: DecisionNode;
  /** Library entry of the node's solution, for its depth; omitted while it loads. */
  solution?: Solution | undefined;
}

function Term({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-400">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

/**
 * Node summary (FR-021): range-wide action frequencies, actor's range size, pot,
 * exploitability and realization profile of the solution. All values come from the API.
 */
export function NodeSummary({ node, solution }: NodeSummaryProps) {
  const { summary, actions, actor } = node;
  const colors = actionColors(actions);
  const actorIndex = POSITIONS.indexOf(actor);
  const frequencies = summary.frequencies;

  return (
    <section aria-label="Résumé du nœud" className="space-y-3 text-sm">
      {frequencies ? (
        <div className="space-y-2">
          <div
            data-testid="summary-bar"
            className="flex h-3 w-full overflow-hidden rounded-sm bg-slate-800"
          >
            {actions.map((action, i) => {
              const frequency = frequencies[i] ?? 0;
              return frequency > 0 ? (
                <span
                  key={action.child_id}
                  style={{ width: `${frequency * 100}%`, backgroundColor: colors[i] }}
                />
              ) : null;
            })}
          </div>
          <ul aria-label="Fréquences globales" className="flex flex-wrap gap-x-4 gap-y-1">
            {actions.map((action, i) => (
              <li key={action.child_id} className="flex items-center gap-1">
                <span
                  className="inline-block size-3 rounded-sm"
                  style={{ backgroundColor: colors[i] }}
                />
                <span>{action.label}</span>
                <span className="font-semibold">{formatFrequency(frequencies[i] ?? 0)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-amber-400">Ce nœud n’est jamais atteint à l’équilibre.</p>
      )}
      <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        <Term label="Acteur">{actor}</Term>
        <Term label={`Range de ${actor}`}>
          {formatFrequency(summary.range_fraction[actorIndex] ?? 0)} ·{" "}
          {formatCombos(summary.range_combos[actorIndex] ?? 0)}
        </Term>
        {solution && <Term label="Profondeur">{formatBb(solution.depth)}</Term>}
        <Term label="Pot">{formatBb(summary.pot)}</Term>
        <Term label="Exploitabilité">{formatExploitability(node.nash_conv_percent)}</Term>
        <Term label="Profil de réalisation">
          {node.profile_name} v{node.profile_version}
        </Term>
      </dl>
      <p className="text-xs text-slate-500">{EXPLOITABILITY_DISCLAIMER}</p>
    </section>
  );
}
