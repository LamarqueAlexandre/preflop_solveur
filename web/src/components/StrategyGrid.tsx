import { useState } from "react";
import type { Hand, NodeAction, Position } from "../api/client";
import { actionColors } from "./actionColors";
import { HandDetails } from "./HandDetails";
import { HandGrid } from "./HandGrid";

export interface StrategyGridProps {
  actor: Position;
  actions: readonly NodeAction[];
  hands: readonly Hand[];
}

/** Hand grid with its legend and the hovered hand's details beside it (FR-019, FR-020). */
export function StrategyGrid({ actor, actions, hands }: StrategyGridProps) {
  const [activeHand, setActiveHand] = useState<Hand | null>(null);
  const colors = actionColors(actions);
  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="flex-1 space-y-2">
        <HandGrid
          actor={actor}
          actions={actions}
          hands={hands}
          onActiveHandChange={setActiveHand}
        />
        <ul aria-label="Légende des actions" className="flex flex-wrap gap-3 text-xs">
          {actions.map((action, i) => (
            <li key={action.child_id} className="flex items-center gap-1">
              <span
                className="inline-block size-3 rounded-sm"
                style={{ backgroundColor: colors[i] }}
              />
              {action.label}
            </li>
          ))}
        </ul>
      </div>
      <section aria-label="Détail de la main" className="md:w-72">
        <HandDetails actor={actor} actions={actions} hand={activeHand} />
      </section>
    </div>
  );
}
