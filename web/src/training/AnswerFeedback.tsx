import type { Answer } from "../api/client";
import { actionColors } from "../components/actionColors";
import { EV_DISCLAIMER } from "../components/disclaimers";
import { formatEv, formatFrequency, formatLoss } from "../components/format";
import { GRADE_CLASS, GRADE_TEXT } from "./labels";

/** Readable label of an action token of the spot (falls back to the token). */
export function actionText(answer: Answer, label: string): string {
  return answer.spot.actions.find((action) => action.label === label)?.text ?? label;
}

/**
 * Feedback on an answer (US4-2, US4-3): grade, EV loss, and the equilibrium strategy and EV
 * of each action for the hand, computed by the engine.
 */
export function AnswerFeedback({ answer }: { answer: Answer }) {
  const colors = actionColors(answer.spot.actions);
  return (
    <section aria-label="Correction" className="space-y-3">
      <p className="flex flex-wrap items-center gap-3">
        <span className={`rounded px-2 py-0.5 font-semibold ${GRADE_CLASS[answer.grade]}`}>
          {GRADE_TEXT[answer.grade]}
        </span>
        <span>Perte d’EV : {formatLoss(answer.ev_loss)}</span>
      </p>
      <p className="text-sm">
        Votre choix : <strong>{actionText(answer, answer.action)}</strong> (
        {formatFrequency(answer.frequency)} à l’équilibre). Meilleure action :{" "}
        <strong>{actionText(answer, answer.best_action)}</strong>.
      </p>
      <table aria-label="Stratégie d’équilibre de la main" className="w-full max-w-md text-sm">
        <thead className="text-left text-slate-400">
          <tr>
            <th className="py-1 font-normal">Action</th>
            <th className="font-normal">Fréquence</th>
            <th className="font-normal">EV</th>
          </tr>
        </thead>
        <tbody>
          {answer.spot.actions.map((action, i) => (
            <tr
              key={action.label}
              className={`border-t border-slate-800 ${
                action.label === answer.action ? "font-semibold" : ""
              }`}
            >
              <td className="py-1">
                <span
                  className="mr-2 inline-block size-3 rounded-sm align-middle"
                  style={{ backgroundColor: colors[i] }}
                />
                {action.text}
              </td>
              <td>{formatFrequency(answer.strategy[i] ?? 0)}</td>
              <td>{formatEv(answer.action_ev[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-500">{EV_DISCLAIMER}</p>
    </section>
  );
}
