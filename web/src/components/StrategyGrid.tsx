import { useState } from "react";
import type { Hand, NodeAction, Position } from "../api/client";
import { actionColors } from "./actionColors";
import { HandDetails } from "./HandDetails";
import { HandGrid, RANGE_COLOR } from "./HandGrid";

export interface StrategyGridProps {
  actor: Position;
  actions: readonly NodeAction[];
  hands: readonly Hand[];
  /** Show this player's range instead of the actor's strategy (US2-3). */
  rangeOf?: Position | undefined;
  /** Hand class outlined in the grid and detailed while no hand is hovered (US4-4). */
  highlighted?: string | undefined;
}

/**
 * Hand grid with its legend and the hovered hand's details beside it (FR-019, FR-020);
 * with `rangeOf`, that player's range (US2-3). The `highlighted` hand is outlined and
 * detailed until another hand is hovered.
 */
export function StrategyGrid({ actor, actions, hands, rangeOf, highlighted }: StrategyGridProps) {
  const [hoveredHand, setActiveHand] = useState<Hand | null>(null);
  const activeHand = hoveredHand ?? hands.find((hand) => hand.hand === highlighted) ?? null;
  const colors = actionColors(actions);
  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="flex-1 space-y-2">
        <HandGrid
          actor={actor}
          actions={actions}
          hands={hands}
          onActiveHandChange={setActiveHand}
          rangeOf={rangeOf}
          highlighted={highlighted}
        />
        {rangeOf ? (
          <p className="flex items-center gap-1 text-xs">
            <span
              className="inline-block size-3 rounded-sm"
              style={{ backgroundColor: RANGE_COLOR }}
            />
            Hauteur de la case : part des combos avec lesquels {rangeOf} arrive à ce nœud.
          </p>
        ) : (
          <ul aria-label="Légende des actions" className="flex flex-wrap gap-3 text-xs">
            {actions.map((action, i) => (
              <li key={action.child_id} className="flex items-center gap-1">
                <span
                  className="inline-block size-3 rounded-sm"
                  style={{ backgroundColor: colors[i] }}
                />
                {action.text}
              </li>
            ))}
          </ul>
        )}
      </div>
      <section aria-label="Détail de la main" className="md:w-72">
        <HandDetails actor={actor} actions={actions} hand={activeHand} rangeOf={rangeOf} />
      </section>
    </div>
  );
}
