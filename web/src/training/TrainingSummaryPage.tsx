import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { type Answer, ApiError, type TrainingSummary } from "../api/client";
import { EV_DISCLAIMER } from "../components/disclaimers";
import { formatBb, formatFrequency, formatLoss } from "../components/format";
import { handSpotPath, TRAINING_PATH, trainingSessionPath } from "../paths";
import { actionText } from "./AnswerFeedback";
import { cardsText } from "./cards";
import { GRADE_CLASS, GRADE_TEXT } from "./labels";
import { summaryQuery } from "./queries";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-slate-900 p-3">
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-xl font-semibold">{value}</dd>
    </div>
  );
}

/** One error of the session, linked to its node with the hand highlighted (US4-4). */
function ErrorRow({ error }: { error: Answer }) {
  const { spot } = error;
  return (
    <tr className="border-t border-slate-800">
      <td className="py-1">{spot.index + 1}</td>
      <td>{formatBb(spot.stack)}</td>
      <td>{spot.hero}</td>
      <td className="text-slate-400">
        {spot.history.map((action) => `${action.actor} ${action.text}`).join(", ") || "—"}
      </td>
      <td>{spot.cards ? cardsText(spot.cards) : spot.hand}</td>
      <td>{actionText(error, error.action)}</td>
      <td>{actionText(error, error.best_action)}</td>
      <td>{formatLoss(error.ev_loss)}</td>
      <td>
        <span className={`rounded px-1.5 text-xs ${GRADE_CLASS[error.grade]}`}>
          {GRADE_TEXT[error.grade]}
        </span>
      </td>
      <td>
        <Link
          to={handSpotPath(spot.fingerprint, spot.node_id, spot.hand)}
          className="underline"
          aria-label={`Ouvrir le spot ${spot.index + 1} dans la vue stratégie`}
        >
          Ouvrir
        </Link>
      </td>
    </tr>
  );
}

function SummaryView({ sessionId, summary }: { sessionId: string; summary: TrainingSummary }) {
  const unfinished = summary.answered < summary.count;
  return (
    <div className="space-y-4">
      {unfinished && (
        <p className="text-sm text-slate-400">
          Session en cours : {summary.answered} spots joués sur {summary.count}.{" "}
          <Link to={trainingSessionPath(sessionId)} className="underline">
            Reprendre la session
          </Link>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Score" value={formatFrequency(summary.score)} />
        <Stat
          label="Meilleure action / imprécision / erreur"
          value={`${summary.best} / ${summary.inaccuracies} / ${summary.mistakes}`}
        />
        <Stat label="Perte d’EV totale" value={formatLoss(summary.total_loss)} />
        <Stat label="Perte d’EV moyenne" value={formatLoss(summary.mean_loss)} />
      </dl>
      <p className="text-xs text-slate-500">
        Score : part des réponses notées « meilleure action ». {EV_DISCLAIMER}
      </p>
      <section className="space-y-2">
        <h3 className="font-semibold">Erreurs</h3>
        {summary.errors.length === 0 ? (
          <p className="text-sm text-slate-400">
            {summary.answered === 0 ? "Aucune réponse pour l’instant." : "Aucune erreur."}
          </p>
        ) : (
          <table aria-label="Erreurs de la session" className="w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="py-1 font-normal">Spot</th>
                <th className="font-normal">Profondeur</th>
                <th className="font-normal">Héros</th>
                <th className="font-normal">Actions précédentes</th>
                <th className="font-normal">Main</th>
                <th className="font-normal">Votre choix</th>
                <th className="font-normal">Meilleure action</th>
                <th className="font-normal">Perte</th>
                <th className="font-normal">Note</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {summary.errors.map((error) => (
                <ErrorRow key={error.spot.index} error={error} />
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

/** Summary of a training session (US4-4): score, EV loss, and each error to open. */
export function TrainingSummaryPage() {
  const { sessionId = "" } = useParams();
  const summary = useQuery(summaryQuery(sessionId));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Bilan de la session</h2>
        <Link to={TRAINING_PATH} className="text-sm underline">
          Nouvelle session
        </Link>
      </div>
      {summary.isPending && <p className="text-slate-400">Chargement du bilan…</p>}
      {summary.isError && (
        <p role="alert" className="text-red-400">
          {summary.error instanceof ApiError && summary.error.status === 404
            ? "Session d’entraînement introuvable."
            : `Impossible de charger le bilan : ${summary.error.message}`}
        </p>
      )}
      {summary.data && <SummaryView sessionId={sessionId} summary={summary.data} />}
    </section>
  );
}
