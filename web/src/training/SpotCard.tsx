import type { TrainingSpot } from "../api/client";
import { actionColors } from "../components/actionColors";
import { formatBb } from "../components/format";
import { parseCards } from "./cards";
import { SPOT_TYPE_TEXT } from "./labels";

export interface SpotCardProps {
  spot: TrainingSpot;
  /** Spots in the session, for the progress ("Spot 3/20"). */
  count: number;
  /** Called with the token of the action clicked; buttons are disabled without it. */
  onChoose?: ((label: string) => void) | undefined;
  /** Token of the action chosen, once answered. */
  chosen?: string | undefined;
}

/** Hero's cards, with the suit symbols; the class notation when no combo was dealt. */
function HeroHand({ spot }: { spot: TrainingSpot }) {
  if (!spot.cards) return <span className="text-3xl font-bold">{spot.hand}</span>;
  const cards = parseCards(spot.cards);
  return (
    <span className="flex items-baseline gap-3">
      <span
        role="img"
        aria-label={`Main : ${cards.map((c) => c.rank + c.symbol).join(" ")}`}
        className="flex gap-1"
      >
        {cards.map((card, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: two cards, fixed order.
            key={i}
            aria-hidden="true"
            className={`rounded bg-white px-2 py-1 text-3xl font-bold ${
              card.red ? "text-red-600" : "text-slate-900"
            }`}
          >
            {card.rank}
            {card.symbol}
          </span>
        ))}
      </span>
      <span className="text-slate-400">{spot.hand}</span>
    </span>
  );
}

/**
 * A training question (US4-2): progress, depth, hero, previous actions, hand, then one
 * button per action. Shows no part of the answer key.
 */
export function SpotCard({ spot, count, onChoose, chosen }: SpotCardProps) {
  const colors = actionColors(spot.actions);
  return (
    <section aria-label="Spot" className="space-y-4 rounded border border-slate-800 p-4">
      <p className="flex flex-wrap gap-x-4 text-sm text-slate-400">
        <span>
          Spot {spot.index + 1}/{count}
        </span>
        <span>{formatBb(spot.stack)}</span>
        <span>{SPOT_TYPE_TEXT[spot.spot_type]}</span>
      </p>
      <h2 className="text-xl font-semibold">Vous êtes {spot.hero}</h2>
      {spot.history.length === 0 ? (
        <p className="text-sm text-slate-400">Personne n’a encore agi.</p>
      ) : (
        <ol aria-label="Actions précédentes" className="flex flex-wrap gap-2 text-sm">
          {spot.history.map((action, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the history never reorders.
            <li key={i} className="rounded bg-slate-800 px-2 py-0.5">
              {action.actor} : {action.text}
            </li>
          ))}
        </ol>
      )}
      <HeroHand spot={spot} />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Votre action</legend>
        {spot.actions.map((action, i) => (
          <button
            key={action.label}
            type="button"
            disabled={!onChoose}
            aria-pressed={chosen === undefined ? undefined : chosen === action.label}
            onClick={() => onChoose?.(action.label)}
            className={`rounded border-l-4 bg-slate-800 px-4 py-2 font-semibold enabled:hover:bg-slate-700 disabled:cursor-default ${
              chosen === action.label ? "ring-2 ring-white" : ""
            } ${chosen !== undefined && chosen !== action.label ? "opacity-50" : ""}`}
            style={{ borderLeftColor: colors[i] }}
          >
            {action.text}
          </button>
        ))}
      </fieldset>
    </section>
  );
}
