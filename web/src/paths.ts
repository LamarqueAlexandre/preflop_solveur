/** URLs of the app: the current solution and node live in the path (plan § 5). */

/** Node id of the BTN open spot, the root of every tree. */
export const ROOT_NODE_ID = "root";

/** URL of a node of a solution. */
export function spotPath(fingerprint: string, nodeId: string = ROOT_NODE_ID): string {
  return `/solutions/${fingerprint}/${encodeURIComponent(nodeId)}`;
}

/** Search parameter of a node URL naming the hand to highlight in its grid (US4-4). */
export const HAND_PARAM = "hand";

/** URL of a node with one hand class highlighted, e.g. a training error (US4-4). */
export function handSpotPath(fingerprint: string, nodeId: string, hand: string): string {
  return `${spotPath(fingerprint, nodeId)}?${new URLSearchParams({ [HAND_PARAM]: hand })}`;
}

/** URL of the range editor of a node. */
export function editorPath(fingerprint: string, nodeId: string): string {
  return `${spotPath(fingerprint, nodeId)}/edit`;
}

/** URL of the best response set-up of a solution: locks and hero (US3-2). */
export function bestResponsePath(fingerprint: string): string {
  return `/solutions/${fingerprint}/best-response`;
}

/** URL of a best response job and its comparison view (US3-3). */
export function bestResponseResultPath(jobId: string): string {
  return `/best-response/${jobId}`;
}

/** URL of the training set-up: the filters of a new session (US4-1). */
export const TRAINING_PATH = "/training";

/** URL of a training session: its current spot (US4-2). */
export function trainingSessionPath(sessionId: string): string {
  return `${TRAINING_PATH}/${sessionId}`;
}

/** URL of the summary of a training session (US4-4). */
export function trainingSummaryPath(sessionId: string): string {
  return `${trainingSessionPath(sessionId)}/summary`;
}
