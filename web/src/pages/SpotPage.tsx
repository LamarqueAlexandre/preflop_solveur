import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import {
  ApiError,
  apiGet,
  type DecisionNode,
  type Solution,
  type TerminalNode,
} from "../api/client";
import { solutionsQuery } from "../api/queries";
import { DepthPicker } from "../components/DepthPicker";
import { NodeSummary } from "../components/NodeSummary";
import { SpotPicker } from "../components/SpotPicker";
import { StrategyGrid } from "../components/StrategyGrid";
import { TerminalSummary } from "../components/TerminalSummary";
import { ROOT_NODE_ID, spotPath } from "../paths";
import { useNodeTiming } from "../perf";

function NodeView({ node, solution }: { node: DecisionNode; solution: Solution | undefined }) {
  return (
    <div className="space-y-4">
      <NodeSummary node={node} solution={solution} />
      <StrategyGrid actor={node.actor} actions={node.actions} hands={node.hands} />
    </div>
  );
}

/**
 * One spot of one solution (US1): depth and spot choice, node summary and strategy grid.
 * The solution and the node are in the URL (`/solutions/:fingerprint/:nodeId`).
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
      {node.data?.type === "decision" && <NodeView node={node.data} solution={solution} />}
      {node.data?.type === "terminal" && <TerminalSummary node={node.data} />}
    </section>
  );
}
