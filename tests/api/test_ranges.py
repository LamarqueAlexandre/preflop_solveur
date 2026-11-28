"""Tests of the range helpers (issue #39): top X % ranges, hand ranking source."""

from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from api.app import create_app
from api.ranges import EquityRanking, FixedRanking
from api.worker import EquitySource
from engine.cards import CLASS_WEIGHTS, N_CLASSES, format_class
from engine.library import FileSolutionStore
from engine.ranges import HandRanking
from engine.solver import EquityTables

# Engine order reversed: class 168 is the best, class 0 the worst.
RANKING = HandRanking(order=tuple(range(N_CLASSES - 1, -1, -1)), equity=np.zeros(N_CLASSES))


@pytest.fixture
def client(tmp_path: Path) -> TestClient:
    app = create_app(FileSolutionStore(tmp_path), ranking=FixedRanking(RANKING))
    return TestClient(app)


def frequencies(body: dict[str, list[dict[str, float]]]) -> np.ndarray:
    return np.array([hand["frequency"] for hand in body["hands"]])


def test_top_range_lists_the_169_classes_in_engine_order(client: TestClient) -> None:
    body = client.get("/ranges/top", params={"percent": 50}).json()
    assert body["percent"] == 50
    assert [hand["hand"] for hand in body["hands"]] == [format_class(h) for h in range(N_CLASSES)]


def test_top_range_holds_the_requested_share_of_combos(client: TestClient) -> None:
    body = client.get("/ranges/top", params={"percent": 12.5}).json()
    assert float(CLASS_WEIGHTS @ frequencies(body)) == pytest.approx(0.125 * 1326)


def test_top_range_follows_the_ranking(client: TestClient) -> None:
    taken = frequencies(client.get("/ranges/top", params={"percent": 1}).json())
    assert taken[N_CLASSES - 1] == 1.0  # the best class of the ranking
    assert taken[0] == 0.0


@pytest.mark.parametrize("percent", [0, 100])
def test_top_range_bounds(client: TestClient, percent: int) -> None:
    taken = frequencies(client.get("/ranges/top", params={"percent": percent}).json())
    assert (taken == percent / 100).all()


@pytest.mark.parametrize("query", [{"percent": -1}, {"percent": 100.5}, {}])
def test_invalid_percent_is_rejected(client: TestClient, query: dict[str, float]) -> None:
    assert client.get("/ranges/top", params=query).status_code == 422


def test_without_ranking_the_route_is_unavailable(tmp_path: Path) -> None:
    client = TestClient(create_app(FileSolutionStore(tmp_path)))
    assert client.get("/ranges/top", params={"percent": 10}).status_code == 503


def test_missing_tensors_make_the_route_unavailable(tmp_path: Path) -> None:
    class Missing(EquitySource):
        def load(self) -> EquityTables:
            raise FileNotFoundError("no tensors")

    app = create_app(FileSolutionStore(tmp_path), ranking=EquityRanking(Missing()))
    response = TestClient(app).get("/ranges/top", params={"percent": 10})
    assert response.status_code == 503
    assert "no tensors" in response.json()["detail"]


def test_equity_ranking_loads_the_tensors_once() -> None:
    class Counting(EquitySource):
        loads = 0

        def load(self) -> EquityTables:
            Counting.loads += 1
            s = np.array([3.0, 1.0, 2.0])
            e2 = np.broadcast_to(s[:, None, None] / (s[:, None, None] + s[None, :, None]), (3,) * 3)
            return EquityTables.from_arrays(
                np.ones((3, 3, 3)), np.full((3, 3, 3), 1 / 3), e2.copy()
            )

    source = EquityRanking(Counting())
    assert source.get().order == (0, 2, 1)
    assert source.get() is source.get()
    assert Counting.loads == 1
