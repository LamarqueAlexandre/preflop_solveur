import type { ReactNode } from "react";
import { Link } from "react-router";
import { type DecisionNode, type NodeAction, POSITIONS, type Solution } from "../api/client";
import { actionColors } from "./actionColors";
import { EXPLOITABILITY_DISCLAIMER } from "./disclaimers";
import { formatBb, formatCombos, formatExploitability, formatFrequency } from "./format";

export interface NodeSummaryProps {
  node: DecisionNode;
  /** Library entry of the node's solution, for its depth; omitted while it loads. */
  solution?: Solution | undefined;
  /** URL of the node after an action; actions are links when given (FR-022). */
  actionPath?: ((action: NodeAction) => string) | undefined;
}

/** Tooltip of an action no hand takes at equilibrium (empty villain range). */
export const UNREACHABLE_TITLE = "Jamais jouée à l’équilibre : le nœud suivant est inatteignable.";

function Term({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-400">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

/**
 * Node summary (FR-021): range-wide action frequencies (each a link to the next node,
 * FR-022), range size of the players still in the hand, pot, exploitability and realization
 * profile of the solution. All values come from the API.
 */
export function NodeSummary({ node, solution, actionPath }: NodeSummaryProps) {
  const { summary, actions, actor } = node;
  const colors = actionColors(actions);
  const frequencies = summary.frequencies;

  /** An action, as a link to the next node when possible; greyed when no hand takes it. */
  function actionItem(i: number, children: ReactNode) {
    const action = actions[i];
    if (!action) return null;
    const unreachable = !frequencies || (frequencies[i] ?? 0) === 0;
    const className = `flex items-center gap-1 rounded px-1 ${unreachable ? "opacity-40" : ""}`;
    const content = (
      <>
        <span className="inline-block size-3 rounded-sm" style={{ backgroundColor: colors[i] }} />
        {children}
      </>
    );
    const title = unreachable ? UNREACHABLE_TITLE : undefined;
    if (!actionPath) {
      return (
        <span className={className} title={title}>
          {content}
        </span>
      );
    }
    return (
      <Link
        to={actionPath(action)}
        title={title}
        data-unreachable={unreachable ? "true" : undefined}
        className={`${className} hover:bg-slate-800`}
      >
        {content}
      </Link>
    );
  }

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
          <ul aria-label="Fréquences globales" className="flex flex-wrap gap-x-3 gap-y-1">
            {actions.map((action, i) => (
              <li key={action.child_id}>
                {actionItem(
                  i,
                  <>
                    <span>{action.label}</span>
                    <span className="font-semibold">{formatFrequency(frequencies[i] ?? 0)}</span>
                  </>,
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-amber-400">
            Ce nœud n’est jamais atteint à l’équilibre : une action du fil n’est jamais jouée.
          </p>
          <ul aria-label="Actions" className="flex flex-wrap gap-x-3 gap-y-1">
            {actions.map((action, i) => (
              <li key={action.child_id}>{actionItem(i, <span>{action.label}</span>)}</li>
            ))}
          </ul>
        </div>
      )}
      <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        <Term label="Acteur">{actor}</Term>
        {POSITIONS.map((player, p) =>
          node.folded[p] ? null : (
            <Term key={player} label={`Range de ${player}`}>
              {formatFrequency(summary.range_fraction[p] ?? 0)} ·{" "}
              {formatCombos(summary.range_combos[p] ?? 0)}
            </Term>
          ),
        )}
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
