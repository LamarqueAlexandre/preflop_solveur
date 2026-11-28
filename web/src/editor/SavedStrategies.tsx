import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import {
  ApiError,
  apiGet,
  apiSend,
  type DecisionNode,
  invalidHands,
  type VillainStrategy,
  type VillainStrategyInput,
  type VillainStrategySummary,
} from "../api/client";
import { reorderRows, type Strategy, sameActions } from "./strategy";

/** Query of the saved villain strategies (`GET /villain-strategies`, without frequencies). */
export const villainStrategiesQuery = {
  queryKey: ["villain-strategies"],
  queryFn: () => apiGet<VillainStrategySummary[]>("/villain-strategies"),
} as const;

/** The strategy being edited comes from this saved one (update instead of create). */
export interface LoadedStrategy {
  id: string;
  name: string;
  description: string;
}

function labels(node: DecisionNode): string[] {
  return node.actions.map((action) => action.label);
}

export interface SavedStrategyListProps {
  node: DecisionNode;
  onLoad: (strategy: Strategy, loaded: LoadedStrategy) => void;
}

/**
 * Saved strategies that apply to the node, i.e. with the same action labels (D-020):
 * load one into the editor, or delete it.
 */
export function SavedStrategyList({ node, onLoad }: SavedStrategyListProps) {
  const client = useQueryClient();
  const saved = useQuery(villainStrategiesQuery);
  const [confirming, setConfirming] = useState<string | null>(null);
  const load = useMutation({
    mutationFn: (id: string) => apiGet<VillainStrategy>(`/villain-strategies/${id}`),
    onSuccess: (strategy) => {
      const rows = reorderRows(strategy.actions, strategy.frequencies, labels(node));
      if (!rows) throw new Error("its actions do not match this node");
      onLoad(rows, { id: strategy.id, name: strategy.name, description: strategy.description });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiSend<undefined>("DELETE", `/villain-strategies/${id}`),
    onSuccess: () => {
      setConfirming(null);
      return client.invalidateQueries({ queryKey: villainStrategiesQuery.queryKey });
    },
  });

  if (saved.isPending) return <p className="text-slate-400">Chargement des stratégies…</p>;
  if (saved.isError) {
    return (
      <p role="alert" className="text-red-400">
        Stratégies enregistrées indisponibles : {saved.error.message}
      </p>
    );
  }
  const compatible = saved.data.filter((s) => sameActions(s.actions, labels(node)));
  const others = saved.data.length - compatible.length;

  return (
    <section aria-label="Stratégies enregistrées" className="space-y-2 text-sm">
      <h3 className="font-semibold">Stratégies enregistrées pour ces actions</h3>
      {compatible.length === 0 ? (
        <p className="text-slate-400">Aucune stratégie enregistrée avec les actions de ce nœud.</p>
      ) : (
        <ul className="space-y-1">
          {compatible.map((strategy) => (
            <li
              key={strategy.id}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 py-1"
            >
              <span>
                <span className="font-semibold">{strategy.name}</span>{" "}
                <span className="text-slate-400">
                  ({strategy.actor}){strategy.description ? ` — ${strategy.description}` : ""}
                </span>
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => load.mutate(strategy.id)}
                  className="rounded bg-slate-800 px-2 py-0.5 hover:bg-slate-700"
                >
                  Charger {strategy.name}
                </button>
                {confirming === strategy.id ? (
                  <button
                    type="button"
                    onClick={() => remove.mutate(strategy.id)}
                    className="rounded bg-red-800 px-2 py-0.5 hover:bg-red-700"
                  >
                    Confirmer la suppression de {strategy.name}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirming(strategy.id)}
                    className="rounded bg-slate-800 px-2 py-0.5 hover:bg-slate-700"
                  >
                    Supprimer {strategy.name}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {others > 0 && (
        <p className="text-xs text-slate-500">
          {others === 1
            ? "1 autre stratégie enregistrée a d’autres actions"
            : `${others} autres stratégies enregistrées ont d’autres actions`}{" "}
          et ne s’applique pas ici.
        </p>
      )}
      {(load.isError || remove.isError) && (
        <p role="alert" className="text-red-400">
          {load.isError ? `Chargement impossible : ${load.error.message}` : ""}
          {remove.isError ? `Suppression impossible : ${remove.error.message}` : ""}
        </p>
      )}
    </section>
  );
}

export interface SaveStrategyFormProps {
  node: DecisionNode;
  strategy: Strategy;
  /** Whether the editor found invalid hands: saving is refused until they are fixed. */
  invalid: boolean;
  loaded: LoadedStrategy | null;
  onSaved: (loaded: LoadedStrategy) => void;
  /** Hands the API refused (422), to outline in the grid. */
  onRejected: (hands: string[]) => void;
}

/** Save the edited strategy under a name (FR-017), or update the loaded one. */
export function SaveStrategyForm({
  node,
  strategy,
  invalid,
  loaded,
  onSaved,
  onRejected,
}: SaveStrategyFormProps) {
  const client = useQueryClient();
  const nameId = useId();
  const descriptionId = useId();
  const [name, setName] = useState(loaded?.name ?? "");
  const [description, setDescription] = useState(loaded?.description ?? "");
  const save = useMutation({
    mutationFn: (target: LoadedStrategy | null) => {
      const body: VillainStrategyInput = {
        name,
        description,
        actor: node.actor,
        actions: labels(node),
        frequencies: strategy.map((row) => [...row]),
        fingerprint: node.fingerprint,
        node_id: node.node_id,
      };
      return target
        ? apiSend<VillainStrategy>("PUT", `/villain-strategies/${target.id}`, body)
        : apiSend<VillainStrategy>("POST", "/villain-strategies", body);
    },
    onSuccess: (saved) => {
      onRejected([]);
      onSaved({ id: saved.id, name: saved.name, description: saved.description });
      return client.invalidateQueries({ queryKey: villainStrategiesQuery.queryKey });
    },
    onError: (error) => onRejected(invalidHands(error)),
  });

  const blocked = invalid || name.trim() === "" || save.isPending;
  const button = "rounded bg-slate-700 px-3 py-1 hover:bg-slate-600 disabled:opacity-40";
  let error: string | null = null;
  if (save.isError) {
    error =
      save.error instanceof ApiError && save.error.status === 409
        ? `Le nom « ${name.trim()} » est déjà pris.`
        : `Enregistrement impossible : ${save.error.message}`;
  }

  return (
    <form
      aria-label="Enregistrer la stratégie"
      className="space-y-2 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        if (!blocked) save.mutate(null);
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={nameId} className="text-slate-400">
            Nom
          </label>
          <input
            id={nameId}
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            className="w-56 rounded bg-slate-800 px-2 py-1"
          />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor={descriptionId} className="text-slate-400">
            Description
          </label>
          <input
            id={descriptionId}
            value={description}
            maxLength={1000}
            onChange={(event) => setDescription(event.target.value)}
            className="rounded bg-slate-800 px-2 py-1"
          />
        </div>
        <button type="submit" disabled={blocked} className={button}>
          Enregistrer comme nouvelle stratégie
        </button>
        {loaded && (
          <button
            type="button"
            disabled={blocked}
            onClick={() => save.mutate(loaded)}
            className={button}
          >
            Mettre à jour « {loaded.name} »
          </button>
        )}
      </div>
      {invalid && (
        <p className="text-amber-400">
          Enregistrement impossible tant que des mains ne totalisent pas 100 %.
        </p>
      )}
      {save.isSuccess && (
        <p role="status" className="text-green-400">
          Stratégie « {save.data.name} » enregistrée.
        </p>
      )}
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
