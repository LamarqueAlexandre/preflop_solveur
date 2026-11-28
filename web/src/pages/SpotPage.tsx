import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router";
import {
  ApiError,
  apiGet,
  type DecisionNode,
  POSITIONS,
  type Position,
  type Solution,
  type TerminalNode,
} from "../api/client";
import { solutionsQuery } from "../api/queries";
import { LockCount } from "../bestResponse/LockCount";
import { ActionPath } from "../components/ActionPath";
import { DepthPicker } from "../components/DepthPicker";
import { NodeSummary } from "../components/NodeSummary";
import { SpotPicker } from "../components/SpotPicker";
import { StrategyGrid } from "../components/StrategyGrid";
import { TerminalSummary } from "../components/TerminalSummary";
import { ViewPicker } from "../components/ViewPicker";
import { editorPath, HAND_PARAM, ROOT_NODE_ID, spotPath } from "../paths";
import { useNodeTiming } from "../perf";

/** Search parameter holding the player whose range the grid shows (US2-3). */
export const RANGE_PARAM = "range";

/** Player named by the `range` parameter, if they are still in the hand. */
function rangeFromParam(value: string | null, node: DecisionNode): Position | undefined {
  const index = POSITIONS.findIndex((p) => p === value);
  const player = POSITIONS[index];
  return player && !node.folded[index] ? player : undefined;
}

interface NodeViewProps {
  node: DecisionNode;
  solution: Solution | undefined;
  rangeOf: Position | undefined;
  onRangeOfChange: (rangeOf: Position | undefined) => void;
  /** Hand class to highlight, e.g. a training error (US4-4). */
  highlighted: string | undefined;
}

function NodeView({ node, solution, rangeOf, onRangeOfChange, highlighted }: NodeViewProps) {
  return (
    <div className="space-y-4">
      <ActionPath fingerprint={node.fingerprint} history={node.history} actor={node.actor} />
      <NodeSummary
        node={node}
        solution={solution}
        actionPath={(action) => spotPath(node.fingerprint, action.child_id)}
      />
      {node.summary.reached ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ViewPicker
              actor={node.actor}
              folded={node.folded}
              rangeOf={rangeOf}
              onChange={onRangeOfChange}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={editorPath(node.fingerprint, node.node_id)}
                className="rounded bg-slate-800 px-3 py-1 text-sm hover:bg-slate-700"
              >
                Modifier la stratégie de {node.actor}
              </Link>
              <LockCount fingerprint={node.fingerprint} />
            </div>
          </div>
          <StrategyGrid
            actor={node.actor}
            actions={node.actions}
            hands={node.hands}
            rangeOf={rangeOf}
            highlighted={highlighted}
          />
        </>
      ) : (
        <p
          role="note"
          className="rounded border border-slate-800 bg-slate-900 p-6 text-center text-slate-400"
        >
          Aucune main n’atteint ce nœud à l’équilibre : la stratégie affichée ici n’aurait pas de
          sens. Revenez en arrière avec le fil d’actions.
        </p>
      )}
    </div>
  );
}

/**
 * One node of one solution (US1, US2): depth and spot choice, action path, node summary
 * with links to the next nodes, and strategy grid. The solution, the node and the range
 * shown are in the URL (`/solutions/:fingerprint/:nodeId?range=SB`), as is the hand to
 * highlight (`?hand=A5o`, from a training error).
 */
export function SpotPage() {
  const { fingerprint = "", nodeId = ROOT_NODE_ID } = useParams();
  const solutions = useQuery(solutionsQuery);
  const node = useQuery({
    queryKey: ["node", fingerprint, nodeId],
    queryFn: () =>
      apiGet<DecisionNode | TerminalNode>(
        `/solutions/${fingerprint}/nodes/${encodeURIComponent(nodeId)}`,
      ),
  });
  useNodeTiming(spotPath(fingerprint, nodeId), node.isSuccess);
  const solution = solutions.data?.find((s) => s.fingerprint === fingerprint);
  const [searchParams, setSearchParams] = useSearchParams();
  const setRangeOf = (player: Position | undefined) =>
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      if (player) next.set(RANGE_PARAM, player);
      else next.delete(RANGE_PARAM);
      return next;
    });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {solutions.data ? (
          <DepthPicker solutions={solutions.data} fingerprint={fingerprint} nodeId={nodeId} />
        ) : (
          <p className="text-sm text-slate-400">
            {solutions.isError
              ? `Impossible de charger les profondeurs : ${solutions.error.message}`
              : "Chargement des profondeurs…"}
          </p>
        )}
        <SpotPicker fingerprint={fingerprint} nodeId={nodeId} />
      </div>
      {node.isPending && <p className="text-slate-400">Chargement du spot…</p>}
      {node.isError && (
        <div role="alert" className="space-y-1 text-red-400">
          <p>
            {node.error instanceof ApiError && node.error.status === 404
              ? "Spot introuvable dans cette solution."
              : "Impossible de charger le spot."}{" "}
            ({node.error.message})
          </p>
          {nodeId !== ROOT_NODE_ID && (
            <Link to={spotPath(fingerprint)} className="underline">
              Revenir au spot d’ouverture du BTN
            </Link>
          )}
        </div>
      )}
      {node.data?.type === "decision" && (
        <NodeView
          node={node.data}
          solution={solution}
          rangeOf={rangeFromParam(searchParams.get(RANGE_PARAM), node.data)}
          onRangeOfChange={setRangeOf}
          highlighted={searchParams.get(HAND_PARAM) ?? undefined}
        />
      )}
      {node.data?.type === "terminal" && (
        <div className="space-y-4">
          <ActionPath fingerprint={node.data.fingerprint} history={node.data.history} />
          <TerminalSummary node={node.data} />
        </div>
      )}
    </section>
  );
}
