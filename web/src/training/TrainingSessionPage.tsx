import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { type AnswerResult, ApiError, apiSend, type TrainingSession } from "../api/client";
import { handSpotPath, TRAINING_PATH, trainingSummaryPath } from "../paths";
import { markTrainingSpotStart, useTrainingSpotTiming } from "../perf";
import { AnswerFeedback } from "./AnswerFeedback";
import { answersPath, sessionQuery, spotQuery } from "./queries";
import { SpotCard } from "./SpotCard";

interface SessionRunnerProps {
  sessionId: string;
  count: number;
  /** Answers already given when the page opened: the first spot to show. */
  answered: number;
}

/**
 * Question, answer, feedback, next question. The next spot is prefetched as soon as the
 * answer comes back, so that "next spot" shows it without waiting for the network (SC-008).
 */
function SessionRunner({ sessionId, count, answered }: SessionRunnerProps) {
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(answered);
  const spot = useQuery(spotQuery(sessionId, index));
  useTrainingSpotTiming(`${sessionId} #${index + 1}`, spot.isSuccess);
  const answer = useMutation({
    mutationFn: (label: string) =>
      apiSend<AnswerResult>("POST", answersPath(sessionId), { action: label }),
    onSuccess: (result) => {
      queryClient.setQueryData<TrainingSession>(sessionQuery(sessionId).queryKey, (old) =>
        old ? { ...old, answered: result.answered, finished: result.finished } : old,
      );
      if (!result.finished) void queryClient.prefetchQuery(spotQuery(sessionId, result.answered));
    },
  });
  const result = answer.data?.spot.index === index ? answer.data : undefined;
  const pending = answer.isPending ? answer.variables : undefined;

  if (spot.isError) {
    if (spot.error instanceof ApiError && spot.error.status === 409) {
      return <Navigate to={trainingSummaryPath(sessionId)} replace />;
    }
    return (
      <p role="alert" className="text-red-400">
        Impossible de charger le spot : {spot.error.message}
      </p>
    );
  }
  if (spot.isPending) return <p className="text-slate-400">Chargement du spot…</p>;

  return (
    <div className="space-y-4">
      <SpotCard
        spot={spot.data}
        count={count}
        chosen={result?.action ?? pending}
        onChoose={result || answer.isPending ? undefined : (label) => answer.mutate(label)}
      />
      {answer.isError && (
        <p role="alert" className="text-red-400">
          Réponse refusée : {answer.error.message}
        </p>
      )}
      {result && (
        <div className="space-y-4">
          <AnswerFeedback answer={result} />
          <div className="flex flex-wrap items-center gap-4">
            {result.finished ? (
              <Link
                to={trainingSummaryPath(sessionId)}
                className="rounded bg-violet-600 px-4 py-1.5 font-semibold hover:bg-violet-500"
              >
                Voir le bilan
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  markTrainingSpotStart();
                  setIndex(result.answered);
                }}
                className="rounded bg-violet-600 px-4 py-1.5 font-semibold hover:bg-violet-500"
              >
                Spot suivant
              </button>
            )}
            <Link
              to={handSpotPath(result.spot.fingerprint, result.spot.node_id, result.spot.hand)}
              className="text-sm underline"
            >
              Ouvrir ce spot dans la vue stratégie
            </Link>
          </div>
        </div>
      )}
      <Link to={trainingSummaryPath(sessionId)} className="block text-sm text-slate-400 underline">
        Arrêter et voir le bilan
      </Link>
    </div>
  );
}

/**
 * A training session (US4-2, US4-3), resumed at its current spot: the session lives in the
 * API (D-021), so reloading the page loses nothing. A finished session opens its summary.
 */
export function TrainingSessionPage() {
  const { sessionId = "" } = useParams();
  const session = useQuery({ ...sessionQuery(sessionId), refetchOnWindowFocus: false });

  if (session.isError) {
    return (
      <div role="alert" className="space-y-1 text-red-400">
        <p>
          {session.error instanceof ApiError && session.error.status === 404
            ? "Session d’entraînement introuvable."
            : `Impossible de charger la session : ${session.error.message}`}
        </p>
        <Link to={TRAINING_PATH} className="underline">
          Lancer une nouvelle session
        </Link>
      </div>
    );
  }
  // Wait for fresh state: the first spot shown must be the server's current one.
  if (!session.isFetchedAfterMount || !session.data) {
    return <p className="text-slate-400">Chargement de la session…</p>;
  }
  return (
    <SessionStart
      sessionId={sessionId}
      count={session.data.count}
      answered={session.data.answered}
      finished={session.data.finished}
    />
  );
}

/**
 * Freeze the state read when the page opened: later updates of the cached session (after
 * each answer) must not leave the feedback of the last spot for the summary.
 */
function SessionStart({ finished, ...props }: SessionRunnerProps & { finished: boolean }) {
  const [startedFinished] = useState(finished);
  if (startedFinished) return <Navigate to={trainingSummaryPath(props.sessionId)} replace />;
  return <SessionRunner key={props.sessionId} {...props} />;
}
