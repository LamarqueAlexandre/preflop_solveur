import { useEffect, useRef } from "react";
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
  /** Show this player's range (US2-3) instead of the actor's strategy. */
  rangeOf?: Position | undefined;
  /** Range editor: called for each hand clicked, dragged over or activated by keyboard. */
  onPaint?: ((hand: Hand) => void) | undefined;
  /** Hands to outline as invalid (range editor). */
  flagged?: ReadonlySet<string> | undefined;
  /** Hand class to outline, e.g. a training error (US4-4). */
  highlighted?: string | undefined;
}

/** Colour of a range shown alone (no strategy). */
export const RANGE_COLOR = "#a78bfa";

/** Reach of a hand for any player: the share of its combos that get to this node. */
export function playerReach(hand: Hand, player: Position): number {
  return hand.reach[POSITIONS.indexOf(player)] ?? 0;
}

/** Actor's reach of a hand, i.e. the share of its combos that get to this node. */
export function actorReach(hand: Hand, actor: Position): number {
  return playerReach(hand, actor);
}

/**
 * 13x13 hand grid; each cell shows the actor's action mix as a stacked bar whose height is
 * the actor's reach of the hand (FR-019). With `rangeOf`, a single bar as high as that
 * player's reach (US2-3).
 */
export function HandGrid({
  actor,
  actions,
  hands,
  onActiveHandChange,
  rangeOf,
  onPaint,
  flagged,
  highlighted,
}: HandGridProps) {
  const colors = actionColors(actions);
  const painting = useRef(false);
  useEffect(() => {
    const stop = () => {
      painting.current = false;
    };
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, []);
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
                    segments={rangeOf ? RANGE_SEGMENT : strategySegments(hand, actions, colors)}
                    reach={playerReach(hand, rangeOf ?? actor)}
                    onActivate={() => {
                      onActiveHandChange?.(hand);
                      if (painting.current) onPaint?.(hand);
                    }}
                    onDeactivate={() => onActiveHandChange?.(null)}
                    onPaintStart={
                      onPaint
                        ? () => {
                            painting.current = true;
                            onPaint(hand);
                          }
                        : undefined
                    }
                    onKeyboardPaint={onPaint ? () => onPaint(hand) : undefined}
                    flagged={flagged?.has(hand.hand) ?? false}
                    highlighted={hand.hand === highlighted}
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

interface Segment {
  key: string;
  testId: string;
  width: number;
  color: string;
}

const RANGE_SEGMENT: readonly Segment[] = [
  { key: "range", testId: "segment-range", width: 1, color: RANGE_COLOR },
];

/** One segment per action the hand plays, as wide as its frequency. */
function strategySegments(
  hand: Hand,
  actions: readonly NodeAction[],
  colors: readonly string[],
): Segment[] {
  return actions.flatMap((action, i) => {
    const frequency = hand.strategy[i] ?? 0;
    return frequency > 0
      ? [
          {
            key: action.child_id,
            testId: `segment-${action.label}`,
            width: frequency,
            color: colors[i] ?? "",
          },
        ]
      : [];
  });
}

interface HandCellProps {
  hand: Hand;
  segments: readonly Segment[];
  reach: number;
  onActivate: () => void;
  onDeactivate: () => void;
  onPaintStart?: (() => void) | undefined;
  onKeyboardPaint?: (() => void) | undefined;
  flagged: boolean;
  highlighted: boolean;
}

function HandCell({
  hand,
  segments,
  reach,
  onActivate,
  onDeactivate,
  onPaintStart,
  onKeyboardPaint,
  flagged,
  highlighted,
}: HandCellProps) {
  const inRange = reach > 0;
  return (
    <button
      type="button"
      aria-label={hand.hand}
      data-out-of-range={inRange ? undefined : "true"}
      data-invalid={flagged ? "true" : undefined}
      data-highlighted={highlighted ? "true" : undefined}
      className={`relative block aspect-square w-full overflow-hidden text-left focus:outline-2 focus:outline-white ${
        inRange ? "bg-slate-700" : "bg-slate-800"
      } ${flagged ? "ring-2 ring-red-500 ring-inset" : ""} ${
        highlighted ? "ring-2 ring-white ring-inset" : ""
      }`}
      onMouseDown={
        onPaintStart
          ? (event) => {
              event.preventDefault();
              onPaintStart();
            }
          : undefined
      }
      onClick={
        onKeyboardPaint
          ? (event) => {
              // A mouse click was already painted on mouse down; detail 0 means keyboard.
              if (event.detail === 0) onKeyboardPaint();
            }
          : undefined
      }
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
          {segments.map((segment) => (
            <div
              key={segment.key}
              data-testid={segment.testId}
              style={{ width: `${segment.width * 100}%`, backgroundColor: segment.color }}
            />
          ))}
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
