import type { Hand, NodeAction, Position } from "../api/client";
import { actionColors } from "./actionColors";
import { EV_DISCLAIMER } from "./disclaimers";
import { formatEv, formatFrequency } from "./format";
import { actorReach, playerReach } from "./HandGrid";

export interface HandDetailsProps {
  actor: Position;
  actions: readonly NodeAction[];
  hand: Hand | null;
  /** Show how often this player gets here with the hand (US2-3) instead of the strategy. */
  rangeOf?: Position | undefined;
}

/**
 * Hovered hand: combos, then the frequency and EV of each action (FR-020); with `rangeOf`,
 * how often that player reaches the node with it (US2-3).
 */
export function HandDetails({ actor, actions, hand, rangeOf }: HandDetailsProps) {
  if (!hand) {
    return <p className="text-sm text-slate-400">Survolez une main pour voir son détail.</p>;
  }
  if (rangeOf) {
    const reach = playerReach(hand, rangeOf);
    return (
      <div className="space-y-2 text-sm">
        <div className="flex items-baseline gap-3">
          <h3 className="text-lg font-bold">{hand.hand}</h3>
          <span className="text-slate-400">{hand.combos} combos</span>
        </div>
        {reach <= 0 ? (
          <p className="text-slate-400">Hors de la range de {rangeOf} à ce nœud.</p>
        ) : (
          <p>
            {rangeOf} arrive ici avec {formatFrequency(reach)} de ses {hand.hand}.
          </p>
        )}
      </div>
    );
  }
  const reach = actorReach(hand, actor);
  const colors = actionColors(actions);
  return (
    <div className="space-y-2 text-sm">
      <div className="flex items-baseline gap-3">
        <h3 className="text-lg font-bold">{hand.hand}</h3>
        <span className="text-slate-400">{hand.combos} combos</span>
      </div>
      {reach <= 0 ? (
        <p className="text-slate-400">Hors de la range de {actor} à ce nœud.</p>
      ) : (
        <>
          {reach < 1 && (
            <p className="text-slate-400">{formatFrequency(reach)} de la main atteint ce nœud.</p>
          )}
          <table className="w-full">
            <thead className="text-left text-slate-400">
              <tr>
                <th className="py-1 font-normal">Action</th>
                <th className="font-normal">Fréquence</th>
                <th className="font-normal">EV</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((action, i) => (
                <tr key={action.child_id} className="border-t border-slate-800">
                  <td className="py-1">
                    <span
                      className="mr-2 inline-block size-3 rounded-sm align-middle"
                      style={{ backgroundColor: colors[i] }}
                    />
                    {action.label}
                  </td>
                  <td>{formatFrequency(hand.strategy[i] ?? 0)}</td>
                  <td>{formatEv(hand.action_ev[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-slate-500">{EV_DISCLAIMER}</p>
        </>
      )}
    </div>
  );
}
