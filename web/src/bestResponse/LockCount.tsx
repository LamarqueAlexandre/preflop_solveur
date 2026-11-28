import { Link } from "react-router";
import { bestResponsePath } from "../paths";
import { useLocks } from "./locks";

/** Link to the best response set-up, with the number of locked nodes; nothing if none. */
export function LockCount({ fingerprint }: { fingerprint: string }) {
  const count = Object.keys(useLocks(fingerprint)).length;
  if (count === 0) return null;
  return (
    <Link
      to={bestResponsePath(fingerprint)}
      className="rounded bg-violet-700 px-3 py-1 text-sm hover:bg-violet-600"
    >
      Meilleure réponse ({count} verrou{count > 1 ? "s" : ""})
    </Link>
  );
}
