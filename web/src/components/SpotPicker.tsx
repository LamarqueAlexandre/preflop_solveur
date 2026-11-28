import { Link } from "react-router";
import { ROOT_NODE_ID, spotPath } from "../paths";

/**
 * Spots where a player is first to act. Node ids are stable (plan § 2); other spots are
 * reached through the action path (issue #38).
 */
export const ENTRY_SPOTS: readonly { nodeId: string; label: string }[] = [
  { nodeId: ROOT_NODE_ID, label: "BTN, premier à parler" },
  { nodeId: "F", label: "SB, après fold du BTN" },
];

export interface SpotPickerProps {
  fingerprint: string;
  nodeId: string;
}

/** Links to the entry spots of the current solution. */
export function SpotPicker({ fingerprint, nodeId }: SpotPickerProps) {
  return (
    <nav aria-label="Spot" className="flex flex-wrap gap-2 text-sm">
      {ENTRY_SPOTS.map((spot) => {
        const current = spot.nodeId === nodeId;
        return (
          <Link
            key={spot.nodeId}
            to={spotPath(fingerprint, spot.nodeId)}
            aria-current={current ? "page" : undefined}
            className={`rounded px-3 py-1 ${
              current ? "bg-slate-200 text-slate-900" : "bg-slate-800 hover:bg-slate-700"
            }`}
          >
            {spot.label}
          </Link>
        );
      })}
    </nav>
  );
}
