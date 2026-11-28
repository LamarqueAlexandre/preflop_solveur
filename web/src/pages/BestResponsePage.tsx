import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { apiSend, type Job, type Position } from "../api/client";
import { bestResponseRequest, heroCandidates, removeLock, useLocks } from "../bestResponse/locks";
import { ActionPath } from "../components/ActionPath";
import { bestResponseResultPath, editorPath, spotPath } from "../paths";
import { markBestResponseStart } from "../perf";

/**
 * Set-up of a best response (US3-2): the villain locks of the solution, the hero, and the
 * launch of the job, whose page shows the comparison.
 */
export function BestResponsePage() {
  const { fingerprint = "" } = useParams();
  const navigate = useNavigate();
  const locks = useLocks(fingerprint);
  const list = Object.values(locks);
  const candidates = heroCandidates(locks);
  const [chosen, setChosen] = useState<Position | null>(null);
  const hero = chosen !== null && candidates.includes(chosen) ? chosen : (candidates[0] ?? null);
  const launch = useMutation({
    mutationFn: (selected: Position) => {
      markBestResponseStart();
      return apiSend<Job>(
        "POST",
        "/best-response",
        bestResponseRequest(fingerprint, selected, locks),
      );
    },
    onSuccess: (job) => navigate(bestResponseResultPath(job.id)),
  });

  return (
    <section className="space-y-4">
      <Link to={spotPath(fingerprint)} className="text-sm underline">
        ← Retour à la solution
      </Link>
      <h2 className="text-lg font-semibold">Meilleure réponse</h2>
      {list.length === 0 ? (
        <p className="text-slate-400">
          Aucun nœud verrouillé. Ouvrez un nœud d’un vilain, choisissez « Modifier la stratégie »,
          puis « Verrouiller ce nœud ».
        </p>
      ) : (
        <>
          <section aria-label="Nœuds verrouillés" className="space-y-2">
            <h3 className="font-semibold">Nœuds verrouillés</h3>
            <ul className="space-y-2">
              {list.map((lock) => (
                <li
                  key={lock.nodeId}
                  className="flex flex-wrap items-center gap-3 rounded bg-slate-900 p-2"
                >
                  <ActionPath fingerprint={fingerprint} history={lock.history} actor={lock.actor} />
                  <Link to={editorPath(fingerprint, lock.nodeId)} className="text-sm underline">
                    Modifier
                  </Link>
                  <button
                    type="button"
                    className="text-sm text-red-400 underline"
                    aria-label={`Retirer le verrou de ${lock.actor} au nœud ${lock.nodeId}`}
                    onClick={() => removeLock(fingerprint, lock.nodeId)}
                  >
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {hero === null ? (
            <p role="alert" className="text-red-400">
              Les trois joueurs sont verrouillés : il ne reste personne pour jouer le héros.
            </p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                launch.mutate(hero);
              }}
            >
              <fieldset className="flex flex-wrap items-center gap-2 text-sm">
                <legend className="mb-1 font-semibold">Héros</legend>
                {candidates.map((position) => (
                  <label
                    key={position}
                    className={`cursor-pointer rounded px-3 py-1 ${
                      hero === position ? "bg-slate-200 text-slate-900" : "bg-slate-800"
                    }`}
                  >
                    <input
                      type="radio"
                      name="hero"
                      className="sr-only"
                      checked={hero === position}
                      onChange={() => setChosen(position)}
                    />
                    {position}
                  </label>
                ))}
              </fieldset>
              <p className="text-xs text-slate-400">
                Un joueur verrouillé ne peut pas être le héros. Aux nœuds non verrouillés, les
                vilains gardent leur stratégie d’équilibre.
              </p>
              <button
                type="submit"
                disabled={launch.isPending}
                className="rounded bg-violet-600 px-4 py-1.5 font-semibold hover:bg-violet-500 disabled:opacity-50"
              >
                {launch.isPending ? "Envoi…" : `Calculer la meilleure réponse de ${hero}`}
              </button>
              {launch.isError && (
                <p role="alert" className="text-red-400">
                  Calcul refusé : {launch.error.message}
                </p>
              )}
            </form>
          )}
        </>
      )}
    </section>
  );
}
