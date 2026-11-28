import type { DecisionNode } from "../api/client";
import type { Strategy } from "../editor/strategy";
import { LockCount } from "./LockCount";
import { addLock, removeLock, useLocks } from "./locks";

export interface LockPanelProps {
  node: DecisionNode;
  strategy: Strategy;
  /** Some hand's frequencies are invalid: the strategy cannot be locked. */
  invalid: boolean;
}

/**
 * Lock the edited strategy at this node for a best response (US3-1); several nodes can be
 * locked before launching it.
 */
export function LockPanel({ node, strategy, invalid }: LockPanelProps) {
  const locks = useLocks(node.fingerprint);
  const locked = node.node_id in locks;
  return (
    <section aria-label="Verrou" className="space-y-2 rounded bg-slate-900 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={invalid}
          className="rounded bg-violet-600 px-3 py-1 font-semibold hover:bg-violet-500 disabled:opacity-50"
          onClick={() =>
            addLock(node.fingerprint, {
              nodeId: node.node_id,
              actor: node.actor,
              history: node.history,
              actions: node.actions.map((action) => action.label),
              frequencies: strategy.map((row) => [...row]),
            })
          }
        >
          {locked ? "Remplacer le verrou" : "Verrouiller ce nœud"}
        </button>
        {locked && (
          <button
            type="button"
            className="text-red-400 underline"
            onClick={() => removeLock(node.fingerprint, node.node_id)}
          >
            Retirer le verrou
          </button>
        )}
        <LockCount fingerprint={node.fingerprint} />
      </div>
      <p className="text-slate-400">
        {locked
          ? `Ce nœud est verrouillé : ${node.actor} y joue la stratégie verrouillée dans la meilleure réponse.`
          : `Verrouiller fixe la stratégie de ${node.actor} à ce nœud pour calculer la meilleure réponse d’un autre joueur.`}
        {invalid && " Corrigez d’abord les mains invalides."}
      </p>
    </section>
  );
}
