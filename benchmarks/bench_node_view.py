"""Latency of the node route on the real library (SC-004, issue #37).

Run: ``uv run python benchmarks/bench_node_view.py`` (needs the library in
``data/solutions``, see ``engine batch``).

For every publishable solution, ``GET /solutions/{fingerprint}/nodes/{node_id}`` for the
two entry spots of the front (``root`` and ``F``), through the in-process test client
(routing, validation and JSON serialization included, network excluded). "Cold" is the
first request of the solution in a fresh app (solution loaded from disk); "warm" is the
best of 5 later requests. Results are recorded in ``benchmarks/README.md``.
"""

import statistics
import time
from typing import Final

from fastapi.testclient import TestClient

from api.app import app_from_env

NODES: Final = ("root", "F")
WARM_RUNS: Final = 5


def timed_get(client: TestClient, path: str) -> tuple[float, int]:
    """Seconds taken by one GET, and the size of its body in bytes."""
    start = time.perf_counter()
    response = client.get(path)
    elapsed = time.perf_counter() - start
    response.raise_for_status()
    return elapsed, len(response.content)


def main() -> None:
    client = TestClient(app_from_env())
    solutions = client.get("/solutions").json()
    cold: list[float] = []
    warm: list[float] = []
    print(f"{'bb':>4} {'nœud':>5} {'froid (ms)':>11} {'chaud (ms)':>11} {'taille (ko)':>12}")
    for solution in solutions:
        for node_id in NODES:
            path = f"/solutions/{solution['fingerprint']}/nodes/{node_id}"
            first, size = timed_get(client, path)
            best = min(timed_get(client, path)[0] for _ in range(WARM_RUNS))
            cold.append(first)
            warm.append(best)
            print(
                f"{solution['depth']:>4g} {node_id:>5} {first * 1000:>11.1f} "
                f"{best * 1000:>11.1f} {size / 1000:>12.1f}"
            )
    for label, values in (("froid", cold), ("chaud", warm)):
        print(
            f"{label} : médiane {statistics.median(values) * 1000:.1f} ms, "
            f"max {max(values) * 1000:.1f} ms ({len(values)} nœuds)"
        )


if __name__ == "__main__":
    main()
