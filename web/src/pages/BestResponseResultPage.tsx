import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router";
import { apiGet, type BestResponse, type Job } from "../api/client";
import { nodeChanged, pathText } from "../bestResponse/comparison";
import { GainGrid } from "../bestResponse/GainGrid";
import { NodeComparison } from "../bestResponse/NodeComparison";
import { EV_DISCLAIMER } from "../components/disclaimers";
import { formatGain } from "../components/format";
import { bestResponsePath, spotPath } from "../paths";
import { useBestResponseTiming } from "../perf";

/** Delay between two reads of a job still pending or running. */
export const JOB_POLL_MS = 250;

const STATUS_TEXT: Record<Job["status"], string> = {
  pending: "Calcul en attente…",
  running: "Calcul en cours…",
  done: "Calcul terminé.",
  failed: "Le calcul a échoué.",
};

/** Limits of the computation (FR-018), shown above the result and never folded away. */
function Limitations({ limitations }: { limitations: readonly string[] }) {
  return (
    <aside
      aria-label="Limites du calcul"
      className="space-y-1 rounded border border-amber-700 bg-amber-950/40 p-3 text-sm text-amber-200"
    >
      <h3 className="font-semibold">Limites du calcul</h3>
      <ul className="list-disc space-y-1 pl-5">
        {limitations.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </aside>
  );
}

function Result({ result }: { result: BestResponse }) {
  const [params, setParams] = useSearchParams();
  const changed = result.nodes.filter(nodeChanged);
  const requested = result.nodes.find((node) => node.node_id === params.get("node"));
  const selected = requested ?? changed[0] ?? result.nodes[0];

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Meilleure réponse de {result.hero}</h2>
      <Limitations limitations={result.limitations} />
      <section aria-label="Résultat global" className="space-y-2">
        <dl className="grid grid-cols-3 gap-3 text-sm">
          <div className="rounded bg-slate-900 p-3">
            <dt className="text-slate-400">EV à l’équilibre</dt>
            <dd className="text-lg">{formatGain(result.equilibrium_ev, "bb/main")}</dd>
          </div>
          <div className="rounded bg-slate-900 p-3">
            <dt className="text-slate-400">EV de la meilleure réponse</dt>
            <dd className="text-lg">{formatGain(result.value, "bb/main")}</dd>
          </div>
          <div className="rounded bg-slate-900 p-3">
            <dt className="text-slate-400">EV gagnée</dt>
            <dd className="text-lg font-bold text-green-400">
              {formatGain(result.gain, "bb/main")}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-slate-500">
          Les deux EV sont celles de {result.hero} contre les mêmes vilains verrouillés : l’EV
          gagnée isole ce que rapporte l’adaptation du héros. {EV_DISCLAIMER}
        </p>
        <p className="text-sm">
          Nœuds verrouillés :{" "}
          {result.locked.map((lock, i) => (
            <span key={lock.node_id}>
              {i > 0 && " ; "}
              {lock.actor} à{" "}
              <Link to={spotPath(result.fingerprint, lock.node_id)} className="underline">
                {pathText(lock.history)}
              </Link>
            </span>
          ))}
        </p>
      </section>
      <section aria-label="Gain par main" className="space-y-2">
        <h3 className="font-semibold">EV gagnée par main</h3>
        <GainGrid hands={result.hands} />
      </section>
      <section aria-label="Comparaison par nœud" className="space-y-2">
        <h3 className="font-semibold">Comparaison à un nœud de {result.hero}</h3>
        {selected ? (
          <>
            <label className="flex flex-wrap items-center gap-2 text-sm">
              Nœud
              <select
                className="rounded bg-slate-800 px-2 py-1"
                value={selected.node_id}
                onChange={(event) => setParams({ node: event.target.value }, { replace: true })}
              >
                {result.nodes.map((node) => (
                  <option key={node.node_id} value={node.node_id}>
                    {pathText(node.history)}
                    {nodeChanged(node) ? " (modifié)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-slate-400">
              {changed.length} nœud{changed.length > 1 ? "s" : ""} sur {result.nodes.length} où la
              meilleure réponse s’écarte de l’équilibre.
            </p>
            <NodeComparison
              key={selected.node_id}
              fingerprint={result.fingerprint}
              hero={result.hero}
              node={selected}
            />
          </>
        ) : (
          <p className="text-slate-400">{result.hero} ne joue à aucun nœud.</p>
        )}
      </section>
    </div>
  );
}

/**
 * A best response job (US3-2 to US3-4): its state while it runs, then the global comparison
 * (EV in bb per hand, gain per hand) and the comparison at each hero node (FR-024), always
 * with the limits of the computation (FR-018).
 */
export function BestResponseResultPage() {
  const { jobId = "" } = useParams();
  const job = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => apiGet<Job>(`/jobs/${jobId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "done" || status === "failed" ? false : JOB_POLL_MS;
    },
  });
  const result = job.data?.status === "done" ? job.data.result : null;
  useBestResponseTiming(jobId, result !== null);

  return (
    <section className="space-y-4">
      {result && (
        <Link to={bestResponsePath(result.fingerprint)} className="text-sm underline">
          ← Verrous et héros
        </Link>
      )}
      {job.isPending && <p className="text-slate-400">Chargement du calcul…</p>}
      {job.isError && (
        <p role="alert" className="text-red-400">
          Impossible de lire le calcul : {job.error.message}
        </p>
      )}
      {job.data && !result && (
        <p role="status" className={job.data.status === "failed" ? "text-red-400" : ""}>
          {STATUS_TEXT[job.data.status]}
          {job.data.error && ` ${job.data.error}`}
        </p>
      )}
      {result && <Result result={result} />}
    </section>
  );
}
