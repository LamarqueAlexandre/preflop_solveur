import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  apiGet,
  type DecisionNode,
  type Hand,
  type HeroNode,
  type Position,
  type TerminalNode,
} from "../api/client";
import { ActionPath } from "../components/ActionPath";
import { actionColors } from "../components/actionColors";
import { formatFrequency, formatGain, formatGap } from "../components/format";
import { HandGrid } from "../components/HandGrid";
import { type CompareMode, comparedHands, GAP_TOLERANCE } from "./comparison";

export interface NodeComparisonProps {
  fingerprint: string;
  hero: Position;
  node: HeroNode;
}

const MODES: readonly { mode: CompareMode; label: string }[] = [
  { mode: "equilibrium", label: "Équilibre" },
  { mode: "best", label: "Meilleure réponse" },
];

/**
 * One decision node of the hero (FR-024, hand level): the grid of the equilibrium or of the
 * best response, and for the hovered hand each action's frequency in both, their gap and the
 * EV gained from this node on (US3-3).
 */
export function NodeComparison({ fingerprint, hero, node }: NodeComparisonProps) {
  const [mode, setMode] = useState<CompareMode>("best");
  const [activeName, setActiveName] = useState<string | null>(null);
  // Grid positions and the action path come from the node itself.
  const view = useQuery({
    queryKey: ["node", fingerprint, node.node_id],
    queryFn: () =>
      apiGet<DecisionNode | TerminalNode>(
        `/solutions/${fingerprint}/nodes/${encodeURIComponent(node.node_id)}`,
      ),
  });
  const colors = actionColors(node.actions);
  const active = node.hands.find((hand) => hand.hand === activeName) ?? null;

  if (view.isPending) return <p className="text-slate-400">Chargement du nœud…</p>;
  if (view.isError || view.data.type !== "decision") {
    return (
      <p role="alert" className="text-red-400">
        Impossible de charger le nœud{view.error ? ` : ${view.error.message}` : ""}
      </p>
    );
  }
  const decision = view.data;
  const hands = comparedHands(decision.hands, node, mode);

  return (
    <div className="space-y-3">
      <ActionPath fingerprint={fingerprint} history={decision.history} actor={decision.actor} />
      <fieldset className="flex gap-2 text-sm">
        <legend className="sr-only">Stratégie affichée</legend>
        {MODES.map((option) => (
          <label
            key={option.mode}
            className={`cursor-pointer rounded px-3 py-1 ${
              mode === option.mode ? "bg-slate-200 text-slate-900" : "bg-slate-800"
            }`}
          >
            <input
              type="radio"
              name="compare-mode"
              className="sr-only"
              checked={mode === option.mode}
              onChange={() => setMode(option.mode)}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex-1 space-y-2">
          <HandGrid
            actor={hero}
            actions={node.actions}
            hands={hands}
            onActiveHandChange={(hand: Hand | null) => setActiveName(hand?.hand ?? null)}
          />
          <ul aria-label="Légende des actions" className="flex flex-wrap gap-3 text-xs">
            {node.actions.map((action, i) => (
              <li key={action.child_id} className="flex items-center gap-1">
                <span
                  className="inline-block size-3 rounded-sm"
                  style={{ backgroundColor: colors[i] }}
                />
                {action.label}
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-400">
            Fréquences conditionnelles : ce que joue {hero} s’il arrive ici avec la main.
          </p>
        </div>
        <section aria-label="Comparaison de la main" className="text-sm md:w-80">
          {active ? (
            <div className="space-y-2">
              <h3 className="text-lg font-bold">{active.hand}</h3>
              <table className="w-full">
                <thead className="text-left text-slate-400">
                  <tr>
                    <th className="py-1 font-normal">Action</th>
                    <th className="font-normal">Équilibre</th>
                    <th className="font-normal">Meilleure rép.</th>
                    <th className="font-normal">Écart</th>
                  </tr>
                </thead>
                <tbody>
                  {node.actions.map((action, i) => {
                    const gap = active.frequency_gap[i] ?? 0;
                    return (
                      <tr key={action.child_id} className="border-t border-slate-800">
                        <td className="py-1">
                          <span
                            className="mr-2 inline-block size-3 rounded-sm align-middle"
                            style={{ backgroundColor: colors[i] }}
                          />
                          {action.label}
                        </td>
                        <td>{formatFrequency(active.equilibrium[i] ?? 0)}</td>
                        <td>{formatFrequency(active.best[i] ?? 0)}</td>
                        <td
                          className={
                            gap > GAP_TOLERANCE
                              ? "text-green-400"
                              : gap < -GAP_TOLERANCE
                                ? "text-red-400"
                                : ""
                          }
                        >
                          {formatGap(gap)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p>
                EV gagnée à partir de ce nœud : <strong>{formatGain(active.ev_gain)}</strong>
              </p>
              {active.ev_gain === null && (
                <p className="text-xs text-slate-500">
                  Les vilains n’atteignent jamais ce nœud : pas d’EV à comparer.
                </p>
              )}
            </div>
          ) : (
            <p className="text-slate-400">Survolez une main pour comparer ses fréquences.</p>
          )}
        </section>
      </div>
    </div>
  );
}
