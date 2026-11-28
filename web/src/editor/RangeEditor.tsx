import { useMutation } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";
import { apiGet, type DecisionNode, type Hand, type TopRange } from "../api/client";
import { actionColors } from "../components/actionColors";
import { formatFrequency } from "../components/format";
import { HandGrid } from "../components/HandGrid";
import {
  clearRow,
  invalidHands,
  invertRow,
  paint,
  type Strategy,
  setRow,
  withRest,
} from "./strategy";

const BRUSH_PRESETS = [0, 25, 50, 75, 100];

export interface RangeEditorProps {
  node: DecisionNode;
  strategy: Strategy;
  /** Action receiving what the others leave of each hand, or `null`. */
  rest: number | null;
  onChange: (strategy: Strategy, rest: number | null) => void;
  /** Hands the API refused on save, outlined with the hands found invalid here. */
  rejected?: readonly string[] | undefined;
}

/** The node's equilibrium strategy, rows by action (initial state of the editor). */
export function equilibrium(node: DecisionNode): Strategy {
  return node.actions.map((_, a) => node.hands.map((hand) => hand.strategy[a] ?? 0));
}

/** Default rest action: fold when available, else the first action. */
export function defaultRest(node: DecisionNode): number {
  const fold = node.actions.findIndex((action) => action.kind === "F");
  return Math.max(fold, 0);
}

/**
 * Range editor of one node (FR-023): edit one action at a time with a frequency brush
 * (click or drag), "top X %", clear and invert; a rest action takes what is left.
 */
export function RangeEditor({ node, strategy, rest, onChange, rejected }: RangeEditorProps) {
  const { actions } = node;
  const colors = actionColors(actions);
  const firstEditable = rest === 0 && actions.length > 1 ? 1 : 0;
  const [selected, setSelected] = useState(firstEditable);
  const action = selected === rest ? firstEditable : selected;
  const [brush, setBrush] = useState(100);
  const [topPercent, setTopPercent] = useState("20");
  const [hovered, setHovered] = useState<Hand | null>(null);
  const restId = useId();
  const brushId = useId();
  const topId = useId();
  const label = actions[action]?.label ?? "";

  const top = useMutation({
    mutationFn: (percent: number) =>
      apiGet<TopRange>(`/ranges/top?percent=${encodeURIComponent(percent)}`),
    onSuccess: (range) => {
      if (range.hands.some((hand, h) => hand.hand !== node.hands[h]?.hand)) {
        throw new Error("hand order of the API changed");
      }
      onChange(
        setRow(
          strategy,
          action,
          range.hands.map((hand) => hand.frequency),
          rest,
        ),
        rest,
      );
    },
  });

  const invalid = useMemo(() => invalidHands(strategy), [strategy]);
  const flagged = useMemo(
    () => new Set([...invalid.map((h) => node.hands[h]?.hand ?? ""), ...(rejected ?? [])]),
    [invalid, node.hands, rejected],
  );
  const shownHands = useMemo<Hand[]>(
    () =>
      node.hands.map((hand, h) => ({
        ...hand,
        strategy: strategy.map((row) => row[h] ?? 0),
        reach: [1, 1, 1],
      })),
    [node.hands, strategy],
  );

  const hoveredHand = hovered ? shownHands.find((hand) => hand.hand === hovered.hand) : undefined;

  function applyTop() {
    const percent = Number(topPercent.replace(",", "."));
    if (Number.isFinite(percent) && percent >= 0 && percent <= 100) top.mutate(percent);
  }

  const button = "rounded bg-slate-800 px-3 py-1 hover:bg-slate-700 disabled:opacity-40";

  return (
    <section aria-label="Éditeur de range" className="space-y-4 text-sm">
      <div className="flex flex-wrap items-end gap-4">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1 text-slate-400">Action éditée</legend>
          {actions.map((a, i) => (
            <button
              key={a.child_id}
              type="button"
              aria-pressed={i === action}
              disabled={i === rest}
              onClick={() => setSelected(i)}
              className={`flex items-center gap-1 rounded px-3 py-1 disabled:opacity-50 ${
                i === action ? "bg-slate-200 text-slate-900" : "bg-slate-800 hover:bg-slate-700"
              }`}
            >
              <span
                className="inline-block size-3 rounded-sm"
                style={{ backgroundColor: colors[i] }}
              />
              {a.label}
              {i === rest ? " (reste)" : ""}
            </button>
          ))}
        </fieldset>
        <div className="flex flex-col gap-1">
          <label htmlFor={restId} className="text-slate-400">
            Le reste va à
          </label>
          <select
            id={restId}
            value={rest ?? ""}
            onChange={(event) => {
              const value = event.target.value === "" ? null : Number(event.target.value);
              onChange(withRest(strategy, value), value);
            }}
            className="rounded bg-slate-800 px-2 py-1"
          >
            {actions.map((a, i) => (
              <option key={a.child_id} value={i}>
                {a.label}
              </option>
            ))}
            <option value="">Aucune action (compléter main par main)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-6">
        <div className="flex flex-col gap-1">
          <label htmlFor={brushId} className="text-slate-400">
            Pinceau : {label} à {brush} %
          </label>
          <div className="flex items-center gap-2">
            <input
              id={brushId}
              type="range"
              min={0}
              max={100}
              step={5}
              value={brush}
              onChange={(event) => setBrush(Number(event.target.value))}
            />
            {BRUSH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={brush === preset}
                onClick={() => setBrush(preset)}
                className={`rounded px-2 py-0.5 ${
                  brush === preset ? "bg-slate-200 text-slate-900" : "bg-slate-800"
                }`}
              >
                {preset} %
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            applyTop();
          }}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor={topId} className="text-slate-400">
              Top (% des mains)
            </label>
            <input
              id={topId}
              type="number"
              min={0}
              max={100}
              step="any"
              value={topPercent}
              onChange={(event) => setTopPercent(event.target.value)}
              className="w-20 rounded bg-slate-800 px-2 py-1"
            />
          </div>
          <button type="submit" disabled={top.isPending} className={button}>
            {label} = top {topPercent} %
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={button}
            onClick={() => onChange(clearRow(strategy, action, rest), rest)}
          >
            Effacer {label}
          </button>
          <button
            type="button"
            className={button}
            onClick={() => onChange(invertRow(strategy, action, rest), rest)}
          >
            Inverser {label}
          </button>
          <button
            type="button"
            className={button}
            onClick={() => onChange(withRest(equilibrium(node), rest), rest)}
          >
            Repartir de l’équilibre
          </button>
          <button
            type="button"
            className={button}
            disabled={rest === null}
            onClick={() =>
              onChange(
                withRest(
                  strategy.map((row) => row.map(() => 0)),
                  rest,
                ),
                rest,
              )
            }
          >
            Tout au reste
          </button>
        </div>
      </div>
      {top.isError && (
        <p role="alert" className="text-red-400">
          Top impossible : {top.error.message}
        </p>
      )}

      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex-1 space-y-2">
          <HandGrid
            actor={node.actor}
            actions={actions}
            hands={shownHands}
            onActiveHandChange={setHovered}
            onPaint={(hand) =>
              onChange(
                paint(
                  strategy,
                  action,
                  [node.hands.findIndex((h) => h.hand === hand.hand)],
                  brush / 100,
                  rest,
                ),
                rest,
              )
            }
            flagged={flagged}
          />
        </div>
        <section aria-label="Main survolée" className="md:w-64">
          {hoveredHand ? (
            <div className="space-y-1">
              <h3 className="text-lg font-bold">{hoveredHand.hand}</h3>
              <ul>
                {actions.map((a, i) => (
                  <li key={a.child_id} className="flex justify-between">
                    <span>{a.label}</span>
                    <span>{formatFrequency(hoveredHand.strategy[i] ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-slate-400">
              Cliquez ou glissez sur la grille pour peindre {label} à {brush} %.
            </p>
          )}
        </section>
      </div>

      {flagged.size > 0 && (
        <p role="alert" className="text-red-400">
          {flagged.size === 1 ? "1 main ne totalise" : `${flagged.size} mains ne totalisent`} pas
          100 % : {[...flagged].join(", ")}.
        </p>
      )}
    </section>
  );
}
