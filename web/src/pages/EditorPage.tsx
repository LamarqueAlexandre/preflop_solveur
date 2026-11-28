import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { apiGet, type DecisionNode, type TerminalNode } from "../api/client";
import { LockPanel } from "../bestResponse/LockPanel";
import { readLocks } from "../bestResponse/locks";
import { ActionPath } from "../components/ActionPath";
import { defaultRest, equilibrium, RangeEditor } from "../editor/RangeEditor";
import {
  type LoadedStrategy,
  SavedStrategyList,
  SaveStrategyForm,
} from "../editor/SavedStrategies";
import { invalidHands, reorderRows, type Strategy, withRest } from "../editor/strategy";
import { ROOT_NODE_ID, spotPath } from "../paths";

/** Strategy the editor opens with: the node's lock if there is one, else equilibrium. */
function initialStrategy(node: DecisionNode): Strategy {
  const lock = readLocks(node.fingerprint)[node.node_id];
  const labels = node.actions.map((action) => action.label);
  const locked = lock && reorderRows(lock.actions, lock.frequencies, labels);
  return withRest(locked ?? equilibrium(node), defaultRest(node));
}

function EditorBody({ node }: { node: DecisionNode }) {
  const [rest, setRest] = useState<number | null>(() => defaultRest(node));
  const [strategy, setStrategy] = useState<Strategy>(() => initialStrategy(node));
  const [loaded, setLoaded] = useState<LoadedStrategy | null>(null);
  const [rejected, setRejected] = useState<string[]>([]);
  // Reset the save form (name, description) only when a saved strategy is loaded.
  const [formKey, setFormKey] = useState(0);
  const invalid = useMemo(() => invalidHands(strategy).length > 0, [strategy]);

  return (
    <div className="space-y-6">
      <RangeEditor
        node={node}
        strategy={strategy}
        rest={rest}
        rejected={rejected}
        onChange={(next, nextRest) => {
          setStrategy(next);
          setRest(nextRest);
          setRejected([]);
        }}
      />
      <LockPanel node={node} strategy={strategy} invalid={invalid} />
      <SaveStrategyForm
        key={formKey}
        node={node}
        strategy={strategy}
        invalid={invalid}
        loaded={loaded}
        onSaved={setLoaded}
        onRejected={setRejected}
      />
      <SavedStrategyList
        node={node}
        onLoad={(rows, from) => {
          setStrategy(withRest(rows, rest));
          setLoaded(from);
          setRejected([]);
          setFormKey((key) => key + 1);
        }}
      />
    </div>
  );
}

/**
 * Range editor of a villain's strategy at one node (US3-1, US3-5, FR-023, FR-017):
 * starts from equilibrium, saves under a name, reloads a saved strategy.
 */
export function EditorPage() {
  const { fingerprint = "", nodeId = ROOT_NODE_ID } = useParams();
  const node = useQuery({
    queryKey: ["node", fingerprint, nodeId],
    queryFn: () =>
      apiGet<DecisionNode | TerminalNode>(
        `/solutions/${fingerprint}/nodes/${encodeURIComponent(nodeId)}`,
      ),
  });

  return (
    <section className="space-y-4">
      <Link to={spotPath(fingerprint, nodeId)} className="text-sm underline">
        ← Retour au nœud
      </Link>
      {node.isPending && <p className="text-slate-400">Chargement du nœud…</p>}
      {node.isError && (
        <p role="alert" className="text-red-400">
          Impossible de charger le nœud : {node.error.message}
        </p>
      )}
      {node.data?.type === "terminal" && (
        <p className="text-slate-400">Un nœud terminal n’a pas de stratégie à modifier.</p>
      )}
      {node.data?.type === "decision" && (
        <>
          <h2 className="text-lg font-semibold">Stratégie de {node.data.actor} à ce nœud</h2>
          <ActionPath
            fingerprint={node.data.fingerprint}
            history={node.data.history}
            actor={node.data.actor}
          />
          <EditorBody key={`${fingerprint}/${nodeId}`} node={node.data} />
        </>
      )}
    </section>
  );
}
