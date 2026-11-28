import { POSITIONS, type Position } from "../api/client";

export interface ViewPickerProps {
  actor: Position;
  /** Whether BTN, SB, BB have folded; folded players have no range to show. */
  folded: readonly boolean[];
  /** Player whose range is shown, or `undefined` for the actor's strategy. */
  rangeOf: Position | undefined;
  onChange: (rangeOf: Position | undefined) => void;
}

/** Choice between the actor's strategy and the range of a player still in the hand (US2-3). */
export function ViewPicker({ actor, folded, rangeOf, onChange }: ViewPickerProps) {
  const players = POSITIONS.filter((_, p) => !folded[p]);
  const option = (label: string, value: Position | undefined) => {
    const pressed = rangeOf === value;
    return (
      <button
        key={label}
        type="button"
        aria-pressed={pressed}
        onClick={() => onChange(value)}
        className={`rounded px-3 py-1 ${
          pressed ? "bg-slate-200 text-slate-900" : "bg-slate-800 hover:bg-slate-700"
        }`}
      >
        {label}
      </button>
    );
  };
  return (
    <fieldset className="flex flex-wrap items-center gap-2 text-sm">
      <legend className="sr-only">Affichage de la grille</legend>
      {option(`Stratégie ${actor}`, undefined)}
      {players.map((player) => option(`Range ${player}`, player))}
    </fieldset>
  );
}
