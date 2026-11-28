import { useState } from "react";
import type { HandGain } from "../api/client";
import { formatGain } from "../components/format";
import { gainColor, gainScale } from "./comparison";

const SIZE = 13;

export interface GainGridProps {
  /** EV gained with each of the 169 hand classes, placed by `row`/`col`. */
  hands: readonly HandGain[];
}

/**
 * 13x13 grid of the EV gained by the best response with each hand dealt (FR-024, global
 * level): neutral when nothing changes, greener as the gain grows; the hovered hand beside.
 */
export function GainGrid({ hands }: GainGridProps) {
  const [active, setActive] = useState<HandGain | null>(null);
  const scale = gainScale(hands);
  const cells: (HandGain | undefined)[][] = Array.from({ length: SIZE }, () =>
    Array<HandGain | undefined>(SIZE).fill(undefined),
  );
  for (const hand of hands) {
    const row = cells[hand.row];
    if (row) row[hand.col] = hand;
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="flex-1 space-y-2">
        <table
          aria-label="EV gagnée par main"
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
                      <button
                        type="button"
                        aria-label={hand.hand}
                        data-gain={hand.gain ?? undefined}
                        className="block aspect-square w-full px-0.5 text-left text-[0.6rem] font-semibold text-white focus:outline-2 focus:outline-white sm:text-xs"
                        style={{
                          backgroundColor:
                            hand.gain === null ? "rgb(30, 41, 59)" : gainColor(hand.gain, scale),
                        }}
                        onMouseEnter={() => setActive(hand)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(hand)}
                        onBlur={() => setActive(null)}
                      >
                        {hand.hand}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-slate-400">
          Couleur : EV gagnée quand on reçoit la main, du neutre (aucun gain) au vert (jusqu’à{" "}
          {formatGain(scale)}).
        </p>
      </div>
      <section aria-label="Gain de la main" className="text-sm md:w-72">
        {active ? (
          <div className="space-y-2">
            <div className="flex items-baseline gap-3">
              <h3 className="text-lg font-bold">{active.hand}</h3>
              <span className="text-slate-400">{active.combos} combos</span>
            </div>
            <p>
              EV gagnée avec cette main : <strong>{formatGain(active.gain)}</strong>
            </p>
          </div>
        ) : (
          <p className="text-slate-400">Survolez une main pour voir son gain.</p>
        )}
      </section>
    </div>
  );
}
