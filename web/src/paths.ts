/** URLs of the app: the current solution and node live in the path (plan § 5). */

/** Node id of the BTN open spot, the root of every tree. */
export const ROOT_NODE_ID = "root";

/** URL of a node of a solution. */
export function spotPath(fingerprint: string, nodeId: string = ROOT_NODE_ID): string {
  return `/solutions/${fingerprint}/${encodeURIComponent(nodeId)}`;
}

/** URL of the range editor of a node. */
export function editorPath(fingerprint: string, nodeId: string): string {
  return `${spotPath(fingerprint, nodeId)}/edit`;
}
