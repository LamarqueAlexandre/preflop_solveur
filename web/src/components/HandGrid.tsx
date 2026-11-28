import type { Hand, NodeAction, Position } from "../api/client";
import { POSITIONS } from "../api/client";
import { actionColors } from "./actionColors";

const SIZE = 13;

export interface HandGridProps {
  actor: Position;
  actions: readonly NodeAction[];
  /** The 169 hands of the node, placed by their `row`/`col` (any order). */
  hands: readonly Hand[];
  /** Called with the hand under the pointer or keyboard focus, `null` when it leaves. */
  onActiveHandChange?: (hand: Hand | null) => void;
}

/** Actor's reach of a hand, i.e. the share of its combos that get to this node. */
export function actorReach(hand: Hand, actor: Position): number {
  return hand.reach[POSITIONS.indexOf(actor)] ?? 0;
}

/**
 * 13x13 hand grid; each cell shows the actor's action mix as a stacked bar whose height is
 * the actor's reach of the hand (FR-019).
 */
export function HandGrid({ actor, actions, hands, onActiveHandChange }: HandGridProps) {
  const colors = actionColors(actions);
  const cells: (Hand | undefined)[][] = Array.from({ length: SIZE }, () =>
    Array<Hand | undefined>(SIZE).fill(undefined),
  );
  for (const hand of hands) {
    const row = cells[hand.row];
    if (row) row[hand.col] = hand;
  }

  return (
    <table
      aria-label="Stratégie par main"
      className="w-full max-w-xl table-fixed border-separate border-spacing-px bg-slate-900"
    >
      <tbody>
        {cells.map((row, rowIndex) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the 13 rows are fixed.
          <tr key={rowIndex} aria-rowindex={rowIndex + 1}>
            {row.map((hand, colIndex) => (
              <td
                // biome-ignore lint/suspicious/noArrayIndexKey: the 13 columns are fixed.
                key={colIndex}
                aria-colindex={colIndex + 1}
                className="p-0"
              >
                {hand && (
                  <HandCell
                    hand={hand}
                    actions={actions}
                    colors={colors}
                    reach={actorReach(hand, actor)}
                    onActivate={() => onActiveHandChange?.(hand)}
                    onDeactivate={() => onActiveHandChange?.(null)}
                  />
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface HandCellProps {
  hand: Hand;
  actions: readonly NodeAction[];
  colors: readonly string[];
  reach: number;
  onActivate: () => void;
  onDeactivate: () => void;
}

function HandCell({ hand, actions, colors, reach, onActivate, onDeactivate }: HandCellProps) {
  const inRange = reach > 0;
  return (
    <button
      type="button"
      aria-label={hand.hand}
      data-out-of-range={inRange ? undefined : "true"}
      className={`relative block aspect-square w-full overflow-hidden text-left focus:outline-2 focus:outline-white ${
        inRange ? "bg-slate-700" : "bg-slate-800"
      }`}
      onMouseEnter={onActivate}
      onMouseLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
    >
      {inRange && (
        <div
          data-testid="bar"
          className="absolute inset-x-0 bottom-0 flex"
          style={{ height: `${reach * 100}%` }}
        >
          {actions.map((action, i) => {
            const frequency = hand.strategy[i] ?? 0;
            return frequency > 0 ? (
              <div
                key={action.child_id}
                data-testid={`segment-${action.label}`}
                style={{ width: `${frequency * 100}%`, backgroundColor: colors[i] }}
              />
            ) : null;
          })}
        </div>
      )}
      <span
        className={`relative px-0.5 text-[0.6rem] font-semibold sm:text-xs ${
          inRange ? "text-white drop-shadow" : "text-slate-500"
        }`}
      >
        {hand.hand}
      </span>
    </button>
  );
}
