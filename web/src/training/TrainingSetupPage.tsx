import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import {
  apiSend,
  POSITIONS,
  type Position,
  type SpotType,
  type TrainingSession,
  type TrainingSessionInput,
} from "../api/client";
import { trainingSessionPath } from "../paths";
import { SPOT_TYPE_TEXT, SPOT_TYPES } from "./labels";
import { sessionsPath } from "./queries";

const DEFAULT_COUNT = 20;

/** Toggle `value` in a set, as a new set. */
function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

/** A depth field: empty means no bound. */
function depthOrNull(value: string): number | null {
  const parsed = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

interface ChipProps {
  checked: boolean;
  onChange: () => void;
  children: string;
}

function Chip({ checked, onChange, children }: ChipProps) {
  return (
    <label
      className={`cursor-pointer rounded px-3 py-1 has-focus-visible:outline-2 has-focus-visible:outline-white ${
        checked ? "bg-slate-200 text-slate-900" : "bg-slate-800"
      }`}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      {children}
    </label>
  );
}

/**
 * Filters of a new training session (US4-1): hero positions, spot types, depth range and
 * number of spots. The spots are drawn by the engine when the session is created (D-021).
 */
export function TrainingSetupPage() {
  const navigate = useNavigate();
  const [positions, setPositions] = useState<ReadonlySet<Position>>(new Set());
  const [types, setTypes] = useState<ReadonlySet<SpotType>>(new Set());
  const [minStack, setMinStack] = useState("");
  const [maxStack, setMaxStack] = useState("");
  const [count, setCount] = useState(String(DEFAULT_COUNT));
  const create = useMutation({
    mutationFn: (request: TrainingSessionInput) =>
      apiSend<TrainingSession>("POST", sessionsPath, request),
    onSuccess: (session) => navigate(trainingSessionPath(session.id)),
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Entraînement</h2>
      <p className="text-sm text-slate-400">
        Des spots sont tirés de la bibliothèque. Pour chacun, choisissez une action : elle est notée
        par sa perte d’EV par rapport à la meilleure action.
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate({
            positions: POSITIONS.filter((p) => positions.has(p)),
            types: SPOT_TYPES.filter((t) => types.has(t)),
            min_stack: depthOrNull(minStack),
            max_stack: depthOrNull(maxStack),
            count: Number.parseInt(count, 10) || DEFAULT_COUNT,
          });
        }}
      >
        <fieldset className="flex flex-wrap items-center gap-2 text-sm">
          <legend className="mb-1 font-semibold">Positions du héros</legend>
          {POSITIONS.map((position) => (
            <Chip
              key={position}
              checked={positions.has(position)}
              onChange={() => setPositions(toggled(positions, position))}
            >
              {position}
            </Chip>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2 text-sm">
          <legend className="mb-1 font-semibold">Types de spot</legend>
          {SPOT_TYPES.map((type) => (
            <Chip
              key={type}
              checked={types.has(type)}
              onChange={() => setTypes(toggled(types, type))}
            >
              {SPOT_TYPE_TEXT[type]}
            </Chip>
          ))}
        </fieldset>
        <p className="text-xs text-slate-400">Aucune case cochée : toutes sont retenues.</p>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex flex-col gap-1">
            Profondeur minimale (bb)
            <input
              type="number"
              min={0}
              step={0.5}
              value={minStack}
              onChange={(event) => setMinStack(event.target.value)}
              className="w-32 rounded bg-slate-800 px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            Profondeur maximale (bb)
            <input
              type="number"
              min={0}
              step={0.5}
              value={maxStack}
              onChange={(event) => setMaxStack(event.target.value)}
              className="w-32 rounded bg-slate-800 px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            Nombre de spots
            <input
              type="number"
              min={1}
              max={100}
              required
              value={count}
              onChange={(event) => setCount(event.target.value)}
              className="w-32 rounded bg-slate-800 px-2 py-1"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={create.isPending}
          className="rounded bg-violet-600 px-4 py-1.5 font-semibold hover:bg-violet-500 disabled:opacity-50"
        >
          {create.isPending ? "Tirage des spots…" : "Lancer la session"}
        </button>
        {create.isError && (
          <p role="alert" className="text-red-400">
            Session impossible : {create.error.message}
          </p>
        )}
      </form>
    </section>
  );
}
