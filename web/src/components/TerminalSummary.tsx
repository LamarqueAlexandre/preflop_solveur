import { POSITIONS, type TerminalNode } from "../api/client";
import { EV_DISCLAIMER } from "./disclaimers";
import { formatBb, formatEv } from "./format";

const KIND_LABELS: Record<TerminalNode["kind"], string> = {
  fold: "Fin du coup : tous les autres joueurs ont foldé.",
  showdown: "Tapis : le pot est réparti à l’équité exacte.",
  flop: "Flop : le pot est joué avec l’équité réalisée du modèle.",
};

/** End of a hand: pot, contribution and mean EV of each player (US2 scenario 4). */
export function TerminalSummary({ node }: { node: TerminalNode }) {
  return (
    <section aria-label="Nœud terminal" className="space-y-2 text-sm">
      <p>{KIND_LABELS[node.kind]}</p>
      {!node.reached && (
        <p className="text-amber-400">Ce nœud n’est jamais atteint à l’équilibre.</p>
      )}
      <p>
        <span className="text-slate-400">Pot</span> {formatBb(node.pot)}
      </p>
      <table className="w-full max-w-md text-left">
        <thead className="text-slate-400">
          <tr>
            <th className="py-1 font-normal">Joueur</th>
            <th className="font-normal">Mise</th>
            <th className="font-normal">EV moyenne</th>
          </tr>
        </thead>
        <tbody>
          {POSITIONS.map((position, i) => (
            <tr key={position} className="border-t border-slate-800">
              <td className="py-1">
                {position}
                {node.folded[i] ? " (fold)" : ""}
              </td>
              <td>{formatBb(node.contributions[i] ?? 0)}</td>
              <td>{formatEv(node.ev[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-500">{EV_DISCLAIMER}</p>
    </section>
  );
}
